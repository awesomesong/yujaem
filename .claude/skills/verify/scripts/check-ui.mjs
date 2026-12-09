// 화면 점검: docs/design/workflow.md 4절의 UI 규칙 1~5 중 기계로 잴 수 있는 것을 재고,
// 고치기 전(마지막 커밋)과 고친 뒤(지금 폴더) 화면을 나란히 캡처한다.
//
// 쓰는 법:
//   node .claude/skills/verify/scripts/check-ui.mjs                 바뀐 화면을 골라 전·후 비교
//   node .claude/skills/verify/scripts/check-ui.mjs / /saved        이 화면들만
//   옵션: --base http://localhost:3100 (고친 뒤 서버) · --before <git 기준> · --no-before
// 결과: test-results/verify-ui/<시각>/report.html (브라우저로 연다), report.md, results.json, *.png
//   test-results/는 .gitignore에 있다. 고치기 전 화면은 임시 git worktree에서 다른 포트로 띄우고 끝나면 지운다.
import { execFileSync, execSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { chromium } from "@playwright/test";

const AXE_VERSION = "4.13.0"; // agent-skills accessibility-engineering이 고정한 버전과 같게
const PHONE = { width: 390, height: 844 };
const WIDTHS = [320, 768, 1024, 1440];
const MISSING = "/items/__verify_missing__";
const DEFAULT_PATHS = ["/", "/saved", "/account", MISSING];
const RED = "#e00035";
const GREEN = "#0a7d32";
const HEADS = "h1, h2, h3, h4";

// ── 옵션 ──
const args = process.argv.slice(2);
let base = "http://localhost:3100";
let beforeRef = "auto";
const paths = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--base") base = args[++i];
  else if (args[i] === "--before") beforeRef = args[++i];
  else if (args[i] === "--no-before") beforeRef = null;
  else paths.push(args[i]);
}
const root = execSync("git rev-parse --show-toplevel", { encoding: "utf8" }).trim();
const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }).trim();
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const out = join(root, "test-results", "verify-ui", stamp);
mkdirSync(out, { recursive: true });

// ── 무엇이 바뀌었나: 고치기 전 기준과 바뀐 화면 파일 ──
const UI = /^(src\/(app|components|lib)\/|docs\/design\/DESIGN\.md$)/;
const uncommitted = git("status", "--porcelain")
  .split("\n")
  .map((l) => l.slice(3).replace(/^"|"$/g, ""))
  .filter((f) => UI.test(f));
if (beforeRef === "auto") {
  if (uncommitted.length) beforeRef = "HEAD";
  else {
    // 커밋까지 했으면 main에서 갈라진 곳과 비교한다
    let mb = null;
    try {
      mb = git("merge-base", "HEAD", "origin/main");
    } catch {}
    beforeRef = mb && mb !== git("rev-parse", "HEAD") ? mb : null;
  }
}
const changed = beforeRef
  ? [...new Set([...git("diff", "--name-only", beforeRef).split("\n"), ...uncommitted])].filter((f) => UI.test(f))
  : [];
if (beforeRef && !changed.length) beforeRef = null; // 화면 파일이 그대로면 비교할 것이 없다

// 바뀐 파일 → 다시 볼 화면. 공통(컴포넌트·스타일·토큰·lib)이 바뀌면 전부
function pathsFor(files) {
  const set = new Set();
  for (const f of files) {
    const m = f.match(/^src\/app\/(.*)$/);
    if (!m || /^(layout\.tsx|globals\.css|theme\.css)$/.test(m[1])) return [...DEFAULT_PATHS, "@first-item", "/dev/components"];
    const rest = m[1];
    if (rest === "not-found.tsx") set.add(MISSING);
    else if (rest.startsWith("items/")) set.add(MISSING).add("@first-item");
    else if (rest.startsWith("dev/")) set.add("/dev/components");
    else if (/^[^/]+\.tsx?$/.test(rest)) set.add("/");
    else set.add(`/${rest.split("/")[0]}`);
  }
  return [...set];
}
if (!paths.length) paths.push(...(changed.length ? pathsFor(changed) : [...DEFAULT_PATHS, "@first-item"]));

