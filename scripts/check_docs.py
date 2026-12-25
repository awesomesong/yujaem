"""지시 파일·기획 문서 점검: 파일 사이 같은 문장, 줄 수, 없는 파일 링크, 경로 이름.

사용: python3 scripts/check_docs.py   (문제가 있으면 종료 코드 1)
기준: .claude/skills/evidence-first/references/writing-rules.md "끝내기 전"
"""
import re
import subprocess
import sys
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIMITS = {"CLAUDE.md": 200}  # 그 밖: SKILL.md 500, docs/ 문서 200 (CLAUDE.md 권장과 같게)
EXTERNAL = {"impeccable", "web-design-guidelines", "vercel-react-best-practices"}  # 외부 저장소가 관리하는 스킬 (.claude/skills/ 아래)
# 단계마다 "이 파일을 만든다"고 안내하는 스킬: 아직 없는 산출물 경로가 정상이라 '없는 경로' 검사만 건너뛴다
PLANNED_OUTPUTS = {"idea-to-revenue"}
MIN_DUP = 30  # 이 길이(글자) 이상인 문장이 두 파일 이상에 있으면 겹침
HANGUL = re.compile(r"[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]")
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")  # research 주제 폴더 이름: 영어 소문자-하이픈
LINK = re.compile(r"\]\((?:<([^>#]+)|([^)\s#]+))")  # [글](<띄어 쓴 경로>)도 읽는다


def targets():
    files = [ROOT / "CLAUDE.md"]
    files += sorted((ROOT / ".claude").rglob("*.md"))
    files += sorted((ROOT / "docs").rglob("*.md"))
    return [f for f in files if "private" not in f.relative_to(ROOT).parts
            and "worktrees" not in f.relative_to(ROOT).parts
            and not (len(f.parts) > len(ROOT.parts) + 2 and f.parts[len(ROOT.parts) + 2] in EXTERNAL)]


def repo_paths():
    """git이 관리하는 파일 + 아직 add 안 한 새 파일(.gitignore 제외)."""
    out = subprocess.run(["git", "-c", "core.quotepath=off", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
                         cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return sorted({p for p in out.split("\0") if p and (ROOT / p).exists()})


def path_problems(paths):
    problems = []
    for p in paths:
        if HANGUL.search(p):
            problems.append(f"한글 경로 {p}: 폴더·파일 이름은 영어 소문자-하이픈으로")
    topics = set()
    for p in paths:
        parts = p.split("/")
        if parts[0] == "research" and len(parts) > 2:
            topics.add(parts[2] if parts[1] == "archive" and len(parts) > 3 else parts[1])
    for t in sorted(topics - {"archive"}):
        if not SLUG.fullmatch(t):
            problems.append(f"research 주제 이름 {t}: 영어 소문자-하이픈으로")
    return problems


def broken_links(f):
    """파일 경로처럼 생긴 링크(/나 확장자가 있음)만 본다. [3](강) 같은 출처 표시는 건너뛴다."""
    for link in ("".join(m) for m in LINK.findall(f.read_text(encoding="utf-8"))):
        if link.startswith(("http", "mailto:")) or not ("/" in link or re.search(r"\.\w+$", link)):
            continue
        if not (f.parent / urllib.parse.unquote(link)).resolve().exists():
            yield link


def limit(f):
    rel = f.relative_to(ROOT).as_posix()
    if rel in LIMITS:
        return LIMITS[rel]
    if f.name == "SKILL.md":
        return 500
    if rel.startswith("docs/"):
        return 200
    return None


def sentences(text):
    body = re.sub(r"^---\n.*?\n---\n", "", text, flags=re.S)  # 머리말 제외
    fenced = False
    for line in body.splitlines():
        if line.strip().startswith("```"):
            fenced = not fenced  # 코드 블록은 문장 겹침에서 뺀다
            continue
        s = line.strip().lstrip("-*>#0123456789. ").strip()
        if fenced or not s or s.startswith("|"):
            continue
        for part in re.split(r"(?<=[.!?다])\s+", s):
            part = re.sub(r"\s+", " ", part).strip()
            if len(part) >= MIN_DUP:
                yield part


def main():
    problems = []
    seen = {}
    for f in targets():
        rel = f.relative_to(ROOT).as_posix()
        text = f.read_text(encoding="utf-8")
        n = len(text.splitlines())
        lim = limit(f)
        if lim and n > lim:
            problems.append(f"줄 수 {rel}: {n}줄 > {lim}")
        for link in broken_links(f):
            problems.append(f"없는 링크 {rel}: {link}")
        planned = any(rel.startswith(f".claude/skills/{name}/") for name in PLANNED_OUTPUTS)
        for ref in re.findall(r"`((?:docs|research|scripts|\.claude)/[^`\s<>*]+)`", text):
            if planned:
                break
            if not ref.endswith("/") and not (ROOT / ref).exists():  # 폴더 안내(/로 끝남)는 제외
                problems.append(f"없는 경로 {rel}: {ref}")
        for s in set(sentences(text)):
            seen.setdefault(s, set()).add(rel)
    research = sorted((ROOT / "research").rglob("*.md"))  # 조사 원문: 링크만 본다
    for f in research:
        for link in broken_links(f):
            problems.append(f"없는 링크 {f.relative_to(ROOT).as_posix()}: {link}")
    problems += path_problems(repo_paths())
    for s, where in seen.items():
        if len(where) > 1:
            problems.append(f"같은 문장 {sorted(where)}: {s[:80]}")
    for p in problems:
        print(p)
    print(f"점검 파일 {len(targets())}개 + 조사 링크 {len(research)}개, 문제 {len(problems)}건")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
