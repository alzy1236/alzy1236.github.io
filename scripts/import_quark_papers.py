"""Download the selected Quark share exam papers and build app metadata.

The share is https://pan.quark.cn/s/52693608446a (2027 考研资料合集).
The manifest in scripts/quark_import_manifest.json lists the selected papers.
"""

from __future__ import annotations

import argparse
import json
import os
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from PIL import Image
from pypdf import PdfReader, PdfWriter

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "scripts" / "quark_import_manifest.json"
GENERATED_TS = ROOT / "src" / "data" / "quarkPapers.generated.ts"
OUTPUT_ROOT = ROOT / "public"
TMP_ROOT = ROOT / "qa-screenshots" / "quark-import-tmp"
SOURCE_NAME = "夸克网盘 · 2027考研资料合集"
SOURCE_URL = "https://pan.quark.cn/s/52693608446a"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36"
PRINT_LOCK = threading.Lock()


def log(message: str) -> None:
    with PRINT_LOCK:
        print(message, flush=True)


def request_json(url: str, *, payload: dict | None = None) -> dict:
    data = None
    headers = {
        "User-Agent": UA,
        "Referer": "https://pan.quark.cn/s/52693608446a",
        "Origin": "https://pan.quark.cn",
    }
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(url, data=data, headers=headers, method="POST" if data else "GET")
    for attempt in range(6):
        try:
            with urllib.request.urlopen(request, timeout=40) as response:
                return json.loads(response.read().decode("utf-8", "replace"))
        except urllib.error.HTTPError as error:
            body = error.read().decode("utf-8", "replace")
            log(f"  http {error.code} (attempt {attempt + 1}): {body[:200]}")
            if error.code in (401, 403):
                raise
        except Exception as error:  # noqa: BLE001 - network/API retry
            log(f"  request error (attempt {attempt + 1}): {error}")
        time.sleep(1.5 + attempt * 1.5)
    raise RuntimeError(f"request failed: {url}")


def fetch_stoken(pwd_id: str) -> str:
    url = "https://drive-pc.quark.cn/1/clouddrive/share/sharepage/token?pr=ucpro&fr=pc&uc_param_str="
    data = request_json(url, payload={"pwd_id": pwd_id, "passcode": ""})
    stoken = (data.get("data") or {}).get("stoken")
    if not stoken:
        raise RuntimeError(f"no stoken in response: {data}")
    return stoken


def preview_download_url(stoken: str, pwd_id: str, part: dict) -> str:
    if part["kind"] == "image":
        # Guest downloads of images are blocked at the CDN with 412, but the
        # share page's 750x1000 preview URL is publicly fetchable.
        params = {
            "pr": "ucpro",
            "fr": "pc",
            "pwd_id": pwd_id,
            "stoken": stoken,
            "pdir_fid": part["parent"],
            "force": "0",
            "_page": "1",
            "_size": "100",
            "_fetch_banner": "0",
            "_fetch_share": "0",
            "_fetch_total": "1",
            "_sort": "file_type:asc,file_name:asc",
        }
        url = "https://drive-pc.quark.cn/1/clouddrive/share/sharepage/detail?" + urllib.parse.urlencode(params)
        data = request_json(url)
        rows = (data.get("data") or {}).get("list") or []
        item = next((row for row in rows if row.get("fid") == part["fid"]), None)
        if not item:
            raise RuntimeError(f"image not found in share listing: {part['name']}")
        download_url = item.get("preview_url") or item.get("big_thumbnail")
        if not download_url:
            raise RuntimeError(f"no image preview_url for {part['name']}: {data}")
        return download_url

    params = {
        "pr": "ucpro",
        "fr": "pc",
        "pwd_id": pwd_id,
        "stoken": stoken,
        "fid": part["fid"],
        "fid_token": part["token"],
    }
    url = "https://drive-pc.quark.cn/1/clouddrive/share/sharepage/pdf_preview?" + urllib.parse.urlencode(params)
    data = request_json(url)
    download_url = (data.get("data") or {}).get("download_url")
    if not download_url:
        raise RuntimeError(f"no pdf download_url for {part['name']}: {data}")
    return download_url


def download_file(stoken: str, pwd_id: str, part: dict, destination: Path) -> None:
    url = preview_download_url(stoken, pwd_id, part)
    request = urllib.request.Request(
        url,
        headers={"User-Agent": UA, "Referer": "https://pan.quark.cn/"},
    )
    for attempt in range(5):
        try:
            with urllib.request.urlopen(request, timeout=180) as response:
                with destination.open("wb") as handle:
                    while True:
                        chunk = response.read(1024 * 1024)
                        if not chunk:
                            break
                        handle.write(chunk)
            if destination.stat().st_size < 100:
                raise RuntimeError("download too small")
            return
        except Exception as error:  # noqa: BLE001 - network retry
            log(f"  download error for {part['name']} (attempt {attempt + 1}): {error}")
            time.sleep(2 + attempt * 2)
    raise RuntimeError(f"download failed: {part['name']}")