// axe-core는 프로젝트 의존성이 아니다: npx 캐시에서 고정 버전을 받아 그 파일을 페이지에 넣는다
const npxBin = execSync(`npx --yes -p axe-core@${AXE_VERSION} -c 'echo $PATH'`, { encoding: "utf8" })
  .trim()
  .split(":")[0];
const axePath = join(dirname(npxBin), "axe-core", "axe.min.js");

// ── 고치기 전 서버: 임시 worktree + 빈 포트 ──
const freePort = (p) =>
  new Promise((ok) => {
    const s = createServer()
      .once("error", () => ok(freePort(p + 1)))
      .once("listening", () => s.close(() => ok(p)))
      .listen(p);
  });
async function waitUp(url, sec) {
  for (let i = 0; i < sec; i++) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}
let before = null;
function stopBefore() {
  if (!before || before.stopped) return;
  try {
    process.kill(-before.proc.pid);
  } catch {}
  try {
    git("worktree", "remove", "--force", before.dir);
  } catch {}
  before.stopped = true;
}
process.on("exit", stopBefore);
if (beforeRef) {
  const sha = git("rev-parse", "--short", beforeRef);
  const dir = join(tmpdir(), `yujaem-verify-before-${process.pid}`);
  git("worktree", "add", "--detach", dir, sha);
  // Turbopack은 폴더 밖을 가리키는 node_modules를 읽지 않아 그 폴더에 설치한다(pnpm 저장소에서 연결만 하므로 몇 초)
  execSync("pnpm install --frozen-lockfile --offline --silent", { cwd: dir, stdio: "ignore" });
  for (const f of [".env.local", ".env.development.local"])
    if (existsSync(join(root, f))) copyFileSync(join(root, f), join(dir, f));
  const port = await freePort(3101);
  const proc = spawn("sh", ["-c", `node scripts/sync-design-assets.mjs && exec node_modules/.bin/next dev --port ${port}`], {
    cwd: dir,
    detached: true,
    stdio: "ignore",
  });
  before = { ref: beforeRef, sha, dir, proc, base: `http://localhost:${port}` };
  if (!(await waitUp(`${before.base}/`, 120))) {
    stopBefore();
    throw new Error("고치기 전 서버가 120초 안에 뜨지 않았다");
  }
}

const browser = await chromium.launch();
async function open(srv, width, height, path) {
  const page = await browser.newPage({ viewport: { width, height } });
  const res = await page.goto(srv + path, { waitUntil: "networkidle" });
  return { page, status: res?.status() };
}

// 피드에 항목이 있으면 첫 상세 화면도 본다
if (paths.includes("@first-item")) {
  const { page } = await open(base, PHONE.width, PHONE.height, "/");
  const href = await page.evaluate(() => document.querySelector('a[href^="/items/"]')?.getAttribute("href"));
  await page.close();
  paths.splice(paths.indexOf("@first-item"), 1, ...(href ? [href] : []));
}

