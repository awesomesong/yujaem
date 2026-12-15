"""완료 검사 기록(scripts/completion_records.py) 시험. 임시 폴더의 DB만 쓴다.
실행: python3 scripts/test_completion_records.py"""
import os
import sqlite3
import stat
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import completion_records as records  # noqa: E402

DETAIL = {"asked": "README 써 줘", "ai_said": "다 했어요", "context": "앞뒤 대화", "related": "verify", "guess": "잊은 듯함",
          "transcript": "s1.jsonl", "line": 3}


def item(verdict="안 함", task="README 쓰기", **more):
    return {"task": task, "verdict": verdict, "evidence": "README.md 없음", **DETAIL, **more}


class Records(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db = Path(tmp.name) / "yujaem/mistakes.db"
        os.environ["COMPLETION_CHECK_DB"] = str(self.db)
        self.addCleanup(os.environ.pop, "COMPLETION_CHECK_DB", None)

    def row(self, number):
        con = sqlite3.connect(self.db)
        con.row_factory = sqlite3.Row
        self.addCleanup(con.close)
        return dict(con.execute("SELECT * FROM records WHERE id = ?", (number,)).fetchone())

    def cli(self, *args):
        return subprocess.run([sys.executable, records.__file__, *args], capture_output=True, text=True)

    def test_안_한_일은_맥락까지_완료는_짧게_저장한다(self):
        missed, done = records.save("s1", [item(), item("완료", "버튼 색")])
        self.assertEqual({k: self.row(missed)[k] for k in DETAIL}, DETAIL)
        self.assertEqual(self.row(done)["evidence"], "README.md 없음")
        self.assertTrue(all(self.row(done)[k] is None for k in DETAIL))

    def test_같은_누락은_번호를_이어_쓰고_해내면_날짜를_적는다(self):
        [first] = records.save("s1", [item()])
        self.assertEqual(records.save("s1", [item(previous=first)]), [first])
        self.assertEqual([r["id"] for r in records.open_records("s1")], [first])
        self.assertEqual(records.save("s1", [item("완료", previous=first)]), [first])
        self.assertIsNotNone(self.row(first)["resolved_at"])
        self.assertEqual(self.row(first)["verdict"], "안 함")  # 처음에 놓친 사실은 남는다
        self.assertEqual(records.open_records("s1"), [])

    def test_확인_못_함이_안_함으로_드러나면_바꾸고_거꾸로는_바꾸지_않는다(self):
        [first] = records.save("s1", [item("확인 못 함")])
        records.save("s1", [item("안 함", previous=first)])
        self.assertEqual(self.row(first)["verdict"], "안 함")
        records.save("s1", [item("확인 못 함", previous=first)])
        self.assertEqual(self.row(first)["verdict"], "안 함")

    def test_다른_대화나_없는_번호에는_이어_쓰지_않는다(self):
        [first] = records.save("s1", [item()])
        self.assertNotEqual(records.save("s2", [item(previous=first)]), [first])
        self.assertNotEqual(records.save("s1", [item(previous=999)]), [999])

    def test_같은_말에서_나온_일은_다른_대화에서도_이어_쓴다(self):
        [first] = records.save("s1", [item(asked_uuid="u1")])
        self.assertEqual([r["id"] for r in records.open_records("s2", {"u1"})], [first])
        self.assertEqual(records.open_records("s2", {"u9"}), [])
        self.assertEqual(records.save("s2", [item(previous=first)], {"u1"}), [first])

    def test_예전_DB에도_이어_쓴다(self):
        records.save("s1", [item()])
        con = sqlite3.connect(self.db)
        con.execute("ALTER TABLE records DROP COLUMN asked_uuid")
        con.commit()
        con.close()
        self.assertEqual(len(records.open_records("s1")), 1)
        records.save("s1", [item(asked_uuid="u1")])
        self.assertEqual(self.row(2)["asked_uuid"], "u1")

    def test_비밀값과_개인정보는_가린다(self):
        # 가짜 값이다. 비밀값 검사에 걸리지 않게 나눠 적는다
        secrets = ["sk-" + "ant-api03-" + "a1B2" * 8, "ghp_" + "a1B2" * 9, "eyJ" + "hbGciOi.eyJ" + "zdWIiOi.abc_DEF-123", "me@example.com",
                   "010-1234-5678", "900101-1234567", "hunter2secret", "pgpass99", "sb_" + "secret_" + "a1B2" * 6]
        text = (f"{secrets[0]} {secrets[1]} {secrets[2]} {secrets[3]} {secrets[4]} {secrets[5]} 비밀번호는 {secrets[6]} "
                f"postgres://app:{secrets[7]}@localhost/db {secrets[8]} DB_PASSWORD={secrets[6]} \"apiKey\": \"{secrets[6]}\"")
        fields = {k: text for k in ("asked", "ai_said", "context", "related", "guess", "evidence", "task")}
        [number] = records.save("s1", [item(**fields)])
        self.cli("false-alarm", str(number), text)
        raw = self.db.read_bytes().decode("utf-8", "replace")
        for secret in secrets:
            self.assertNotIn(secret, raw)
        self.assertIn("[가림]", raw)

    def test_보통_글은_가리지_않는다(self):
        plain = "2026-12-16 src/lib/token.ts:12 토큰 이름을 바꾸고 비밀번호 화면을 고쳐 줘. 커밋 e580e1ce7bec35fcf800a9318de1a5db51dca036"
        self.assertEqual(records.redact(plain), plain)

    def test_내_계정만_읽을_수_있다(self):
        records.save("s1", [item()])
        self.assertEqual(stat.S_IMODE(self.db.stat().st_mode), 0o600)
        self.assertEqual(stat.S_IMODE(self.db.parent.stat().st_mode), 0o700)

    def test_여러_대화가_한꺼번에_저장해도_빠지지_않는다(self):
        with ThreadPoolExecutor(8) as pool:
            numbers = [n for ns in pool.map(lambda s: records.save(f"s{s}", [item(), item()]), range(20)) for n in ns]
        self.assertEqual(len(set(numbers)), 40)

    def test_잘못_잡음을_붙이고_뗀다(self):
        [first, done] = records.save("s1", [item(), item("완료")])
        self.assertEqual(self.cli("false-alarm", str(first), "화면 점검 했어").returncode, 0)
        self.assertEqual(self.row(first)["false_alarm_reason"], "화면 점검 했어")
        self.assertEqual(records.open_records("s1"), [])
        self.assertIn("진짜 안 함 0", self.cli("list").stdout)
        self.assertEqual(self.cli("undo", str(first)).returncode, 0)
        self.assertIsNone(self.row(first)["false_alarm_at"])
        self.assertIn("진짜 안 함 1", self.cli("list").stdout)
        self.assertNotEqual(self.cli("false-alarm", str(done), "x").returncode, 0)  # 완료에는 붙이지 않는다
        self.assertNotEqual(self.cli("false-alarm", "999", "x").returncode, 0)

    def test_한_건을_자세히_보여_준다(self):
        [first] = records.save("s1", [item()])
        shown = self.cli("show", str(first)).stdout
        for text in ["README 써 줘", "다 했어요", "s1.jsonl", "짐작"]:
            self.assertIn(text, shown)


if __name__ == "__main__":
    unittest.main()
