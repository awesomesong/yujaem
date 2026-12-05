"""기준 대본 점검: venture/docs/content/review-rules.md 1절(F1~F8).

사용: python3 scripts/check_scripts.py [대본 파일 ...]   (없으면 모든 대본, 문제가 있으면 종료 코드 1)
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "venture/docs/content"
ACTING = ROOT / "venture/design/acting"
HANGUL = re.compile(r"[가-힣ㄱ-ㅎㅏ-ㅣ]")


def names(path, section=None):
    text = path.read_text(encoding="utf-8")
    if section:
        text = text.split(section, 1)[1].split("\n## ", 1)[0]
    return set(re.findall(r"^\| `([a-z-]+)` \|", text, flags=re.M))


EXPRESSIONS = names(ACTING / "vocabulary.md", "## 1.")
BEATS = names(ACTING / "beats.md")


def sentences(ko):
    for part in re.split(r"[.!?~]+|ㅠ+|ㅜ+|\^\^", ko):
        part = re.sub(r"[\s,]+$", "", part.strip())
        if len(part) > 2:  # '네', '아' 같은 감탄은 빼고
            yield part


def blocks(lines):
    """코드 블록 안의 메시지 단위: (시작 줄 번호, 줄 목록)."""
    inside, msg = False, None
    for i, line in enumerate(lines, 1):
        if line.startswith("```"):
            if inside and msg:
                yield msg
            inside, msg = not inside, None
            continue
        if not inside:
            continue
        if line.startswith("@"):
            if msg:
                yield msg
            msg = (i, [line])
        elif msg and line.strip():
            msg[1].append(line)


def show(path):
    return path.relative_to(ROOT).as_posix() if path.is_relative_to(ROOT) else str(path)


def check(path):
    rel = show(path)
    text = path.read_text(encoding="utf-8")
    lines = text.splitlines()
    errs, targets = [], []

    for start, msg in blocks(lines):
        head = msg[0]
        speaker = head.split()[0]
        ko = [l for l in msg[1:] if not l.startswith(("~", "=", ">", "?"))]
        roman = [l for l in msg[1:] if l.startswith("~")]
        trans = [l for l in msg[1:] if l.startswith("=")]
        if not ko or not trans or (speaker != "@narr" and not roman):
            errs.append(f"{rel}:{start} F1 한국어·~·= 줄 중 빠진 것")
        speech = re.search(r"#(banmal|haeyo|hamnida)\b", head)
        beat = re.search(r"#beat:([a-z-]+)", head)
        if speaker != "@narr":
            if not speech or not beat:
                errs.append(f"{rel}:{start} F1 #말투나 #beat: 없음")
            if beat and beat.group(1) not in BEATS:
                errs.append(f"{rel}:{start} F2 없는 beat '{beat.group(1)}'")
        for expr in re.findall(r"\{([a-z]+)\}", head):
            if expr not in EXPRESSIONS:
                errs.append(f"{rel}:{start} F2 없는 표정 '{expr}'")
        if any(l.startswith("> target:") for l in msg):
            n = sum(l.startswith("?") for l in msg)
            if n != 2:
                errs.append(f"{rel}:{start} F3 쉬운 답 {n}개 (2개여야 함)")
            for l in msg:
                if l.startswith("> target:"):
                    targets += [t.strip() for t in l[len("> target:"):].split(" / ")]
        for l in roman:
            if HANGUL.search(l.replace("{name}", "")):
                errs.append(f"{rel}:{start} F7 로마자 줄에 한글")
        if speech:
            for s in sentences(" ".join(ko)):
                ok = s.endswith(("요", "다")) if speech.group(1) != "banmal" else not s.endswith("요")
                if not ok:
                    errs.append(f"{rel}:{start} F5 #{speech.group(1)}에 맞지 않는 끝: '{s}'")

    goal = text.split("## 목표 표현", 1)
    if len(goal) == 2:
        for expr in re.findall(r"^\| \d+ \| ([^|]+?) \|", goal[1].split("\n## ", 1)[0], flags=re.M):
            pat = re.escape(expr).replace("○", ".+")
            if not any(re.fullmatch(pat, t) for t in targets):
                errs.append(f"{rel} F4 목표 표현 '{expr}'이 > target:에 없음")

    examples = text.split("### 레벨별 예시", 1)
    if len(examples) == 2:
        for lv, msg in re.findall(r"^\| ([0-5]) \| (.+) \|$", examples[1].split("\n## ", 1)[0], flags=re.M):
            if int(lv) <= 2 and msg.count("?") > 1:
                errs.append(f"{rel} F6 레벨 {lv} 예시에 질문 {msg.count('?')}개")

    marks = text.count("[검수")
    done = re.search(r"검수: \*\*후\*\*", text)
    if done and marks:
        errs.append(f"{rel} F8 검수 '후'인데 [검수] {marks}개")
    return errs, marks


def main():
    files = [Path(a).resolve() for a in sys.argv[1:]] or sorted(
        p for p in CONTENT.glob("*/*.md") if p.stem.isdigit())
    problems = []
    for f in files:
        errs, marks = check(f)
        problems += errs
        print(f"{show(f)}: 오류 {len(errs)}, 사람 확인 [검수] {marks}")
    for p in problems:
        print("  " + p)
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