// ── 한 화면 재기: 1·2·4·5번 규칙 ──
async function measure(srv, path) {
  const r = { problems: [] };
  const add = (p) => r.problems.push({ sel: null, detail: "", ...p });
  const { page, status } = await open(srv, PHONE.width, PHONE.height, path);
  r.status = status;
  r.finalPath = new URL(page.url()).pathname;

  await page.addScriptTag({ path: axePath });
  const axe = await page.evaluate(() =>
    window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
      resultTypes: ["violations"],
    }),
  );
  for (const v of axe.violations) {
    const rule =
      v.id.startsWith("heading") || v.id === "page-has-heading-one"
        ? 4
        : v.id.includes("contrast") || v.id === "link-in-text-block"
          ? 5
          : v.id.includes("focus") || v.id === "tabindex" || v.id === "scrollable-region-focusable"
            ? 1
            : null;
    for (const n of v.nodes) {
      const sel = String(n.target[0]);
      // 화면 전체 문제(h1 없음 등)는 첫 제목에 표시한다
      const mark = sel !== "html" ? sel : rule === 4 ? HEADS : null;
      add({ rule, id: v.id, sel: mark, where: sel, text: v.help, detail: (n.any[0] || n.all[0] || n.none[0])?.message ?? "" });
    }
  }

  // 4번: h1 하나 (axe는 h1이 없는 것만 잡고 두 개인 것은 안 잡는다)
  r.headings = await page.evaluate(() =>
    [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")]
      .filter((h) => h.getClientRects().length)
      .map((h) => ({ level: +h.tagName[1], text: h.textContent.trim().slice(0, 30) })),
  );
  const h1s = r.headings.filter((h) => h.level === 1).length;
  if (h1s !== 1) add({ rule: 4, id: "h1-count", sel: HEADS, where: "html", text: `h1이 ${h1s}개 (하나여야 함)`, detail: r.headings.map((h) => `h${h.level} ${h.text}`).join(" / ") });

  // 5번: 입력칸 안내 글(placeholder) 대비. axe는 placeholder를 검사하지 않는다
  const ph = await page.evaluate(() => {
    const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, b]) => {
      const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const bgOf = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = rgb(getComputedStyle(e).backgroundColor);
        if (c.length === 3 || c[3] > 0) return c.slice(0, 3);
      }
      return [255, 255, 255];
    };
    return [...document.querySelectorAll("input[placeholder],textarea[placeholder]")]
      .filter((i) => i.getClientRects().length)
      .map((i) => {
        const fg = rgb(getComputedStyle(i, "::placeholder").color).slice(0, 3);
        const [a, b] = [lum(fg), lum(bgOf(i))].sort((x, y) => y - x);
        return { sel: i.id ? `#${i.id}` : `input[placeholder="${i.placeholder}"]`, text: i.placeholder, ratio: Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100 };
      });
  });
  for (const p of ph)
    if (p.ratio < 4.5) add({ rule: 5, id: "placeholder-contrast", sel: p.sel, where: p.sel, text: `입력칸 안내 글 "${p.text}" 대비 ${p.ratio}:1 (기준 4.5:1)` });

  // 1번: Tab만으로 누르는 것 모두에 닿고, 닿을 때 테두리가 생기는지.
  // 시작할 때(초점 없음) 요소마다 테두리 모양을 적어 두고 Tab으로 닿았을 때와 비교한다
  const tab = await page.evaluate(() => {
    const ring = (el) =>
      [el, el.parentElement, el.parentElement?.parentElement]
        .filter(Boolean)
        .map((e) => {
          const s = getComputedStyle(e);
          return `${s.outlineStyle} ${s.outlineWidth} ${s.boxShadow}`;
        })
        .join("|");
    window.__vuRing = ring;
    const usable = (e) =>
      e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && !e.closest('[inert],[aria-hidden="true"]') && !e.hasAttribute("data-radix-focus-guard");
    const all = [...document.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(usable);
    // 처음부터 초점이 가 있던 요소(대화상자가 열리며 자동 초점)는 비교할 기준이 없어 뺀다
    window.__vuBase = all.map((e, i) => {
      e.dataset.vu = i;
      return e === document.activeElement ? null : ring(e);
    });
    return { total: all.length, labels: all.map((e) => (e.getAttribute("aria-label") || e.textContent || e.getAttribute("placeholder") || e.tagName).trim().slice(0, 30)) };
  });
  const reached = new Set();
  const noRing = [];
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      if (el.dataset.vu === undefined) return { key: el.outerHTML.slice(0, 120), idx: null };
      const b = window.__vuBase[+el.dataset.vu];
      return { key: el.dataset.vu, idx: +el.dataset.vu, visible: b === null || window.__vuRing(el) !== b };
    });
    if (!info || reached.has(info.key)) break;
    reached.add(info.key);
    if (info.idx !== null && !info.visible) noRing.push(tab.labels[info.idx]);
  }
  const unreached = tab.labels.filter((_, i) => !reached.has(String(i)));
  r.tab = { total: tab.total, reached: tab.total - unreached.length };
  if (unreached.length) add({ rule: 1, id: "tab-unreached", where: "Tab", text: `Tab으로 닿지 않는 곳 ${unreached.length}개`, detail: unreached.join(" / ") });
  for (const l of noRing) add({ rule: 1, id: "focus-not-visible", where: l, text: `"${l}"에 초점이 가도 테두리가 안 바뀜` });
  await page.close();

  // 2번: 폭마다 가로로 넘치거나 잘리는 곳
  for (const w of WIDTHS) {
    const { page: pg } = await open(srv, w, 900, path);
    const over = await pg.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const scroll = document.documentElement.scrollWidth > vw;
      // 가로 스크롤 칸(분야 줄 등) 안에 있는 것은 일부러 넘치는 것이라 뺀다
      const inScroller = (e) => {
        for (let p = e.parentElement; p; p = p.parentElement) {
          const o = getComputedStyle(p).overflowX;
          if (o === "auto" || o === "scroll" || o === "hidden") return true;
        }
        return false;
      };
      const cut = [...document.body.querySelectorAll("*")]
        .filter((e) => {
          const b = e.getBoundingClientRect();
          return b.width && (b.right > vw + 1 || b.left < -1) && !inScroller(e);
        })
        .slice(0, 5)
        .map((e) => (e.textContent || e.tagName).trim().slice(0, 30));
      return { scroll, cut };
    });
    if (over.scroll || over.cut.length) add({ rule: 2, id: "overflow", where: `${w}px`, text: `${w}px에서 화면 밖으로 넘침`, detail: over.cut.join(" / ") });
    await pg.close();
  }
  return r;
}

