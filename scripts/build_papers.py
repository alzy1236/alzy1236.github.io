"""Build bundled study content from locally cloned open repositories.

Usage:
    python scripts/build_papers.py

The script expects the following sparse clones under %TEMP%/kaoyan-repos (or
the KAOYAN_REPOS_DIR environment variable):

    Kaoyan-Math1-Papers
    Kaoyan-Math2-Papers
    Kaoyan-Politics-Papers

Only 2011-2025 exam papers and a small number of diagrams are copied.
"""

from __future__ import annotations

import os
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPOS = Path(os.environ.get("KAOYAN_REPOS_DIR", Path(os.environ.get("TEMP", "/tmp")) / "kaoyan-repos"))
PUBLIC_PAPERS = ROOT / "public" / "papers"


def run(repo: Path, *args: str) -> bytes:
    return subprocess.run(["git", *args], cwd=repo, check=True, stdout=subprocess.PIPE).stdout


def repo_files(repo: Path) -> list[str]:
    return [item for item in run(repo, "ls-tree", "-r", "--name-only", "HEAD").decode("utf-8").splitlines() if item]


def git_show(repo: Path, path: str) -> bytes:
    return run(repo, "show", f"HEAD:{path}")


def extract_diagrams(
    repo: Path,
    markdown: str,
    year: int,
    slug: str,
    tree: list[str],
) -> str:
    """Copy referenced images and rewrite Markdown links to public URLs."""
    files = [item for item in tree if item.startswith("papers/images/")]

    def replace_image(match: re.Match[str]) -> str:
        ref = match.group(2).strip()
        name = Path(ref).name
        candidates = [item for item in files if item.endswith("/" + name)]
        if not candidates:
            return match.group(0)
        ext = Path(name).suffix.lower() or ".jpg"
        target_name = f"{year}-{name[:8]}{ext}"
        target = PUBLIC_PAPERS / slug / target_name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(git_show(repo, candidates[0]))
        return f"![{match.group(1)}](/papers/{slug}/{target_name})"

    return re.sub(r"!\[([^\]]*)\]\(([^)]+)\)", replace_image, markdown)


def build_math(subject_key: str, subject_label: str, repo_name: str, source: str, start_year: int = 2011) -> list[dict]:
    repo = REPOS / repo_name
    if not repo.exists():
        print(f"skip {repo_name}: not found")
        return []
    tree = repo_files(repo)
    md_files = sorted(item for item in tree if item.startswith("papers/") and item.endswith(".md"))
    by_year: dict[int, list[str]] = {}
    for item in md_files:
        match = re.match(r"papers/(\d{4})", item)
        if match:
            by_year.setdefault(int(match.group(1)), []).append(item)

    output: list[dict] = []
    for year in range(start_year, 2026):
        candidates = by_year.get(year, [])
        if not candidates:
            continue
        # Prefer the plain paper, not the one containing an answer key.
        if len(candidates) > 1:
            plain = [item for item in candidates if "答案" not in item and "解析" not in item]
            candidates = plain or candidates
        # In the 2024 Math 1 repository, the shortest plain file is the cleanest.
        chosen = min(candidates, key=lambda item: len(item)) if year == 2024 and len(candidates) > 1 else candidates[0]
        markdown = git_show(repo, chosen).decode("utf-8", "replace")
        markdown = extract_diagrams(repo, markdown, year, subject_key, tree)
        markdown = re.sub(r"\n{3,}", "\n\n", markdown).strip()
        raw_name = Path(chosen).name
        from urllib.parse import quote

        source_url = f"https://github.com/{source}/blob/main/{quote(chosen)}"
        output.append(
            {
                "id": f"{subject_key}-{year}",
                "year": year,
                "title": f"{year} 年考研{subject_label}真题",
                "markdown": markdown,
                "source": source,
                "sourceUrl": source_url,
                "rawName": raw_name,
            }
        )
    return output


def build_politics() -> list[dict]:
    repo = REPOS / "Kaoyan-Politics-Papers"
    if not repo.exists():
        print("skip Kaoyan-Politics-Papers: not found")
        return []
    tree = repo_files(repo)
    output: list[dict] = []
    # The public repository only includes full question text for these years.
    # 2022 contains an answer-only PDF-style extract, so it is intentionally left out.
    for year in (2021, 2023, 2024):
        candidates = [item for item in tree if f"solutions/{year}/" in item and item.endswith(".md")]
        if not candidates:
            continue
        text = git_show(repo, candidates[0]).decode("utf-8", "replace")
        # Strip the repeatedly printed website watermark and page numbers.
        lines = []
        for line in text.replace("\f", "\n").splitlines():
            stripped = line.strip()
            if not stripped:
                lines.append("")
                continue
            if "找研讯" in stripped or "微信" in stripped or "juchuang" in stripped:
                continue
            if re.search(r"第\s*\d+\s*页", stripped):
                continue
            if re.fullmatch(r"\d{1,2}", stripped):
                continue
            lines.append(stripped.rstrip())
        text = "\n".join(lines)
        section_match = re.search(r"一、单项选择题", text)
        if section_match:
            text = text[section_match.start() :]
        # Preserve the line layout of the original paper and add a clear heading.
        text = re.sub(r"(?<!\n)\n(?!\n)", "  \n", text)
        text = f"# {year} 年考研思想政治理论真题及答案解析\n\n{text}"
        text = re.sub(r"\n{3,}", "\n\n", text).strip()
        from urllib.parse import quote

        output.append(
            {
                "id": f"politics-{year}",
                "year": year,
                "title": f"{year} 年考研政治真题及答案解析",
                "markdown": text,
                "source": "TsekaLuk/Kaoyan-Politics-Papers",
                "sourceUrl": f"https://github.com/TsekaLuk/Kaoyan-Politics-Papers/blob/main/{quote(candidates[0])}",
                "rawName": Path(candidates[0]).name,
            }
        )
    return output


def copy_math2_pdfs() -> None:
    repo = REPOS / "Kaoyan-Math2-Papers"
    if not repo.exists():
        print("skip Kaoyan-Math2-Papers: not found")
        return
    target = PUBLIC_PAPERS / "math2"
    target.mkdir(parents=True, exist_ok=True)
    for year in (2020, 2021, 2022, 2023):
        name = f"math2_{year}.pdf"
        path = repo / "papers" / name
        if path.exists():
            (target / f"math2-{year}.pdf").write_bytes(path.read_bytes())
    # 2015-2019 单年卷由 math2_1987-2019.pdf 拆分后保存在题库中，不再把合集本身复制进去。


def write_markdown_files(slug: str, items: list[dict]) -> None:
    target = ROOT / "public" / "content" / slug
    target.mkdir(parents=True, exist_ok=True)
    for item in items:
        path = target / f"{item['year']}.md"
        path.write_text(item["markdown"].strip() + "\n", encoding="utf-8")
    print(f"wrote {target.relative_to(ROOT)} ({len(items)} papers)")


def main() -> None:
    PUBLIC_PAPERS.mkdir(parents=True, exist_ok=True)

    math1 = build_math("math1", "数学一", "Kaoyan-Math1-Papers", "TsekaLuk/Kaoyan-Math1-Papers")
    write_markdown_files("math1", math1)

    copy_math2_pdfs()
    politics = build_politics()
    write_markdown_files("politics", politics)


if __name__ == "__main__":
    main()
