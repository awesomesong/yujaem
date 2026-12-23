"""사람만 고치는 파일 판정(scripts/protected_files.py, .claude/hooks/protect-test-files.sh) 시험. 임시 저장소만 쓴다.
실행: python3 scripts/test_protected_files.py"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COPY = ["scripts/protected_files.py", "scripts/protected_paths.json", ".claude/hooks/protect-test-files.sh"]
FILES = ["package.json", "e2e/feed.spec.ts", "src/lib/a.test.ts", 'src/lib/a"b.test.ts', "src/lib/한글.test.ts", "src/lib/a.ts",
         "supabase/tests/rls.test.sql", ".github/workflows/check.yml"]
ENV = {**{k: v for k, v in os.environ.items() if not k.startswith("GIT_")}, "GIT_CONFIG_GLOBAL": os.devnull}


def git(folder, *args):
    subprocess.run(["git", "-C", str(folder), "-c", "user.name=t", "-c", "user.email=t@t", *args], check=True, capture_output=True, env=ENV)


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp()).resolve()
        self.addCleanup(shutil.rmtree, self.tmp)
        self.repo = self.tmp / "repo"
        for name in COPY:
            (self.repo / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(ROOT / name, self.repo / name)
        for name in FILES:
            (self.repo / name).parent.mkdir(parents=True, exist_ok=True)
            (self.repo / name).write_text("x\n")
        git(self.repo, "init", "-q", "-b", "main")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-q", "-m", "init")

    def ask(self, path, key="file_path", raw=None, **env):
        data = raw if raw is not None else json.dumps({"cwd": str(self.repo), "tool_input": {key: str(path)}})
        run = subprocess.run(["/bin/bash", str(self.repo / ".claude/hooks/protect-test-files.sh")], input=data, text=True,
                             capture_output=True, env={**ENV, "CLAUDE_PROJECT_DIR": str(self.repo), **env})
        if run.returncode == 2:
            return "error"
        self.assertEqual(run.returncode, 0, run.stderr)
        if not run.stdout.strip():
            return "allow"
        return json.loads(run.stdout)["hookSpecificOutput"]["permissionDecision"]


class Hook(Base):
    def test_protected(self):
        for name in ["package.json", "scripts/protected_files.py", "scripts/test_protected_files.py", "scripts/protected_paths.json", "scripts/check_branch.py",
                     ".claude/hooks/protect-test-files.sh", ".claude/settings.json", ".github/workflows/new.yml", *FILES[1:5], FILES[6], FILES[7]]:
            self.assertEqual(self.ask(self.repo / name), "deny", name)

    def test_allowed(self):
        for name in ["src/lib/a.ts", "src/lib/new.test.ts", "no/such/dir/x.ts", "src/new-dir/x.test.ts", "docs/STATE.md", "src/package.json"]:
            self.assertEqual(self.ask(self.repo / name), "allow", name)
        self.assertEqual(self.ask(self.tmp / "other/package.json"), "allow")

    def test_other_spellings(self):
        for name in ["e2e/./feed.spec.ts", "src/lib/../lib/a.test.ts", "src//lib/a.test.ts", "missing/../package.json",
                     "PACKAGE.json", "E2E/Feed.spec.ts"]:
            self.assertEqual(self.ask(f"{self.repo}/{name}"), "deny", name)
        self.assertEqual(self.ask("package.json"), "deny")

    def test_links(self):
        (self.repo / "docs").mkdir()
        (self.repo / "docs/link.json").symlink_to("../package.json")
        self.assertEqual(self.ask(self.repo / "docs/link.json"), "deny")
        (self.tmp / "outside.json").symlink_to(self.repo / "package.json")
        self.assertEqual(self.ask(self.tmp / "outside.json"), "deny")
        (self.repo / "package.json").unlink()
        (self.repo / "package.json").symlink_to("src/lib/a.ts")
        self.assertEqual(self.ask(self.repo / "package.json"), "deny")

    def test_deleted_test_stays_protected(self):
        (self.repo / "src/lib/a.test.ts").unlink()
        self.assertEqual(self.ask(self.repo / "src/lib/a.test.ts"), "deny")

    def test_notebook(self):
        self.assertEqual(self.ask(self.repo / ".claude/hooks/x.ipynb", key="notebook_path"), "deny")

    def test_worktree(self):
        tree = self.repo / ".claude/worktrees/a"
        git(self.repo, "worktree", "add", "-q", str(tree), "-b", "a")
        self.assertEqual(self.ask(tree / "package.json"), "deny")
        self.assertEqual(self.ask(tree / "src/lib/a.ts"), "allow")
        (tree / "scripts/protected_paths.json").unlink()  # 명단이 없는 예전 브랜치
        self.assertEqual(self.ask(tree / "package.json"), "deny")
        self.assertEqual(self.ask(tree / "src/lib/a.ts"), "allow")

    def test_other_repo(self):
        other = self.tmp / "other"
        other.mkdir()
        git(other, "init", "-q")
        self.assertEqual(self.ask(other / "package.json"), "allow")

    def test_fail_closed(self):
        self.assertEqual(self.ask("", raw="{깨진 입력"), "error")
        self.assertEqual(self.ask("", raw='{"tool_input": {}}'), "error")
        self.assertEqual(self.ask(self.repo / "package.json", PATH="/nonexistent"), "error")
        for broken in ["{", '{"tests": [""], "always": ["a"]}', '{"tests": ["a"], "always": []}', '{"always": ["a"]}']:
            (self.repo / "scripts/protected_paths.json").write_text(broken)
            self.assertEqual(self.ask(self.repo / "src/lib/a.ts"), "error", broken)
        (self.repo / "scripts/protected_paths.json").unlink()
        self.assertEqual(self.ask(self.repo / "src/lib/a.ts"), "error")

    def test_broken_checkout(self):
        (self.repo / ".git").rename(self.tmp / "moved-git")
        self.assertEqual(self.ask(self.repo / "package.json"), "error")

    def test_no_head(self):
        git(self.repo, "update-ref", "-d", "HEAD")
        self.assertEqual(self.ask(self.repo / "src/lib/a.test.ts"), "error")


class Report(Base):
    def run_script(self, mode, text=""):
        run = subprocess.run([sys.executable, "scripts/protected_files.py", mode], cwd=self.repo, input=text, text=True, capture_output=True, env=ENV)
        self.assertEqual(run.returncode, 0, run.stderr)
        return run

    def changed(self, *rows):
        return self.run_script("--changed", "".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows)).stdout

    def test_changed(self):
        out = self.changed(["modified", "package.json", ""], ["removed", "src/lib/a.test.ts", ""], ["added", ".github/workflows/x.yml", ""],
                           ["renamed", "src/lib/old.ts", "e2e/feed.spec.ts"], ["added", "src/lib/new.test.ts", ""], ["modified", "src/lib/a.ts", ""])
        self.assertTrue(out.startswith("<!-- protected-files -->"))
        self.assertIn("(4개)", out)
        for line in ["- 고침: `package.json`", "- 지움: `src/lib/a.test.ts`", "- 새로 만듦: `.github/workflows/x.yml`",
                     "- 이름 바꿈: `e2e/feed.spec.ts → src/lib/old.ts`"]:
            self.assertIn(line, out)

    def test_changed_nothing(self):
        self.assertEqual(self.changed(["added", "src/lib/new.test.ts", ""], ["modified", "src/lib/a.ts", ""]), "")

    def test_changed_name_cannot_break_comment(self):
        self.assertNotIn("\n@everyone", self.changed(["added", ".github/workflows/`\n@everyone", ""]))

    def test_changed_fits_in_comment(self):
        out = self.changed(*[["modified", f".github/workflows/{'x' * 90}{i}.yml", ""] for i in range(2000)])
        self.assertLess(len(out), 60000)  # GitHub 댓글 한도 65,536자
        self.assertIn("(2000개)", out)
        self.assertRegex(out, r"그 밖에 \d+개")

    def test_staged(self):
        (self.repo / "package.json").write_text("y\n")
        (self.repo / "src/lib/new.test.ts").write_text("y\n")
        git(self.repo, "mv", "e2e/feed.spec.ts", "e2e/moved.ts")
        git(self.repo, "add", "-A")
        err = self.run_script("--staged").stderr
        self.assertIn("고침: package.json", err)
        self.assertIn("지움: e2e/feed.spec.ts", err)
        self.assertNotIn("new.test.ts", err)

    def test_staged_nothing(self):
        (self.repo / "src/lib/a.ts").write_text("y\n")
        git(self.repo, "add", "-A")
        self.assertEqual(self.run_script("--staged").stderr, "")


if __name__ == "__main__":
    unittest.main()
