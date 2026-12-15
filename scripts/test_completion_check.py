"""완료 검사 훅(.claude/hooks/completion-check.py) 시험. 실제 Claude 대신 가짜 검사기를 쓴다.
실행: python3 scripts/test_completion_check.py"""
import json
import os
import sqlite3
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HOOK = Path(__file__).resolve().parent.parent / ".claude/hooks/completion-check.py"
DONE = {"items": [{"task": "버튼 색", "verdict": "done", "evidence": "a.css:1"}]}
MISSED = {"items": [
    {"task": "버튼 색", "verdict": "done", "evidence": "a.css:1"},
    {"task": "README 쓰기", "verdict": "not_done", "evidence": "README.md 없음"},
    {"task": "예쁘게", "verdict": "unverified", "evidence": "느낌은 직접 확인"},
]}


def user(text, **more):
    return {"type": "user", "message": {"role": "user", "content": text}, "origin": {"kind": "human"}, **more}


def say(text):
    return {"type": "assistant", "message": {"content": [{"type": "text", "text": text}]}}


def tool(name, tool_id="t1", **tool_input):
    return {"type": "assistant", "message": {"content": [{"type": "tool_use", "id": tool_id, "name": name, "input": tool_input}]}}


def result(text, tool_id="t1", error=False, **more):
    return {"type": "user", "toolUseResult": more.pop("data", {}), "message": {"role": "user", "content": [
        {"type": "tool_result", "tool_use_id": tool_id, "content": text, "is_error": error}]}, **more}


def edit(path="/repo/a.css", tool_id="t1"):
    return [tool("Edit", tool_id, file_path=path, old_string="red", new_string="blue"), result("ok", tool_id)]


HOOK_TEXT = {"type": "user", "isMeta": True, "rowSource": "hook",
             "message": {"role": "user", "content": "Stop hook feedback:\n화면 점검을 하지 않았습니다"}}


