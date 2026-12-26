"""Download the bundled PDF exam papers through a GitHub mirror.

The app serves the downloaded PDFs itself, so the mirror is only needed once,
at build time. Re-run this script on another machine if you rebuild the repo.
"""

from __future__ import annotations

import os
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_PAPERS = ROOT / "public" / "papers"

MIRRORS = (
    "https://ghproxy.net/https://raw.githubusercontent.com/",
    "https://gh-proxy.com/https://raw.githubusercontent.com/",
    "https://raw.githubusercontent.com/",
)

SOURCES = [
    {
        "slug": "english1",
        "repo": "youngflysky/KaoYanZhenTi-PDF",
        "branch": "main",
        "template": "英一历年真题/{year}.pdf",
        "target": "english1-{year}.pdf",
        "years": range(2010, 2017),
    },
    {
        "slug": "english1",
        "repo": "TsekaLuk/Kaoyan-English1-Papers",
        "branch": "main",
        "template": "english1_from_github/english1_{year}.pdf",
        "target": "english1-{year}.pdf",
        "years": range(2017, 2023),
    },
    {
        "slug": "english1",
        "repo": "TsekaLuk/Kaoyan-English1-Papers",
        "branch": "main",
        "template": "papers/english1_{year}.pdf",
        "target": "english1-{year}.pdf",
        "years": range(2023, 2025),
    },
    {
        "slug": "cs408",
        "repo": "neville-studio/408-exam-paper",
        "branch": "main",
        "template": "papers-rebuild/{year}.pdf",
        "target": "408-{year}.pdf",
        "years": range(2011, 2026),
    },
]


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=75) as response:
        data = response.read()
    if not data.startswith(b"%PDF"):
        raise ValueError("response is not a PDF")
    return data


def download(urls: list[str]) -> bytes:
    last_error: Exception | None = None
    for url in urls:
        for attempt in range(2):
            try:
                return fetch(url)
            except Exception as error:  # noqa: BLE001 - network failures are retried
                last_error = error
                time.sleep(1.5 + attempt)
    raise RuntimeError(f"all mirrors failed: {last_error}")


def main() -> None:
    for source in SOURCES:
        target_dir = PUBLIC_PAPERS / source["slug"]
        target_dir.mkdir(parents=True, exist_ok=True)
        for year in source["years"]:
            target = target_dir / source["target"].format(year=year)
            if target.exists() and target.stat().st_size > 10_000:
                print(f"exists {target.relative_to(ROOT)}")
                continue
            path = urllib.parse.quote(source["template"].format(year=year))
            urls = [
                f"{mirror}{source['repo']}/{source['branch']}/{path}"
                for mirror in MIRRORS
            ]
            try:
                data = download(urls)
            except Exception as error:  # noqa: BLE001
                print(f"FAILED {target.name}: {error}")
                continue
            target.write_bytes(data)
            print(f"downloaded {target.relative_to(ROOT)} ({len(data) / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