// ── 표시해서 찍기 ──
async function shoot(srv, path, width, marks, file) {
  const { page } = await open(srv, width, width === PHONE.width ? PHONE.height : 900, path);
  await page.evaluate((ms) => {
    for (const m of ms) {
      let el;
      try {
        el = m.sel && document.querySelector(m.sel);
      } catch {}
      if (!el) continue;
      const b = el.getBoundingClientRect();
      const box = document.createElement("div");
      Object.assign(box.style, {
        position: "absolute", left: `${b.left + scrollX - 4}px`, top: `${b.top + scrollY - 4}px`, width: `${b.width + 8}px`, height: `${b.height + 8}px`,
        outline: `3px solid ${m.color}`, zIndex: 99999, pointerEvents: "none",
      });
      const tag = document.createElement("span");
      tag.textContent = m.label;
      Object.assign(tag.style, { position: "absolute", left: "-12px", top: "-14px", background: m.color, color: "#fff", font: "700 12px sans-serif", borderRadius: "10px", padding: "2px 6px", whiteSpace: "nowrap" });
      box.appendChild(tag);
      document.body.appendChild(box);
    }
  }, marks);
  await page.screenshot({ path: join(out, file), fullPage: true });
  await page.close();
}

// 두 캡처를 한 장에 나란히 (따로 그림 도구 없이 브라우저로 붙인다. 빈 페이지는 file:// 그림을 막아 data URL로 넣는다)
async function sideBySide(leftFile, rightFile, leftLabel, rightLabel, file) {
  const page = await browser.newPage({ viewport: { width: 900, height: 400 } });
  const img = (f, label, color) =>
    `<figure><figcaption style="background:${color}">${label}</figcaption><img src="data:image/png;base64,${readFileSync(join(out, f)).toString("base64")}"></figure>`;
  await page.setContent(
    `<style>body{margin:0;display:flex;gap:24px;align-items:flex-start;background:#fff;font:700 15px sans-serif}
     figure{margin:0;flex:1}figcaption{color:#fff;padding:8px 12px}img{width:100%;display:block;border:1px solid #ddd}</style>
     ${img(leftFile, leftLabel, RED)}${img(rightFile, rightLabel, GREEN)}`,
  );
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.screenshot({ path: join(out, file), fullPage: true });
  await page.close();
}

