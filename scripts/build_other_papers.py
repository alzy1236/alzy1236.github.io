"""Build the management (199) and medical (306) question banks.

199 is fetched as Markdown from the public repository and saved as static
content.  The original-slice images are intentionally omitted; the repository
already contains inline SVG redrawings for figure questions.

306 is generated from the trimmed source JSON in scripts/data, which is itself
derived from the public `cstao6898/kaoyan-306-medical-quiz` question bank.
"""

from __future__ import annotations

import html
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_199 = ROOT / "public" / "content" / "management199"
OUT_306 = ROOT / "public" / "content" / "med306"
MED306_SOURCE = ROOT / "scripts" / "data" / "med306_questions.json"

REPO_199 = "dollarser/kaoyan-199-guanzong-real-exams"
MIRRORS = (
    "https://ghproxy.net/https://raw.githubusercontent.com/",
    "https://gh-proxy.com/https://raw.githubusercontent.com/",
)

YEARS = range(2012, 2027)


def fetch_text(repo: str, path: str) -> str:
    encoded = urllib.parse.quote(path)
    last_error: Exception | None = None
    for mirror in MIRRORS:
        for attempt in range(2):
            try:
                url = f"{mirror}{repo}/main/{encoded}"
                request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(request, timeout=60) as response:
                    return response.read().decode("utf-8", "replace")
            except Exception as error:  # noqa: BLE001 - mirrors are retried
                last_error = error
                time.sleep(1.5 + attempt)
    raise RuntimeError(f"failed to download {path}: {last_error}")


def strip_original_slices(markdown: str) -> str:
    markdown = re.sub(r"!\[[^\]]*\]\(images/[^)]+\)\s*\n?", "", markdown)
    markdown = re.sub(r"\n{3,}", "\n\n", markdown)
    return markdown.strip()


def drop_first_heading(markdown: str) -> str:
    return re.sub(r"^#\s+.*\n+", "", markdown, count=1, flags=re.M).lstrip()


def build_199() -> list[str]:
    OUT_199.mkdir(parents=True, exist_ok=True)
    problems: list[str] = []
    for year in YEARS:
        q_path = f"199管综真题_Markdown题库/{year}年/{year}年199管综真题试卷.md"
        a_path = f"199管综答案_Markdown题库/{year}年/{year}年199管综真题解析.md"
        try:
            questions = strip_original_slices(fetch_text(REPO_199, q_path))
            answer = strip_original_slices(fetch_text(REPO_199, a_path))
            answer = drop_first_heading(answer)
            body = (
                f"# {year} 年管理类联考 199 真题\n\n"
                "> 公开整理版，含参考答案与解析；可能存在 OCR 或录入误差，请以官方原卷为准。\n\n"
                f"{drop_first_heading(questions)}\n\n"
                "---\n\n"
                "## 参考答案与解析\n\n"
                f"{answer}\n"
            )
            (OUT_199 / f"{year}.md").write_text(body, encoding="utf-8")
            print(f"199 {year}: {len(body)} chars")
        except Exception as error:  # noqa: BLE001
            problems.append(f"{year}: {error}")
            print(f"199 {year}: FAILED {error}")
    return problems


def esc(value: object) -> str:
    return html.escape(str(value or ""), quote=False).strip()


def build_306() -> list[str]:
    OUT_306.mkdir(parents=True, exist_ok=True)
    questions = json.loads(MED306_SOURCE.read_text(encoding="utf-8"))
    by_year: dict[int, list[dict]] = {}
    for question in questions:
        year = int(question.get("year") or 0)
        if year in YEARS:
            by_year.setdefault(year, []).append(question)

    type_order = [("A", "A 型题（单项选择题）"), ("B", "B 型题（配伍选择题）"), ("X", "X 型题（多项选择题）")]
    problems: list[str] = []
    for year in YEARS:
        items = by_year.get(year, [])
        if not items:
            problems.append(f"{year}: no questions")
            continue
        lines = [
            f"# {year} 年西医综合 306 真题题库",
            "",
            "> 文字题库版：按原卷题号整理，含参考答案与解析。部分题目涉及的图形未随题库提供，请以官方原卷为准。",
            "",
        ]
        emitted = 0
        for type_code, type_label in type_order:
            group = [question for question in items if question.get("qtype") == type_code]
            if not group:
                continue
            group.sort(key=lambda question: int(question.get("examNo") or 9999))
            lines.extend([f"## {type_label}", ""])
            for question in group:
                emitted += 1
                subject = esc(question.get("subject"))
                heading = f"### 第 {question.get('examNo')} 题"
                if subject:
                    heading += f" · {subject}"
                lines.extend([heading, "", esc(question.get("stem")), ""])
                options = question.get("options") or {}
                for key in sorted(options.keys()):
                    lines.append(f"- **{esc(key)}.** {esc(options[key])}")
                lines.append("")
                if question.get("answer"):
                    lines.extend([f"**答案：** {esc(question.get('answer'))}", ""])
                analysis = esc(question.get("analysis"))
                if analysis:
                    lines.extend([f"**解析：** {analysis}", ""])
        if emitted == 0:
            problems.append(f"{year}: generated no questions")
            continue
        lines = [line for line in lines]
        (OUT_306 / f"{year}.md").write_text("\n".join(lines).strip() + "\n", encoding="utf-8")
        print(f"306 {year}: {emitted} questions")
    return problems


def main() -> None:
    problems = build_199()
    problems.extend(build_306())
    if problems:
        print("\nPROBLEMS:")
        for problem in problems:
            print(" -", problem)
        raise SystemExit(1)


if __name__ == "__main__":
    main()
