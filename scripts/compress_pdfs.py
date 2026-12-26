import argparse
import json
import shutil
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import pypdfium2 as pdfium

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_PAPERS = ROOT / "public" / "papers"
BACKUP_ROOT = ROOT.parent / "KaoYanDaKa-pdf-originals"
MANIFEST = ROOT / "qa-screenshots" / "compress_manifest.json"
SCALE = 2.0
RESOLUTION = 144.0
QUALITY = 72
MIN_BYTES = 1_500_000
MIN_SAVING = 0.8


def compress_one(relative):
    source = PUBLIC_PAPERS / relative
    target = BACKUP_ROOT / relative
    before = source.stat().st_size
    started = time.time()
    doc = pdfium.PdfDocument(str(source))
    page_count = len(doc)
    images = []
    for index in range(page_count):
        page = doc[index]
        bitmap = page.render(scale=SCALE)
        images.append(bitmap.to_pil().convert("RGB"))
        bitmap.close()
        page.close()
    doc.close()

    temp = source.with_suffix(".compressed.pdf")
    images[0].save(
        temp,
        "PDF",
        save_all=True,
        append_images=images[1:],
        resolution=RESOLUTION,
        quality=QUALITY,
        optimize=True,
    )
    after = temp.stat().st_size
    if after >= before * MIN_SAVING:
        temp.unlink(missing_ok=True)
        return {
            "path": str(relative),
            "status": "skipped-no-saving",
            "pages": page_count,
            "before": before,
            "after": after,
            "seconds": round(time.time() - started, 1),
        }

    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)
    temp.replace(source)
    return {
        "path": str(relative),
        "status": "compressed",
        "pages": page_count,
        "before": before,
        "after": after,
        "seconds": round(time.time() - started, 1),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--workers", type=int, default=3)
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--min-bytes", type=int, default=MIN_BYTES)
    args = parser.parse_args()

    files = sorted(
        (path for path in PUBLIC_PAPERS.rglob("*.pdf") if path.stat().st_size >= args.min_bytes),
        key=lambda path: path.stat().st_size,
        reverse=True,
    )
    if args.limit:
        files = files[: args.limit]
    print(f"processing {len(files)} PDFs, total {sum(p.stat().st_size for p in files) / 1024 / 1024:.1f} MB", flush=True)
    manifest = []
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        for result in pool.map(compress_one, [str(path.relative_to(PUBLIC_PAPERS)) for path in files]):
            manifest.append(result)
            print(
                f"{result['status']}: {result['path']} "
                f"{result['before'] / 1024 / 1024:.1f}MB -> "
                f"{result['after'] / 1024 / 1024:.1f}MB "
                f"({result['pages']}p, {result['seconds']}s)",
                flush=True,
            )
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    compressed = [item for item in manifest if item["status"] == "compressed"]
    before = sum(item["before"] for item in compressed)
    after = sum(item["after"] for item in compressed)
    print(
        f"compressed {len(compressed)} files: {before / 1024 / 1024:.1f}MB -> {after / 1024 / 1024:.1f}MB",
        flush=True,
    )


if __name__ == "__main__":
    main()