// ── 화면마다: 고친 뒤 재기 → (있으면) 고치기 전 재기 → 비교 → 캡처 ──
const slug = (p) => p.replace(/^\/$/, "home").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
const key = (p) => `${p.id}|${p.where}`;
const results = [];
for (const path of paths) {
  const name = slug(path);
  const after = await measure(base, path);
  const r = { path, name, after, shots: {} };
  if (after.finalPath !== path && results.some((x) => x.after.finalPath === after.finalPath)) {
    r.skipped = `${after.finalPath}로 넘어감 (이미 본 화면)`;
    results.push(r);
    continue;
  }
  if (before) r.before = await measure(before.base, path);
  const beforeKeys = new Set((r.before?.problems ?? []).map(key));
  const afterKeys = new Set(after.problems.map(key));
  r.fixed = (r.before?.problems ?? []).filter((p) => !afterKeys.has(key(p)));
  r.added = before ? after.problems.filter((p) => !beforeKeys.has(key(p))) : [];
  r.still = before ? after.problems.filter((p) => beforeKeys.has(key(p))) : after.problems;

  // 지금 남은 문제는 빨간 번호, 고쳐진 것은 초록 ✓
  after.problems.forEach((p, i) => {
    p.n = i + 1;
  });
  const afterMarks = [
    ...after.problems.map((p) => ({ sel: p.sel, color: RED, label: String(p.n) })),
    ...r.fixed.map((p) => ({ sel: p.sel, color: GREEN, label: "✓" })),
  ];
  r.shots.after = `${name}-390-after.png`;
  await shoot(base, path, PHONE.width, afterMarks, r.shots.after);
  r.shots.widths = WIDTHS.map((w) => `${name}-${w}.png`);
  for (const w of WIDTHS) await shoot(base, path, w, [], `${name}-${w}.png`);
  if (before) {
    const marks = r.before.problems.map((p) => ({ sel: p.sel, color: RED, label: "!" }));
    await shoot(before.base, path, PHONE.width, marks, `${name}-390-before.png`);
    await shoot(before.base, path, 1440, [], `${name}-1440-before.png`);
    await sideBySide(`${name}-390-before.png`, r.shots.after, `고치기 전 (${before.sha})`, "고친 뒤 (지금)", `${name}-compare-390.png`);
    await sideBySide(`${name}-1440-before.png`, `${name}-1440.png`, `고치기 전 (${before.sha})`, "고친 뒤 (지금)", `${name}-compare-1440.png`);
    r.shots.compare = [`${name}-compare-390.png`, `${name}-compare-1440.png`];
  }
  results.push(r);
}
await browser.close();
stopBefore();

// ── 보고서 ──
const ruleName = { 1: "Tab 이동", 2: "화면 폭", 3: "상태", 4: "제목 단계", 5: "색·대비", null: "기타" };
const MANUAL = [
  "3번: 이 화면의 로딩·빈·오류 상태가 각각 있는지 (빈 상태는 데이터 없이, 오류는 없는 주소로)",
  "5번: 고른 탭·끝난 항목 같은 상태가 색 말고 글자·굵기·표시로도 구분되는지",
  "폭 캡처 4장에서 겹침·어색한 줄바꿈 (스크립트는 넘침만 잡는다)",
];
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const row = (p) => `| ${p.n ?? "-"} | ${p.rule ?? "-"} ${ruleName[p.rule]} | ${esc(p.text)}${p.detail ? ` (${esc(p.detail)})` : ""} | \`${p.where}\` |`.replace(/\n/g, " ");
const mdTable = (list) => `| 번호 | 규칙 | 문제 | 위치 |\n|---|---|---|---|\n${list.map(row).join("\n")}\n\n`;
const htmlTable = (list) =>
  list.length
    ? `<table><tr><th>번호</th><th>규칙</th><th>문제</th><th>위치</th></tr>${list
        .map((p) => `<tr><td>${p.n ?? "-"}</td><td>${p.rule ?? "-"} ${ruleName[p.rule]}</td><td>${esc(p.text)}${p.detail ? `<br><small>${esc(p.detail)}</small>` : ""}</td><td><code>${esc(p.where)}</code></td></tr>`)
        .join("")}</table>`
    : "<p>없음</p>";
const head = before
  ? `고치기 전: ${before.ref} (${before.sha}), 고친 뒤: 지금 폴더. 바뀐 화면 파일 ${changed.length}개: ${changed.join(", ")}`
  : "고치기 전 비교 없음 (바뀐 화면 파일이 없거나 --no-before)";
