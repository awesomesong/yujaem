#!/usr/bin/env python3
"""완료 검사(.claude/hooks/completion-check.py)가 찾은 일을 SQLite에 쌓고, 보고, '잘못 잡음'을 표시한다.
  completion_records.py list [개수]            최근 안 함·확인 못 함
  completion_records.py show <번호>            한 건의 원문까지
  completion_records.py false-alarm <번호> "<사용자가 말한 이유>"
  completion_records.py undo <번호>            '잘못 잡음' 떼기
DB는 저장소 밖 ~/.claude/yujaem/mistakes.db (시험할 때는 COMPLETION_CHECK_DB).
근거: https://docs.python.org/3/library/sqlite3.html (timeout, with), https://www.sqlite.org/autoinc.html (번호를 다시 쓰지 않음)"""
import os
import re
import sqlite3
import sys
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path

MISSED, UNSURE, DONE = "안 함", "확인 못 함", "완료"
DETAIL = ("asked", "ai_said", "context", "related", "guess", "transcript", "line", "asked_uuid")
TABLE = """CREATE TABLE IF NOT EXISTS records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  session_id TEXT NOT NULL,
  task TEXT NOT NULL,
  verdict TEXT NOT NULL CHECK (verdict IN ('안 함', '확인 못 함', '완료')),
  evidence TEXT NOT NULL,
  asked TEXT,
  ai_said TEXT,
  context TEXT,
  related TEXT,
  guess TEXT,               -- 검사 AI의 짐작. 사실이 아니다
  transcript TEXT,
  line INTEGER,             -- 시킨 말이 있는 줄(1부터)
  asked_uuid TEXT,          -- 시킨 말의 고유 번호. 갈라진 대화에서도 같아서 같은 누락을 알아본다
  resolved_at TEXT,
  false_alarm_at TEXT,
  false_alarm_reason TEXT
)"""

