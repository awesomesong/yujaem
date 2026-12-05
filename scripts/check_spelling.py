"""대본 맞춤법 점검: venture/docs/content/review-rules.md 4절.

사용: python3 scripts/check_spelling.py [대본 파일 ...]   (없으면 모든 대본)
- 오류: 4절 목록의 자주 틀리는 형태. 하나라도 있으면 종료 코드 1
- 경고: Kiwi(kiwipiepy)의 띄어쓰기 제안과 오타 후보. 판정은 spelling-reviewer 에이전트가 한다
  Kiwi가 없으면 경고 없이 오류만 본다 (설치: pip3 install kiwipiepy)
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "venture/docs/content"
HANGUL = re.compile(r"[가-힣]")

# (패턴, 바른 형태). 4절 '스크립트 오류' 목록과 같게 유지한다
RULES = [
    (r"되요", "돼요"), (r"되서", "돼서"), (r"됬", "됐"),
    (r"돼(?=고|는|면|기|지만|었|어)", "되"),
    (r"뵈요", "봬요"), (r"뵜", "뵀"),
    (r"(?<=[거뭐저])에요", "예요"),
    (r"몇일", "며칠"), (r"어떻해", "어떡해"),
    (r"않(?=\s?(?:해|돼|되|가|와|먹|했))", "안"),
    (r"(?<=지)(\s?)안(?=아|았|고|는|을|으)", r"\1않"),
    (r"금새", "금세"), (r"오랫만", "오랜만"), (r"왠일", "웬일"), (r"웬지", "왠지"),
    (r"역활", "역할"), (r"희안", "희한"), (r"어의없", "어이없"),
]


def rieul_final(ch):
    code = ord(ch) - 0xAC00
    return 0 <= code < 11172 and code % 28 == 8


def korean_lines(text):
    """(줄 번호, 점검할 글) — 로마자·번역·대사 머리 줄, 백틱 안, 되받기 표 첫 칸은 뺀다."""
    section, fenced = "", False
    for i, line in enumerate(text.splitlines(), 1):
        if line.startswith("```"):
            fenced = not fenced
            continue
        if line.startswith("#"):
            section = line
            continue
        if line.startswith(("~", "=", "@")):
            continue
        body = re.sub(r"`[^`]*`", "", line)
        if not fenced and "되받기" in section and body.startswith("|"):
            cells = body.split("|")
            body = "|".join(cells[:1] + cells[2:])  # '사용자가 쓴 말' 칸은 일부러 틀림
        if body.startswith("? "):
            body = body.split(" / ")[0]
        if HANGUL.search(body):
            yield i, body


def errors(body):
    for pat, good in RULES:
        for m in re.finditer(pat, body):
            yield m.group(0), m.expand(good) if "\\" in good else good
    for m in re.finditer(r"([가-힣])께(?=요|\b|\s|[.!?~])", body):
        if rieul_final(m.group(1)):
            yield m.group(0), m.group(1) + "게"


def warnings(kiwi, body):
    for sent in re.split(r"(?<=[.!?~])\s+|\s*\|\s*", body):
        if not HANGUL.search(sent):
            continue
        plain = sent.replace("{name}", "민수").replace("○", "3")
        for word in inserted_spaces(plain, kiwi.space(plain)):
            yield f"띄어쓰기 '{word}' (의존 명사·보조 용언 앞 띄어 쓰기 후보)"
        for tok in kiwi.tokenize(plain, typos="basic_with_continual"):
            raw = plain[tok.start:tok.end]
            if tok.typo_cost > 0 and raw != tok.form and len(raw) == len(tok.form):
                yield f"오타 후보 '{raw}' → '{tok.form}'"


# Kiwi는 띄어 쓴 것을 붙이거나 명사를 쪼개는 제안이 잦아, 붙여 쓴 의존 명사·보조 용언 앞에 띄어쓰기를 넣는 제안만 본다
BOUND = ("수", "것", "거", "줄", "듯", "척", "만큼", "뿐", "때문")


def inserted_spaces(plain, spaced):
    i = j = 0
    while i < len(plain) and j < len(spaced):
        if plain[i] == spaced[j]:
            i, j = i + 1, j + 1
        elif spaced[j] == " " and i > 0 and HANGUL.match(plain[i - 1]) and spaced[j + 1:].startswith(BOUND):
            start = plain.rfind(" ", 0, i) + 1
            end = plain.find(" ", i)
            yield plain[start:end if end > 0 else None]
            j += 1
        elif spaced[j] == " ":
            j += 1
        elif plain[i] == " ":
            i += 1
        else:
            return


def main():
    try:
        from kiwipiepy import Kiwi
        kiwi = Kiwi()
    except ImportError:
        kiwi = None
        print("Kiwi 없음: 경고는 건너뜀 (pip3 install kiwipiepy)")
    files = [Path(a).resolve() for a in sys.argv[1:]] or sorted(
        p for p in CONTENT.glob("*/*.md") if re.fullmatch(r"h?\d+", p.stem))
    n_err = n_warn = 0
    for f in files:
        rel = f.relative_to(ROOT).as_posix() if f.is_relative_to(ROOT) else str(f)
        out = []
        for i, body in korean_lines(f.read_text(encoding="utf-8")):
            out += [f"  {rel}:{i} [오류] '{bad}' → '{good}'" for bad, good in errors(body)]
            if kiwi:
                out += [f"  {rel}:{i} [경고] {w}" for w in warnings(kiwi, body)]
        e = sum("[오류]" in o for o in out)
        n_err += e
        n_warn += len(out) - e
        print(f"{rel}: 오류 {e}, 경고 {len(out) - e}")
        print("\n".join(out)) if out else None
    print(f"합계: 오류 {n_err}, 경고 {n_warn}")
    sys.exit(1 if n_err else 0)


if __name__ == "__main__":
    main()
