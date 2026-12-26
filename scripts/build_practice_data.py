import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "scripts" / "data" / "med306_questions.json"
CONTENT = ROOT / "public" / "content"
OUT = ROOT / "public" / "data" / "questions"


def build_med306():
    raw = json.loads(SOURCE.read_text(encoding="utf-8"))
    questions = []
    for item in raw:
        year = int(item["year"])
        try:
            number = int(item["examNo"])
        except (TypeError, ValueError):
            continue
        questions.append(
            {
                "paperId": f"med306-{year}",
                "year": year,
                "number": number,
                "qtype": item.get("qtype", ""),
                "part": item.get("subject", ""),
                "chapter": item.get("chapter", ""),
                "stem": item.get("stem", ""),
                "options": item.get("options", {}),
                "answer": item.get("answer", ""),
                "analysis": item.get("analysis", ""),
                "questionId": item.get("id", ""),
            }
        )
    questions.sort(key=lambda q: (q["year"], q["number"]))
    return {"subjectKey": "med306", "subject": "西医综合306", "questions": questions}


def split_blocks(text):
    pattern = re.compile(r"(?ms)^### 第 (\d+) 题\s*\n(.*?)(?=^### 第 \d+ 题|^## |\Z)")
    return [(int(match.group(1)), match.group(2).strip()) for match in pattern.finditer(text)]


def parse_options(block):
    lines = block.splitlines()
    options = {}
    stem_lines = []
    seen_option = False
    for line in lines:
        match = re.match(r"^-\s*\*\*([A-E])\*\*\s*[．.、:：]?\s*(.*)$", line.strip())
        if match:
            seen_option = True
            options[match.group(1)] = match.group(2).strip()
        elif not seen_option:
            stem_lines.append(line)
    return "\n".join(stem_lines).strip(), options


def parse_answer_block(block):
    answer_match = re.search(r"\*\*答案\*\*\s*[：:]\s*([A-E])", block)
    if not answer_match:
        answer_match = re.search(r"答案\s*[：:]\s*([A-E])", block)
    if not answer_match:
        return None, ""
    analysis = block[answer_match.end() :].strip()
    analysis = analysis.replace("【解析】", "", 1).strip()
    return answer_match.group(1), analysis


CONDITION_OPTIONS = {
    "A": "条件（1）充分，但条件（2）不充分",
    "B": "条件（2）充分，但条件（1）不充分",
    "C": "条件（1）和（2）单独都不充分，但条件（1）和条件（2）联合起来充分",
    "D": "条件（1）充分，条件（2）也充分",
    "E": "条件（1）和（2）单独都不充分，条件（1）和条件（2）联合起来也不充分",
}


def build_management199():
    questions = []
    for path in sorted((CONTENT / "management199").glob("*.md"), key=lambda item: item.stem):
        year = int(path.stem)
        text = path.read_text(encoding="utf-8")
        marker = "## 参考答案与解析"
        if marker not in text:
            continue
        question_part, answer_part = text.split(marker, 1)
        answer_blocks = {number: block for number, block in split_blocks(answer_part)}
        for number, block in split_blocks(question_part):
            if number > 55:
                continue
            stem, options = parse_options(block)
            qtype = "A"
            if not options and 16 <= number <= 25:
                options = CONDITION_OPTIONS
                stem = block.strip()
                qtype = "B"
            if not options or not stem:
                continue
            answer, analysis = parse_answer_block(answer_blocks.get(number, ""))
            if not answer:
                continue
            questions.append(
                {
                    "paperId": f"management199-{year}",
                    "year": year,
                    "number": number,
                    "qtype": qtype,
                    "part": "管理类199",
                    "chapter": "",
                    "stem": stem,
                    "options": options,
                    "answer": answer,
                    "analysis": analysis,
                    "questionId": f"q_199_{year}_{number}",
                }
            )
    questions.sort(key=lambda q: (q["year"], q["number"]))
    return {"subjectKey": "management199", "subject": "管理类199", "questions": questions}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, data in (("med306", build_med306()), ("management199", build_management199())):
        path = OUT / f"{name}.json"
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(name, len(data["questions"]), path.stat().st_size)


if __name__ == "__main__":
    main()
