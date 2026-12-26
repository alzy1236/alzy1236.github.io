"""Build the 2026 数学二 question-only Markdown from the public question bank.

Source: https://github.com/c2215/math2-quiz (data/questions.json)
The answer text is not in that bank; the app keeps the existing 2026 数学二
参考答案合卷 next to this question-only paper.
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "scripts" / "data" / "math2_2026_questions.json"
DESTINATION = ROOT / "public" / "content" / "math2" / "2026.md"

SECTION_NAMES = {
    "一": "一、选择题",
    "二": "二、填空题",
    "三": "三、解答题",
}


def clean_content(content: str) -> str:
    content = content.strip()
    content = re.sub(
        r"\s*\((A|B|C|D)\)\s*",
        lambda match: f"\n\n({match.group(1)}) ",
        content,
    )
    return content


def main() -> None:
    questions = sorted(
        json.loads(SOURCE.read_text(encoding="utf-8")),
        key=lambda item: item.get("order", 0),
    )
    lines = [
        "# 2026 年考研数学二真题（题目）",
        "",
        "> 共 22 题；答案见同年数学二参考答案合卷。",
        "",
    ]
    for section in ["一", "二", "三"]:
        items = [item for item in questions if item.get("section") == section]
        if not items:
            continue
        lines.extend([f"## {SECTION_NAMES.get(section, section)}", ""])
        for item in items:
            lines.append(f"**{item.get('question_no')}.** {clean_content(item.get('content', ''))}")
            lines.append("")
    lines.extend(
        [
            "---",
            "",
            "题目来源：GitHub c2215/math2-quiz（2026 年数学二题目数据，22 题，无图）。",
            "",
        ]
    )
    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    DESTINATION.write_text("\n".join(lines), encoding="utf-8")
    print(f"wrote {DESTINATION} ({DESTINATION.stat().st_size} bytes, {len(questions)} questions)")


if __name__ == "__main__":
    main()