HIDDEN = "[가림]"
SECRET_NAME = r"[\w-]*(?:password|passwd|secret|token|api[_-]?key|service[_-]?role[_-]?key|private[_-]?key|access[_-]?key)[\w-]*"
SECRETS = [(re.compile(pattern, re.S | re.I), into) for pattern, into in [
    (r"-----BEGIN [A-Z ]*PRIVATE KEY-----.*?(?:-----END [A-Z ]*PRIVATE KEY-----|\Z)", HIDDEN),
    (r"\b(?:sk|pk|rk|whsec)[-_][\w-]{16,}|\bsb_(?:secret|publishable)_[\w-]{10,}|\bsbp_\w{20,}|\bgh[pousr]_\w{20,}"
     r"|\bgithub_pat_\w{20,}|\bxox[a-z]-[\w-]{10,}|\bAKIA[A-Z0-9]{16}\b|\bAIza[\w-]{30,}", HIDDEN),
    (r"\beyJ[\w-]+\.[\w-]+(?:\.[\w-]+)?", HIDDEN),
    (r"(\b\w+://[^\s:/@]+:)[^\s@/]+@", rf"\1{HIDDEN}@"),
    (r"(\bBearer\s+)[\w.~+/-]{8,}=*", rf"\1{HIDDEN}"),
    (rf"(\b{SECRET_NAME}[\"']?\s*[=:]\s*[\"']?)(?!\[가림\])[^\s\"',;)}}]{{6,}}", rf"\1{HIDDEN}"),
    (r"((?:비밀번호|비번|암호|인증번호|인증키)(?:는|은|:|=)\s*)\S+", rf"\1{HIDDEN}"),
    (r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", HIDDEN),
    (r"(?<!\d)\d{6}-[1-8]\d{6}(?!\d)", HIDDEN),
    (r"(?<!\d)(?:\+82[- ]?|0)1[016-9][- .]?\d{3,4}[- .]?\d{4}(?!\d)", HIDDEN),
    (r"(?<!\d)\d{4}[- ]\d{4}[- ]\d{4}[- ]\d{4}(?!\d)", HIDDEN),
]]


def redact(text):
    """모양으로 알아볼 수 있는 비밀값과 개인정보를 가린다. 이름·주소처럼 모양이 없는 것은 놓친다."""
    for pattern, into in SECRETS:
        text = pattern.sub(into, text)
    return text


def clean(value):
    return redact(value) if isinstance(value, str) else value


def now():
    return datetime.now().isoformat(" ", "seconds")


@contextmanager
def database():
    path = Path(os.environ.get("COMPLETION_CHECK_DB") or Path.home() / ".claude/yujaem/mistakes.db")
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.close(os.open(path, os.O_CREAT | os.O_RDWR, 0o600))  # 원문이 들어가므로 내 계정만 읽게
    con = sqlite3.connect(path, timeout=10)
    con.row_factory = sqlite3.Row
    try:
        with con:
            con.execute(TABLE)
            if "asked_uuid" not in {r["name"] for r in con.execute("PRAGMA table_info(records)")}:
                con.execute("ALTER TABLE records ADD COLUMN asked_uuid TEXT")  # 먼저 만든 DB
            yield con
    finally:
        con.close()


def same_talk(row, session, uuids):
    """이 대화의 기록인가. 갈라진 대화는 session이 달라도 시킨 말의 uuid가 같다"""
    return row["session_id"] == session or row["asked_uuid"] in uuids


def open_records(session, uuids=frozenset()):
    """이 대화에서 아직 해내지 않았고 '잘못 잡음'도 아닌 일"""
    with database() as con:
        rows = con.execute("SELECT * FROM records WHERE verdict != ? AND resolved_at IS NULL AND false_alarm_at IS NULL ORDER BY id", (DONE,))
        return [{k: r[k] for k in ("id", "task", "verdict", "evidence")} for r in rows if same_talk(r, session, uuids)]


def save(session, items, uuids=frozenset()):
    """items를 저장하고 번호를 순서대로 돌려준다. previous가 이 대화의 남은 일이면 새 줄 대신 그 줄을 고친다."""
    numbers = []
    with database() as con:
        for item in items:
            before = con.execute("SELECT * FROM records WHERE id = ? AND verdict != ?", (item.get("previous"), DONE)).fetchone()
            verdict, evidence = item["verdict"], clean(item["evidence"])
            if before and same_talk(before, session, uuids):
                if verdict == DONE:
                    con.execute("UPDATE records SET resolved_at = ? WHERE id = ?", (now(), before["id"]))
                elif verdict == MISSED:
                    con.execute("UPDATE records SET verdict = ?, evidence = ?, resolved_at = NULL WHERE id = ?",
                                (verdict, evidence, before["id"]))
                numbers.append(before["id"])
                continue
            detail = [None if verdict == DONE else clean(item.get(k)) for k in DETAIL]
            numbers.append(con.execute(
                f"INSERT INTO records (created_at, session_id, task, verdict, evidence, {', '.join(DETAIL)})"
                f" VALUES ({', '.join('?' * (5 + len(DETAIL)))})",
                [now(), session, clean(item["task"]), verdict, evidence, *detail]).lastrowid)
    return numbers


def mark(number, reason):
    """reason이 None이면 표시를 뗀다"""
    with database() as con:
        changed = con.execute("UPDATE records SET false_alarm_at = ?, false_alarm_reason = ? WHERE id = ? AND verdict != ?",
                              (None if reason is None else now(), clean(reason), number, DONE)).rowcount
    if not changed:
        sys.exit(f"#{number}은 없거나 '완료' 기록이라 표시할 수 없습니다.")
    print(f"#{number} '잘못 잡음' 표시를 {'뗐습니다' if reason is None else '붙였습니다'}.")


def show_list(limit):
    with database() as con:
        rows = con.execute("SELECT * FROM records WHERE verdict != ? ORDER BY id DESC LIMIT ?", (DONE, limit)).fetchall()
        count = con.execute("SELECT count(*) FILTER (WHERE false_alarm_at IS NULL), count(*) FILTER (WHERE false_alarm_at IS NOT NULL)"
                            " FROM records WHERE verdict = ?", (MISSED,)).fetchone()
    print(f"진짜 안 함 {count[0]} · 잘못 잡음 {count[1]}")
    for row in rows:
        mark_text = " (잘못 잡음)" if row["false_alarm_at"] else " (나중에 해냄)" if row["resolved_at"] else ""
        print(f"#{row['id']} {row['created_at']} [{row['verdict']}]{mark_text} {row['task']}: {row['evidence']}")


def show_one(number):
    names = {"created_at": "검사한 때", "task": "할 일", "verdict": "결과", "evidence": "증거", "asked": "시킨 말", "ai_said": "AI의 보고",
             "context": "앞뒤 대화와 직전에 한 일", "related": "관련 스킬·훅", "guess": "추정 원인(검사 AI의 짐작, 사실 아님)",
             "session_id": "대화", "transcript": "대화 기록 파일", "line": "줄", "resolved_at": "나중에 해낸 때",
             "false_alarm_at": "잘못 잡음 표시", "false_alarm_reason": "잘못 잡았다고 한 이유"}
    with database() as con:
        row = con.execute("SELECT * FROM records WHERE id = ?", (number,)).fetchone()
    if not row:
        sys.exit(f"#{number} 기록이 없습니다.")
    print("\n".join(f"[{label}]\n{row[key]}\n" for key, label in names.items() if row[key] is not None))


def main(args):
    if args[:1] == ["list"] and len(args) <= 2:
        show_list(int(args[1]) if len(args) == 2 else 20)
    elif args[:1] == ["show"] and len(args) == 2:
        show_one(int(args[1]))
    elif args[:1] == ["false-alarm"] and len(args) == 3 and args[2].strip():
        mark(int(args[1]), args[2])
    elif args[:1] == ["undo"] and len(args) == 2:
        mark(int(args[1]), None)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