let md = `# 화면 점검 결과 (${stamp})\n\n기준: docs/design/workflow.md 4절. 서버: ${base}\n${head}\n\n`;
let html = `<!doctype html><meta charset="utf-8"><title>화면 점검 ${stamp}</title>
<style>body{font:15px/1.6 sans-serif;max-width:1100px;margin:24px auto;padding:0 16px;color:#191f28}
img{max-width:100%;border:1px solid #ddd}table{border-collapse:collapse;margin:8px 0}td,th{border:1px solid #ddd;padding:4px 8px;text-align:left;vertical-align:top}
.fix{color:${GREEN}}.bad{color:${RED}}.thumbs{display:flex;gap:8px;align-items:flex-start}.thumbs figure{margin:0;flex:1}</style>
<h1>화면 점검 결과</h1><p>${esc(head)}</p>`;
let total = 0;
for (const r of results) {
  const a = r.after;
  md += `## ${r.path} (HTTP ${a.status}${a.finalPath !== r.path ? ` → ${a.finalPath}` : ""})\n\n`;
  html += `<h2>${esc(r.path)}</h2>`;
  if (r.skipped) {
    md += `${r.skipped}. 로그인이 필요한 화면이면 /dev/components의 견본으로 본다\n\n`;
    html += `<p>${esc(r.skipped)}</p>`;
    continue;
  }
  md += `- 제목: ${a.headings.map((h) => `h${h.level} ${h.text}`).join(" → ") || "없음"}\n- Tab: ${a.tab.reached}/${a.tab.total}곳에 닿음\n`;
  if (r.shots.compare) {
    md += `- 전·후 비교: ${r.shots.compare.join(", ")}\n- 고쳐진 것 ${r.fixed.length}건, 새로 생긴 것 ${r.added.length}건, 원래 있던 것 ${r.still.length}건\n\n`;
    html += `<p><b class="fix">고쳐진 것 ${r.fixed.length}건</b> · <b class="bad">새로 생긴 것 ${r.added.length}건</b> · 원래 있던 것 ${r.still.length}건</p>`;
    html += r.shots.compare.map((f) => `<p><img src="${f}"></p>`).join("");
    for (const [title, list, cls] of [["고쳐진 것 (초록 ✓)", r.fixed, "fix"], ["새로 생긴 것", r.added, "bad"], ["원래 있던 것", r.still, ""]]) {
      if (!list.length) continue;
      md += `${title}:\n\n${mdTable(list)}`;
      html += `<h3 class="${cls}">${title}</h3>${htmlTable(list)}`;
    }
  } else {
    md += `- 캡처: ${r.shots.after}\n\n${a.problems.length ? mdTable(a.problems) : "자동 점검 문제 없음\n\n"}`;
    html += `<p><img src="${r.shots.after}" style="max-width:420px"></p><h3>문제</h3>${htmlTable(a.problems)}`;
  }
  md += `- 폭 캡처: ${r.shots.widths.join(", ")}\n\n직접 볼 것:\n${MANUAL.map((m) => `- ${m}`).join("\n")}\n\n`;
  html += `<h3>화면 폭 (고친 뒤)</h3><div class="thumbs">${r.shots.widths
    .map((f, i) => `<figure><figcaption>${WIDTHS[i]}px</figcaption><img src="${f}"></figure>`)
    .join("")}</div><h3>직접 볼 것</h3><ul>${MANUAL.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>`;
  total += a.problems.length;
}
md += `---\n자동 점검 문제 ${total}건 (지금 화면 기준). axe는 접근성 문제의 일부만 잡는다(Tab 순서의 자연스러움, 화면 낭독, 상태 화면은 사람이 본다).\n`;
html += `<hr><p>자동 점검 문제 ${total}건 (지금 화면 기준). axe는 접근성 문제의 일부만 잡는다.</p>`;
writeFileSync(join(out, "report.md"), md);
writeFileSync(join(out, "report.html"), html);
writeFileSync(join(out, "results.json"), JSON.stringify({ before: before && { ref: before.ref, sha: before.sha }, changed, results }, null, 2));
console.log(md);
console.log(`보고서: ${join(out, "report.html")}`);
process.exit(total ? 1 : 0);