class CompletionCheck(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.dir = Path(self.tmp.name)
        self.seen = self.dir / "prompt.txt"
        self.fake(DONE)

    def fake(self, output, exit_code=0, sleep=0):
        path = self.dir / "claude"
        body = json.dumps({"is_error": False, "structured_output": output})
        path.write_text(f"#!/bin/sh\ncat > '{self.seen}'\nsleep {sleep}\ncat <<'EOF'\n{body}\nEOF\nexit {exit_code}\n")
        path.chmod(path.stat().st_mode | stat.S_IXUSR)

    def run_hook(self, rows, last="다 했습니다", timeout="20", env=None, session="s1", **payload):
        transcript = self.dir / f"{session}.jsonl"
        transcript.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n")
        data = {"session_id": session, "transcript_path": str(transcript), "cwd": str(self.dir),
                "hook_event_name": "Stop", "last_assistant_message": last, "background_tasks": [], **payload}
        self.seen.unlink(missing_ok=True)
        run = subprocess.run([sys.executable, str(HOOK)], input=json.dumps(data), capture_output=True, text=True, env={
            **os.environ, "COMPLETION_CHECK_CLAUDE": str(self.dir / "claude"),
            "COMPLETION_CHECK_STATE": str(self.dir / "state"), "COMPLETION_CHECK_DB": str(self.dir / "db/mistakes.db"), "COMPLETION_CHECK_TIMEOUT": timeout, **(env or {})})
        self.assertEqual(run.returncode, 0, run.stderr)  # 어떤 경우에도 막지 않는다
        out = json.loads(run.stdout) if run.stdout.strip() else {}
        self.assertNotIn("decision", out)
        self.relay = out.get("hookSpecificOutput", {}).get("additionalContext", "")
        self.assertFalse(self.relay and "systemMessage" in out)  # 터미널에 두 번 나오지 않게
        return self.relay or out.get("systemMessage", "")

    def saved(self):
        con = sqlite3.connect(self.dir / "db/mistakes.db")
        self.addCleanup(con.close)
        con.row_factory = sqlite3.Row
        return [dict(r) for r in con.execute("SELECT * FROM records ORDER BY id")]

    def prompt(self):
        return self.seen.read_text() if self.seen.exists() else ""

    def test_파일을_안_바꿨으면_돌리지_않는다(self):
        rows = [user("설명해 줘"), tool("Bash", command="git status 2>/dev/null"), result("clean")]
        self.assertEqual(self.run_hook(rows), "")
        self.assertEqual(self.prompt(), "")

    def test_실패한_수정은_바꾼_것이_아니다(self):
        rows = [user("고쳐 줘"), tool("Edit", file_path="/repo/a.css"), result("denied", error=True)]
        self.assertEqual(self.run_hook(rows), "")

    def test_셸로_바꾼_것과_커밋도_변경이다(self):
        for command in ["sed -i '' 's/a/b/' a.css", "python3 - <<'E'\nopen(p,'w').write(s)\nE", "git commit -m 'fix: x'"]:
            with self.subTest(command):
                (self.dir / "state/s1.json").unlink(missing_ok=True)
                self.assertIn("완료 검사", self.run_hook([user("고쳐 줘"), tool("Bash", command=command), result("ok")]))

    def test_서브에이전트가_바꾼_파일도_센다(self):
        sub = self.dir / "s1/subagents"
        sub.mkdir(parents=True)
        (sub / "agent-1.jsonl").write_text("\n".join(json.dumps(r) for r in edit()))
        self.assertIn("완료 검사", self.run_hook([user("맡겨 줘"), tool("Agent", prompt="x"), result("ok")]))

    def test_세_가지로_나눠_알린다(self):
        self.fake(MISSED)
        message = self.run_hook([user("버튼 색 바꾸고 README 써 줘"), *edit()])
        self.assertIn("안 함 1", message)
        self.assertIn("README.md 없음", message)
        self.assertIn("확인 못 함 1", message)
        self.assertLess(message.index("README 쓰기"), message.index("예쁘게"))

    def test_하신_말은_모두_순서대로_들어간다(self):
        rows = [
            user("PR 올려줘"),
            say("가안과 나안이 있어요"),
            user("나로 해줘"),
            result("answered", data={"answers": {"몇 번 막을까요?": "알리기만"}}),
            {"type": "attachment", "attachment": {"type": "queued_command", "prompt": "아니 PR은 올리지 마"}},
            *edit(),
        ]
        self.run_hook(rows)
        text = self.prompt().split("<사용자가_한_말>\n")[1]  # 지침의 예문은 빼고 본다
        order = [text.index(w) for w in ["PR 올려줘", "나안이 있어요", "나로 해줘", "알리기만", "올리지 마"]]
        self.assertEqual(order, sorted(order))

    def test_하신_말이_아닌_것은_빼고_훅_지시는_넣는다(self):
        rows = [
            user("고쳐 줘"),
            user("압축 요약 문장", isCompactSummary=True),
            {"type": "attachment", "attachment": {"type": "queued_command", "prompt": "<agent-message from='a'>에이전트 글"}},
            user("스킬 본문 글", isMeta=True),
            {"type": "assistant", "message": {"content": [{"type": "thinking", "thinking": "속으로 한 변명"}]}},
            *edit(), HOOK_TEXT,
        ]
        self.run_hook(rows)
        text = self.prompt()
        self.assertNotIn("에이전트 글", text.split("<실행_기록>")[0])
        for hidden in ["압축 요약 문장", "스킬 본문 글", "속으로 한 변명"]:
            self.assertNotIn(hidden, text)
        self.assertIn("화면 점검을 하지 않았습니다", text)

    def test_기록이_길어도_스킬_호출은_빠지지_않는다(self):
        rows = [user("스킬을 써서 고쳐 줘"), tool("Skill", "s", skill="frontend-design", args="설명 " * 400), result("ok", "s")]
        for n in range(300):
            rows += [tool("Bash", f"b{n}", command=f"grep {n} a.css"), result("y" * 600, f"b{n}")]
        rows += edit()
        self.run_hook(rows)
        self.assertIn("frontend-design", self.prompt())
        self.assertLess(len(self.prompt()), 250000)

    def test_서브에이전트_보고는_증거에_들어간다(self):
        text = "Another Claude session sent a message:\n<agent-message from='a'>\n표지 사진은 못 봄"
        self.run_hook([user("찾아 줘"), user(text, isMeta=True, origin={"kind": "peer"}), *edit()])
        before, after = self.prompt().split("<실행_기록>")
        self.assertNotIn("표지 사진은 못 봄", before)
        self.assertIn("표지 사진은 못 봄", after)

    def test_이미지는_있다고만_알린다(self):
        picture = user([{"type": "image", "source": {"data": "QUJD"}}, {"type": "text", "text": "이렇게 해줘"}])
        self.run_hook([picture, *edit()])
        self.assertIn("이미지 1장", self.prompt())
        self.assertNotIn("QUJD", self.prompt())

    def test_같은_변경은_다시_검사하지_않는다(self):
        rows = [user("고쳐 줘"), *edit()]
        self.assertIn("완료 검사", self.run_hook(rows))
        self.assertEqual(self.run_hook([*rows, user("왜 그랬니?")]), "")
        self.assertIn("완료 검사", self.run_hook([*rows, user("또 고쳐 줘"), *edit(tool_id="t2")]))

    def test_보낸_요청의_사본은_새_변경으로_세지_않는다(self):
        rows = [user("고쳐 줘"), *edit()]
        self.run_hook(rows)
        copies = [{"type": "api-request-blob", "message": r["message"]} for r in edit(tool_id="t1")]
        self.assertEqual(self.run_hook([*rows, user("무슨 색이야?"), *copies, say("파랑이에요")]), "")

    def test_지난_검사_뒤의_말을_구분해_준다(self):
        rows = [user("먼저 할 일"), *edit()]
        self.fake(MISSED)
        self.run_hook(rows)
        self.assertNotIn("━━", self.prompt())
        self.run_hook([*rows, user("다음 할 일"), *edit(tool_id="t2")])
        old, new = self.prompt().split("━━ 여기까지는")
        self.assertIn("먼저 할 일", old)
        self.assertIn("다음 할 일", new)
        self.assertIn("README 쓰기", new)  # 지난번에 안 한 일을 넘겨준다

    def test_지난_검사_전의_훅_지시는_다시_넘기지_않는다(self):
        rows = [user("고쳐 줘"), *edit(), HOOK_TEXT]
        self.run_hook(rows)
        self.assertIn("화면 점검을 하지", self.prompt())
        self.run_hook([*rows, user("다음 할 일"), *edit(tool_id="t2")])
        self.assertNotIn("화면 점검을 하지", self.prompt())

    def test_검사_뒤_훅이_시킨_일이_있으면_다시_검사한다(self):
        rows = [user("고쳐 줘"), *edit()]
        self.run_hook(rows)
        self.assertIn("완료 검사", self.run_hook([*rows, HOOK_TEXT], stop_hook_active=True))

    def test_뒤에서_도는_작업이_있으면_미룬다(self):
        rows = [user("고쳐 줘"), *edit()]
        agent = [{"id": "1", "type": "subagent", "status": "running", "description": "x"}]
        self.assertEqual(self.run_hook(rows, background_tasks=agent), "")
        self.assertIn("완료 검사", self.run_hook(rows))

    def test_개발_서버는_기다리지_않는다(self):
        server = [{"id": "1", "type": "shell", "status": "running", "command": "pnpm dev"}]
        self.assertIn("완료 검사", self.run_hook([user("고쳐 줘"), *edit()], background_tasks=server))

    def test_고장_나면_못_했다고_알리고_다음에_다시_한다(self):
        rows = [user("고쳐 줘"), *edit()]
        self.fake(DONE, exit_code=1)
        self.assertIn("완료 검사를 못 했습니다", self.run_hook(rows))
        self.fake({"items": "이상한 값"})
        self.assertIn("완료 검사를 못 했습니다", self.run_hook(rows))
        self.fake(DONE, sleep=3)
        self.assertIn("시간", self.run_hook(rows, timeout="1"))
        self.fake(DONE)
        self.assertNotIn("못 했습니다", self.run_hook(rows))

    def test_안_한_일을_번호와_함께_저장한다(self):
        missed = {"task": "README 쓰기", "verdict": "not_done", "evidence": "README.md 없음", "asked_line": 2,
                  "related": "verify", "guess": "잊은 듯함"}
        self.fake({"items": [missed, DONE["items"][0]]})
        rows = [say("README도 쓸까요?"), user("응 README 써 줘"), *edit(), user("고마워")]
        message = self.run_hook(rows, last="README까지 썼어요")
        row, done = self.saved()
        self.assertIn(f"[안 함 #{row['id']}] README 쓰기", message)
        self.assertEqual([row[k] for k in ("verdict", "asked", "ai_said", "related", "guess", "transcript", "line")],
                         ["안 함", "응 README 써 줘", "README까지 썼어요", "verify", "잊은 듯함", "s1.jsonl", 2])
        self.assertIn("README도 쓸까요?", row["context"])
        self.assertIn("Edit /repo/a.css", row["context"])
        self.assertIsNone(done["asked"])

    def test_훅이_시킨_일도_원문과_자리를_저장한다(self):
        self.fake({"items": [{"task": "화면 점검", "verdict": "not_done", "evidence": "없음", "asked_line": 4}]})
        self.run_hook([user("고쳐 줘"), *edit(), HOOK_TEXT])
        self.assertIn("[줄 4]", self.prompt())
        self.assertIn("화면 점검을 하지 않았습니다", self.saved()[0]["asked"])

    def test_자리를_잘못_짚으면_그렇다고_적는다(self):
        self.fake({"items": [{"task": "x", "verdict": "not_done", "evidence": "없음", "asked_line": 999}]})
        self.run_hook([user("고쳐 줘"), *edit()])
        self.assertIn("짚지 못해", self.saved()[0]["asked"])
        self.assertIn("고쳐 줘", self.saved()[0]["asked"])

    def test_이어진_검사는_같은_번호를_쓰고_해내면_날짜를_적는다(self):
        rows = [user("README 써 줘"), *edit()]
        self.fake({"items": [{"task": "README 쓰기", "verdict": "not_done", "evidence": "없음", "asked_line": 1}]})
        self.run_hook(rows)
        number = self.saved()[0]["id"]
        self.fake({"items": [{"task": "README 작성", "verdict": "done", "evidence": "README.md:1", "previous": number}]})
        self.run_hook([*rows, user("마저 해 줘"), *edit(tool_id="t2")])
        self.assertIn(f'"id": {number}', self.prompt())
        self.assertEqual(len(self.saved()), 1)
        self.assertIsNotNone(self.saved()[0]["resolved_at"])

    def test_저장을_못_해도_검사_결과는_알린다(self):
        (self.dir / "db").write_text("폴더가 아님")
        self.fake(MISSED)
        message = self.run_hook([user("고쳐 줘"), *edit()])
        self.assertIn("README.md 없음", message)
        self.assertIn("저장하지 못했습니다", message)

    def test_안_한_일이_있으면_대화에_적게_하고_다_했으면_더_말하지_않는다(self):
        self.run_hook([user("고쳐 줘"), *edit()])
        self.assertEqual(self.relay, "")
        self.fake(MISSED)
        self.run_hook([user("고쳐 줘"), *edit(), user("또 고쳐 줘"), *edit(tool_id="t2")])
        self.assertIn("README 쓰기", self.relay)
        self.assertIn("예쁘게", self.relay)
        self.assertNotIn("버튼 색", self.relay)  # 완료한 일은 옮겨 적지 않는다

    def test_고장도_대화에_적게_한다(self):
        self.fake(DONE, exit_code=1)
        self.run_hook([user("고쳐 줘"), *edit()])
        self.assertIn("완료 검사를 못 했습니다", self.relay)

    def test_검사_결과를_옮겨_적은_뒤에는_다시_검사하지_않는다(self):
        self.fake(MISSED)
        rows = [user("고쳐 줘"), *edit()]
        self.run_hook(rows)
        for text in [f"Stop hook feedback:\n{self.relay}", f"Stop hook says: {self.relay}", self.relay]:
            told = {"type": "user", "isMeta": True, "rowSource": "hook", "message": {"role": "user", "content": text}}
            self.assertEqual(self.run_hook([*rows, told, say("완료 검사: 안 함 1")], stop_hook_active=True), "")

    def test_갈라진_대화는_지난_검사와_번호를_이어받는다(self):
        rows = [user("README 써 줘", uuid="u1"), *edit(), {**say("했어요"), "uuid": "u2"}]
        self.fake({"items": [{"task": "README 쓰기", "verdict": "not_done", "evidence": "없음", "asked_line": 1}]})
        self.run_hook(rows)
        number = self.saved()[0]["id"]
        fork = [{"type": "mode"}, *rows]  # 갈라지면 줄 번호가 밀린다
        self.assertEqual(self.run_hook([*fork, user("무슨 뜻이야?", uuid="u3")], session="s2"), "")
        self.fake({"items": [{"task": "README", "verdict": "not_done", "evidence": "아직 없음", "asked_line": 2, "previous": number}]})
        self.assertIn(f"#{number}]", self.run_hook([*fork, user("마저 해", uuid="u4"), *edit(tool_id="t2")], session="s3"))
        self.assertIn("마저 해", self.prompt().split("━━ 여기까지는")[1])
        self.assertEqual(len(self.saved()), 1)

    def test_글자만_개발_서버인_시험은_끝날_때까지_기다린다(self):
        rows = [user("고쳐 줘"), *edit()]
        for command in ["cat > c.ts <<E\ncommand: \"pnpm dev --port 3217\"\nE\nplaywright test -c c.ts > base.log", "pnpm test:e2e > /dev/null",
                        "node_modules/.bin/supabase start -x studio", "python3 probe.py 2>/dev/null"]:
            with self.subTest(command):
                task = [{"id": "1", "type": "shell", "status": "running", "command": command}]
                self.assertEqual(self.run_hook(rows, background_tasks=task), "")
        for command in ["cd web && pnpm dev --port 3100", "npm run start", "tail -f a.log", "pnpm test --watch", "python3 -m http.server"]:
            with self.subTest(command):
                (self.dir / "state/s1.json").unlink(missing_ok=True)
                task = [{"id": "1", "type": "shell", "status": "running", "command": command}]
                self.assertIn("완료 검사", self.run_hook(rows, background_tasks=task))

    def test_검사하는_AI_안에서는_돌지_않는다(self):
        self.assertEqual(self.run_hook([user("고쳐 줘"), *edit()], env={"COMPLETION_CHECK_RUNNING": "1"}), "")


if __name__ == "__main__":
    unittest.main()