def merge_pdfs(sources: list[Path], destination: Path) -> None:
    writer = PdfWriter()
    for source in sources:
        reader = PdfReader(str(source))
        for page in reader.pages:
            writer.add_page(page)
    with destination.open("wb") as handle:
        writer.write(handle)


def images_to_pdf(sources: list[Path], destination: Path) -> None:
    images = [Image.open(source).convert("RGB") for source in sources]
    if not images:
        raise RuntimeError("no images to convert")
    images[0].save(
        destination,
        "PDF",
        save_all=True,
        append_images=images[1:],
        resolution=160.0,
    )
    for image in images:
        image.close()


def process_paper(paper: dict, stoken: str, pwd_id: str, force: bool) -> int:
    destination = OUTPUT_ROOT / paper["file"].lstrip("/")
    if destination.exists() and destination.stat().st_size > 100 and not force:
        return 0

    destination.parent.mkdir(parents=True, exist_ok=True)
    TMP_ROOT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=TMP_ROOT, prefix=paper["id"] + "-") as tmp:
        tmp_path = Path(tmp)
        downloaded = []
        for index, part in enumerate(paper["parts"]):
            suffix = Path(part["name"]).suffix or (".jpg" if part["kind"] == "image" else ".pdf")
            part_path = tmp_path / f"{index:02d}{suffix}"
            download_file(stoken, pwd_id, part, part_path)
            downloaded.append(part_path)

        if paper["parts"][0]["kind"] == "image":
            images_to_pdf(downloaded, destination)
        elif len(downloaded) == 1:
            downloaded[0].replace(destination)
        else:
            merge_pdfs(downloaded, destination)

    size = destination.stat().st_size
    log(f"  wrote {paper['file']} ({size / 1024 / 1024:.1f} MB)")
    return size


def write_metadata(manifest: dict, stoken: str) -> None:
    lines = [
        "import type { BuiltinPaper } from '../types'",
        "",
        "// Generated by scripts/import_quark_papers.py from",
        "// https://pan.quark.cn/s/52693608446a (2027 考研资料合集).",
        "export const QUARK_PAPERS: BuiltinPaper[] = [",
    ]
    for paper in manifest["papers"]:
        lines.extend(
            [
                "  {",
                f"    id: {json.dumps(paper['id'], ensure_ascii=False)},",
                f"    subject: {json.dumps(paper['subject'], ensure_ascii=False)},",
                f"    subjectKey: {json.dumps(paper['subjectKey'], ensure_ascii=False)},",
                f"    year: {paper['year']},",
                f"    title: {json.dumps(paper['title'], ensure_ascii=False)},",
                "    kind: 'pdf',",
                f"    file: {json.dumps(paper['file'], ensure_ascii=False)},",
                f"    source: {json.dumps(SOURCE_NAME, ensure_ascii=False)},",
                f"    sourceUrl: {json.dumps(SOURCE_URL, ensure_ascii=False)},",
                f"    description: {json.dumps(paper['description'], ensure_ascii=False)},",
                "  },",
            ]
        )
    lines.append("]")
    lines.append("")
    GENERATED_TS.write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="redownload files that already exist")
    parser.add_argument("--workers", type=int, default=3)
    args = parser.parse_args()

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    share = manifest["share"]
    # The share file tokens in the manifest are tied to the share session token
    # they were listed with. Re-listing would be needed if another session token
    # is fetched later; for this one-off import we can reuse the token.
    stoken = os.environ.get("QUARK_STOKEN") or fetch_stoken(share["pwdId"])
    write_metadata(manifest, stoken)

    papers = manifest["papers"]
    total = 0
    completed = 0
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futures = {
            pool.submit(process_paper, paper, stoken, share["pwdId"], args.force): paper
            for paper in papers
        }
        for future in as_completed(futures):
            paper = futures[future]
            try:
                total += future.result()
            except Exception as error:  # noqa: BLE001 - keep other papers running
                log(f"FAILED {paper['id']}: {error}")
                raise
            completed += 1
            log(f"[{completed}/{len(papers)}] done {paper['id']}")

    log(f"downloaded {completed} papers, {total / 1024 / 1024:.1f} MB newly written")
    log(f"metadata: {GENERATED_TS.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
