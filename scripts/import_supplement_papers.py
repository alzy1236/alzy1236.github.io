"""Download the supplemental papers from Quark share c1a32dcee224.

Covers: education333/2023, education311/2026, education333/2026,
math1/2026, law-illegal/2026-basis-recall and five nursing308 school papers.
The file tokens in the tuples are stale after the session expires; the script
resolves fresh share tokens from the folders before downloading.
"""

import json
import sys
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from import_quark_papers import download_file, fetch_stoken, merge_pdfs

PWD = "c1a32dcee224"
OUT = ROOT / "public" / "papers"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36"
stoken = fetch_stoken(PWD)


def list_folder(fid):
    params = {
        "pr": "ucpro",
        "fr": "pc",
        "pwd_id": PWD,
        "stoken": stoken,
        "pdir_fid": fid,
        "force": "0",
        "_page": "1",
        "_size": "100",
        "_fetch_banner": "0",
        "_fetch_share": "0",
        "_fetch_total": "1",
        "_sort": "file_type:asc,file_name:asc",
    }
    url = "https://drive-pc.quark.cn/1/clouddrive/share/sharepage/detail?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers={"User-Agent": UA, "Referer": f"https://pan.quark.cn/s/{PWD}"})
    data = json.loads(urllib.request.urlopen(request, timeout=40).read().decode("utf-8", "replace"))
    return (data.get("data") or {}).get("list") or []

# (name, fid, token, parent, destination parts) -- destination and parts
PAPERS = [
    (
        "education333/2023.pdf",
        [("2023教育学333真题汇编（试题册）.pdf", "7fd1b0ad64104c159b97384bc42abbc5", "110d592dabba09253820843706e155ab", "483d3afd0d4549e2b40b60d50ce22cd9")],
    ),
    (
        "education333/2023-analysis.pdf",
        [
            ("2023教育学333真题汇编（解析册上）.pdf", "ee32022c4c264694bc6f40b8bfb3cad7", "cbe07c2927f7ff6f3032c30ace76d0b0", "483d3afd0d4549e2b40b60d50ce22cd9"),
            ("2023教育学333真题汇编（解析册下）.pdf", "9882ff08900a44138462b13d6e33833c", "d19dbc7f7f6420513f981197f161be5b", "483d3afd0d4549e2b40b60d50ce22cd9"),
        ],
    ),
    (
        "education311/2026.pdf",
        [("2026年311教育学真题.pdf", "22fb0af60a2e443a9d862c6ba391b957", "1b2a2e5447f9fab9f8df745c9126d254", "80eac8e97e954596be59f87f64942c46")],
    ),
    (
        "education333/2026.pdf",
        [
            ("2026考研333教育综合真题完整版.pdf", "363613b598a64b4a87a4df85f9cb0bec", "3954228594309d307e56cd63087ea0d9", "7291dafe7a894f1a9a6b000a68e4999d"),
            ("2026考研333教育综合真题答案完整版.pdf", "9740231a7be74505ba655431aa5b3017", "8be937724a55d0d984445ad823de51ef", "7291dafe7a894f1a9a6b000a68e4999d"),
        ],
    ),
    (
        "math1/2026.pdf",
        [
            ("2026考研数学一真题完整版.pdf", "fc6894f9983e463daafbb78eedf7d50e", "77a0a2e6c888eaa07a48ff57b89b8776", "501ac41fb51d4a5d996f88f7132accca"),
            ("2026考研数学一真题答案完整版.pdf", "56c9c52567a541c8b5519d68e9d0285d", "0d6f4c7377d641b6649aba607b2059eb", "501ac41fb51d4a5d996f88f7132accca"),
        ],
    ),
    (
        "law-illegal/2026-basis-recall.pdf",
        [
            ("2026年法硕真题回忆版+答案（民法杨烁）.pdf", "78db704aa86b41f1beefd128ad7aacc5", "705f654ad69938f4714adc76515706fc", "ec6cd47ef33546318a74e3c807846b4f"),
            ("2026年法硕真题回忆版+答案（刑法）.pdf", "9fa60897b07e459c99c2a844c21025f8", "8671553b8ec9dc7908e43b64a5a15f07", "ec6cd47ef33546318a74e3c807846b4f"),
        ],
    ),
    (
        "nursing308/fudan.pdf",
        [("复旦308护理综合历年考研真题汇编.pdf", "3a2e4e86e1b941abafa4f4c31b68c488", "66cd4243330c711c989e32014e5f35d9", "fb105b2b61bd425f91c57a7969ac3aa9")],
    ),
    (
        "nursing308/hebei.pdf",
        [("河北大学308护理综合历年考研真题汇编.pdf", "bd15ce9e14254888ac89cbbffa42af72", "c249d4c4a7d52b73703698ca7e44da2b", "fb105b2b61bd425f91c57a7969ac3aa9")],
    ),
    (
        "nursing308/hunan.pdf",
        [("湖南师范大学308护理综合历年考研真题汇编.pdf", "59cd50ff1bc14f2f9f7619c54fe04e52", "39ebc7f4b5d890f49b3929c315c116c2", "fb105b2b61bd425f91c57a7969ac3aa9")],
    ),
    (
        "nursing308/hangzhou.pdf",
        [("杭州师范大学308护理综合历年考研真题汇编.pdf", "58021045a5d7422ba43da9a905061a9e", "8c15b0141ef0ef68a1d11151690794a6", "fb105b2b61bd425f91c57a7969ac3aa9")],
    ),
    (
        "nursing308/jilin.pdf",
        [("吉林大学308护理综合历年考研真题汇编(1).pdf", "2c123fcece09438aacd283f8651f31a3", "7439bc55de6928fd7f0886d6cfd917da", "fb105b2b61bd425f91c57a7969ac3aa9")],
    ),
]

token_by_fid = {}
for parent in sorted({parent for _, parts in PAPERS for _, _, _, parent in parts}):
    for item in list_folder(parent):
        if item.get("fid") and item.get("share_fid_token"):
            token_by_fid[item["fid"]] = item["share_fid_token"]

for relative, parts in PAPERS:
    destination = OUT / relative
    if relative == "education333/2023-analysis.pdf" and (destination.parent / "2023-analysis-1.pdf").exists():
        print("exists split 2023-analysis", flush=True)
        continue
    if destination.exists() and destination.stat().st_size > 100:
        print("exists", relative, flush=True)
        continue
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=ROOT / "qa-screenshots", prefix="supplement-") as tmp:
        downloaded = []
        for index, (name, fid, token, parent) in enumerate(parts):
            path = Path(tmp) / f"{index:02d}.pdf"
            fresh_token = token_by_fid.get(fid)
            if not fresh_token:
                raise RuntimeError(f"no fresh share token for {name} ({fid})")
            part = {"name": name, "fid": fid, "token": fresh_token, "parent": parent, "kind": "pdf"}
            print("downloading", relative, name, flush=True)
            download_file(stoken, PWD, part, path)
            downloaded.append(path)
        if len(downloaded) == 1:
            downloaded[0].replace(destination)
        else:
            merge_pdfs(downloaded, destination)
    print("wrote", relative, destination.stat().st_size, flush=True)

print("done")
