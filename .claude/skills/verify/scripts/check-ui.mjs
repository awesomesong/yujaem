// 화면 점검: docs/design/workflow.md 4절 UI 규칙과 WCAG 2.2 AA 중 기계로 잴 수 있는 것을 재고,
// 고치기 전(마지막 커밋)과 고친 뒤(지금 폴더) 화면을 나란히 캡처한다. 검사 내용은 lib/measure.mjs.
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
import { MISSING, measure, open, PHONE, WIDTHS } from "./lib/measure.mjs";
import { cropSpots, denseRows, SPOT, zoomNote } from "./lib/spots.mjs";

const AXE_VERSION = "4.13.0"; // agent-skills accessibility-engineering이 고정한 버전과 같게
const DEFAULT_PATHS = ["/", "/saved", "/account", MISSING];
const RED = "#e00035";
const ORANGE = "#c25e00";
const GREEN = "#0a7d32";
const PARALLEL = 3; // 화면 몇 개를 동시에 잴지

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
// -z: 한글·공백 경로를 그대로 준다. git()의 trim은 첫 줄 앞 공백(상태 칸)까지 잘라 파일 이름을 망가뜨려 쓰지 않는다
const gitList = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
const uncommitted = gitList("status", "--porcelain", "-z", "--no-renames")
  .map((l) => l.slice(3))
  .filter((f) => UI.test(f));
if (beforeRef === "auto") {
  // main에서 갈라진 곳과 비교한다: 커밋한 화면과 커밋 안 한 화면이 섞여 있어도 둘 다 본다
  try {
    beforeRef = git("merge-base", "HEAD", "origin/main");
  } catch {
    beforeRef = "HEAD";
  }
}
const changed = beforeRef
  ? [...new Set([...gitList("diff", "--name-only", "--no-renames", "-z", beforeRef), ...uncommitted])].filter((f) => UI.test(f))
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
  // Turbopack은 폴더 밖을 가리키는 node_modules를 읽지 않아 그 폴더에 설치한다(pnpm 저장소에서 연결만 하므로 몇 초).
  // 원래 폴더의 node_modules를 연결해 쓰면 설치가 원래 폴더를 바꿔 버리니 연결하지 않는다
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
const titleOf = async (srv) => {
  const { page } = await open(browser, srv, PHONE.width, PHONE.height, "/");
  const t = await page.title();
  const href = await page.evaluate(() => document.querySelector('a[href^="/items/"]')?.getAttribute("href"));
  await page.close();
  return { t, href };
};
const home = await titleOf(base);
const homeBefore = before ? await titleOf(before.base) : null;
// 피드에 항목이 있으면 첫 상세 화면도 본다
if (paths.includes("@first-item")) paths.splice(paths.indexOf("@first-item"), 1, ...(home.href ? [home.href] : []));

// 움직이는 그림이 찍는 순간마다 달라 '달라진 곳'으로 잡히지 않게 '움직임 줄이기'를 켜고 찍는다
const STILL = { reducedMotion: "reduce" };

// 사진이 다 뜬 뒤에 찍는다: 늦게 뜬 사진이 '달라진 곳'으로 잡히지 않게. 끝내 안 뜨는 사진은 5초만 기다린다
async function settle(page) {
  await page.evaluate(async () => {
    const loading = [...document.images].map((i) => {
      i.loading = "eager";
      // 파일을 받은 뒤에도 푸는(decode) 동안은 빈 자리로 찍힌다
      i.decoding = "sync";
      return i.decode().catch(() => {});
    });
    await Promise.race([Promise.all(loading), new Promise((r) => setTimeout(r, 5000))]);
    // 사진이 실패하면 글자 표지로 바뀌는 것까지 그려지게 한 번 더 기다린다
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 100)));
  });
}

// ── 표시해서 찍기 ──
async function shoot(srv, path, width, marks, file) {
  const { page } = await open(browser, srv, width, width === PHONE.width ? PHONE.height : 900, path, STILL);
  await settle(page);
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

// 전·후 두 캡처 + 달라진 곳(픽셀 비교)을 한 장에. 빈 페이지는 file:// 그림을 막아 data URL로 넣는다
// 달라진 곳은 표시 상자 없는 캡처(plainLeft·plainRight)끼리 비교한다
const data = (f) => `data:image/png;base64,${readFileSync(join(out, f)).toString("base64")}`;
async function compare(leftFile, rightFile, leftLabel, file, plainLeft, plainRight, width) {
  const page = await browser.newPage({ viewport: { width, height: 400 } });
  await page.setContent(
    `<style>body{margin:0;display:flex;gap:20px;align-items:flex-start;background:#fff;font:700 15px sans-serif}
     figure{margin:0;flex:1}figcaption{color:#fff;padding:8px 12px}img,canvas{width:100%;display:block;border:1px solid #ddd}
     [hidden]{display:none}</style>
     <figure><figcaption style="background:${RED}">${leftLabel}</figcaption><img id="a" src="${data(leftFile)}"></figure>
     <figure><figcaption style="background:${GREEN}">고친 뒤 (지금)</figcaption><img id="b" src="${data(rightFile)}"></figure>
     <figure><figcaption id="dl" style="background:#333">달라진 곳</figcaption><canvas id="d"></canvas></figure>
     <img id="pa" src="${data(plainLeft)}" hidden><img id="pb" src="${data(plainRight)}" hidden>`,
  );
  const pct = await page.evaluate(async () => {
    const [a, b] = [document.getElementById("pa"), document.getElementById("pb")];
    await Promise.all([a, b].map((i) => i.decode()));
    const w = Math.max(a.naturalWidth, b.naturalWidth);
    const h = Math.max(a.naturalHeight, b.naturalHeight);
    const px = (img) => {
      const c = new OffscreenCanvas(w, h);
      const x = c.getContext("2d");
      x.fillStyle = "#fff";
      x.fillRect(0, 0, w, h);
      x.drawImage(img, 0, 0);
      return x.getImageData(0, 0, w, h).data;
    };
    const [pa, pb] = [px(a), px(b)];
    const d = document.getElementById("d");
    d.width = w;
    d.height = h;
    const ctx = d.getContext("2d");
    const outImg = ctx.createImageData(w, h);
    let diff = 0;
    for (let i = 0; i < pa.length; i += 4) {
      const delta = Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2]);
      const g = (pb[i] + pb[i + 1] + pb[i + 2]) / 3;
      // 같은 곳은 흐린 회색, 달라진 곳은 진한 빨강 (글자 색을 조금 바꾼 것도 잡히게 문턱을 낮게)
      if (delta > 12) {
        diff++;
        outImg.data.set([230, 0, 53, 255], i);
      } else outImg.data.set([235 + g / 25, 235 + g / 25, 235 + g / 25, 255], i);
    }
    ctx.putImageData(outImg, 0, 0);
    const p = Math.round((diff / (w * h)) * 1000) / 10;
    document.getElementById("dl").textContent = `달라진 곳 (${p}%)`;
    return p;
  });
  await page.screenshot({ path: join(out, file), fullPage: true });
  await page.close();
  return pct;
}

// 달라진 곳만 잘라 두 배 선명하게 다시 찍고, 전·후를 실제 크기로 나란히(넓으면 위아래로) 놓는다.
// 페이지 전체를 담은 비교 그림은 길어서 채팅·보고서에서 줄어들면 글자를 읽을 수 없다
async function zoom(path, name, width, beforeFile, afterFile, label) {
  const blank = await browser.newPage();
  const still = async (srv, scale) => {
    const { page } = await open(browser, srv, width, width === PHONE.width ? PHONE.height : 900, path, { ...STILL, scale });
    await settle(page);
    const size = await page.evaluate(() => {
      const [d, b] = [document.documentElement, document.body];
      return { w: Math.max(d.scrollWidth, b.scrollWidth, innerWidth), h: Math.max(d.scrollHeight, b.scrollHeight, innerHeight) };
    });
    return { page, size };
  };
  // 한쪽 화면이 더 짧거나 좁으면 그 자리에는 찍을 것이 없다
  const snap = async ({ page, size }, r) => {
    const width = Math.min(r.w, size.w - r.x);
    const height = Math.min(r.h, size.h - r.y);
    if (width < 1 || height < 1) return null;
    return { width, png: (await page.screenshot({ fullPage: true, clip: { x: r.x, y: r.y, width, height } })).toString("base64") };
  };
  // 바뀐 곳은 2배 화면에서도 찾는다: srcset의 큰 파일만 바뀌면 1배 캡처는 같다. 긴 화면을 한 장에 담지 않게 조각으로 찍는다
  const STRIP = 2000;
  const sides = await Promise.all([still(before.base, 2), still(base, 2)]);
  const [w, h] = [Math.max(...sides.map((s) => s.size.w)), Math.max(...sides.map((s) => s.size.h))];
  const rows = [];
  for (let top = 0; top < h; top += STRIP) {
    const r = { x: 0, y: top, w, h: Math.min(STRIP, h - top) };
    const [was, now] = await Promise.all(sides.map((s) => snap(s, r)));
    rows.push(...(await blank.evaluate(denseRows, { was: was?.png, now: now?.png, top, w, h: r.h })));
  }
  await Promise.all(sides.map((s) => s.page.close()));
  const { spots, more } = await blank.evaluate(cropSpots, { b: data(beforeFile), a: data(afterFile), rows, ...SPOT, MAX_SPOTS: SPOT.MAX_SPOTS * 4 });
  if (!spots.length) {
    await blank.close();
    return { files: [], more, cut: 0, flaky: 0 };
  }
  const clips = async (srv, scale) => {
    const side = await still(srv, scale);
    const got = [];
    for (const { rect } of spots) got.push(await snap(side, rect));
    await side.page.close();
    return got;
  };
  // 다시 찍은 사진에서도 달라야 이번 변경이다. 바깥 사진이 한 번만 늦게 뜬 것은 여기서 빠진다.
  // 처음과 같은 1배로도 찍는다: srcset이 배율마다 다른 파일을 골라, 작은 파일만 바뀌면 2배에서는 같게 보인다
  // 잘라 낸 그림 전체가 아니라 처음에 달라진 곳(box)만 본다: 옆의 다른 사진이 늦게 뜬 것에 속지 않게
  const differs = (was, now, scale) =>
    blank.evaluate(
      ({ was, now, boxes, scale, MIN_PIXELS }) =>
        Promise.all(
          boxes.map(async (box, i) => {
            const [w, h] = [box.w * scale, box.h * scale];
            const [a, b] = await Promise.all(
              [was[i], now[i]].map(async (src) => {
                // 없는 자리는 cropSpots처럼 흰색으로 본다
                const x = new OffscreenCanvas(w, h).getContext("2d");
                x.fillStyle = "#fff";
                x.fillRect(0, 0, w, h);
                if (src) {
                  const img = new Image();
                  img.src = `data:image/png;base64,${src}`;
                  await img.decode();
                  x.drawImage(img, -box.x * scale, -box.y * scale);
                }
                return x.getImageData(0, 0, w, h).data;
              }),
            );
            let n = 0;
            for (let p = 0; p < a.length; p += 4)
              if (Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]) > 12) n++;
            return n >= MIN_PIXELS * scale * scale;
          }),
        ),
      { was: was.map((s) => s?.png), now: now.map((s) => s?.png), boxes: spots.map((s) => s.box), scale, MIN_PIXELS: SPOT.MIN_PIXELS },
    );
  const shots = [];
  for (const scale of [2, 1]) {
    const [was, now] = [await clips(before.base, scale), await clips(base, scale)];
    shots.push({ was, now, differs: await differs(was, now, scale) });
  }
  await blank.close();
  const real = [];
  let [unseen, flaky] = [more, 0];
  for (const [i, s] of spots.entries()) {
    const shot = shots.find((t) => t.differs[i]);
    if (shot) real.push({ ...s, was: shot.was[i], now: shot.now[i] });
    else if (s.capped) unseen++; // 잘린 아래쪽은 다시 찍어 보지 않았다
    else flaky++;
  }
  const files = [];
  for (const [i, { rect, box, was: left, now: right }] of real.slice(0, SPOT.MAX_SPOTS).entries()) {
    const stacked = rect.w > 700;
    // 테두리는 달라진 곳보다 4px 바깥에 둔다. 그림 끝이 달라져도 테두리가 잘리거나 달라진 곳을 덮지 않게 그림 둘레에 여백(EDGE)을 둔다
    const EDGE = 6;
    const [x, y] = [EDGE + box.x - 4, EDGE + box.y - 4];
    const wide = rect.w + EDGE * 2;
    const page = await browser.newPage({ viewport: { width: stacked ? wide : wide * 2 + 20, height: 400 }, deviceScaleFactor: 2 });
    const side = (shot, text, color) =>
      `<figure><figcaption style="background:${color}">${text}</figcaption><div>${shot ? `<img style="width:${shot.width}px" src="data:image/png;base64,${shot.png}"><i></i>` : "<p>이 화면에는 없는 자리</p>"}</div></figure>`;
    await page.setContent(
      `<style>body{margin:0;display:flex;flex-direction:${stacked ? "column" : "row"};gap:20px;background:#fff;font:700 15px sans-serif}
       figure{margin:0;width:${wide}px}figcaption{color:#fff;padding:8px 12px}div{position:relative;overflow:hidden;padding:${EDGE}px}img{display:block}
       i{position:absolute;left:${x}px;top:${y}px;width:${box.w + 8}px;height:min(${box.h + 8}px,100% - ${y}px);box-sizing:border-box;border:2px solid ${RED}}</style>
       ${side(left, label, RED)}${side(right, "고친 뒤 (지금)", GREEN)}`,
    );
    const file = `${name}-zoom-${width}-${i + 1}.png`;
    await page.screenshot({ path: join(out, file), fullPage: true });
    await page.close();
    files.push(file);
  }
  return { files, more: unseen + real.length - files.length, cut: real.slice(0, files.length).filter((s) => s.capped).length, flaky };
}

// ── 화면마다: 고친 뒤 재기 → (있으면) 고치기 전 재기 → 비교 → 캡처 ──
const slug = (p) => p.replace(/^\/$/, "home").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
const key = (p) => `${p.id}|${p.where}`;
const seen = new Set();
async function check(path) {
  const name = slug(path);
  const after = await measure(browser, base, path, { axePath, homeTitle: home.t, shoot: { dir: out, name } });
  const r = { path, name, after, shots: { ...after.shots } };
  if (after.finalPath !== path && (seen.has(after.finalPath) || paths.includes(after.finalPath))) {
    r.skipped = `${after.finalPath}로 넘어감 (이미 본 화면)`;
    return r;
  }
  seen.add(after.finalPath);
  if (before) r.before = await measure(browser, before.base, path, { axePath, homeTitle: homeBefore.t, shoot: null });
  const counted = (l) => l.filter((p) => p.level !== "info");
  const beforeKeys = new Set(counted(r.before?.problems ?? []).map(key));
  const afterKeys = new Set(after.problems.map(key));
  r.fixed = counted(r.before?.problems ?? []).filter((p) => !afterKeys.has(key(p)));
  // 같은 이름의 '고칠 것'이 전보다 많아졌으면 그만큼 새로 생긴 것으로 센다: '판단할 것'이 심해진 것, 이름이 같은 버튼이 하나 더 나빠진 것
  const errorsLeft = new Map();
  for (const p of r.before?.problems ?? []) if (p.level === "error") errorsLeft.set(key(p), (errorsLeft.get(key(p)) ?? 0) + 1);
  const isNew = (p) => {
    if (!beforeKeys.has(key(p))) return true;
    if (p.level !== "error") return false;
    const left = errorsLeft.get(key(p)) ?? 0;
    errorsLeft.set(key(p), left - 1);
    return left <= 0;
  };
  const added = new Set(before ? after.problems.filter(isNew) : []);
  r.added = [...added];
  r.still = after.problems.filter((p) => !added.has(p));

  // 고칠 것은 빨간 번호, 판단할 것은 주황 ?, 고쳐진 것은 초록 ✓
  after.problems.forEach((p, i) => {
    p.n = i + 1;
  });
  const marks = [
    ...after.problems.map((p) => ({ sel: p.sel, color: p.level === "warn" ? ORANGE : RED, label: p.level === "warn" ? `${p.n}?` : String(p.n) })),
    ...r.fixed.map((p) => ({ sel: p.sel, color: GREEN, label: "✓" })),
  ];
  r.shots.after = `${name}-390-after.png`;
  await shoot(base, path, PHONE.width, marks, r.shots.after);
  r.shots.widths = WIDTHS.map((w) => `${name}-${w}.png`);
  for (const w of WIDTHS) await shoot(base, path, w, [], `${name}-${w}.png`);
  if (before) {
    const bm = r.before.problems.filter((p) => p.level !== "info").map((p) => ({ sel: p.sel, color: p.level === "warn" ? ORANGE : RED, label: "!" }));
    await shoot(before.base, path, PHONE.width, bm, `${name}-390-before.png`);
    await shoot(before.base, path, PHONE.width, [], `${name}-390-before-plain.png`);
    await shoot(before.base, path, 1440, [], `${name}-1440-before.png`);
    const label = `고치기 전 (${before.sha})`;
    r.diff = [
      await compare(`${name}-390-before.png`, r.shots.after, label, `${name}-compare-390.png`, `${name}-390-before-plain.png`, `${name}-390.png`, 1350),
      await compare(`${name}-1440-before.png`, `${name}-1440.png`, label, `${name}-compare-1440.png`, `${name}-1440-before.png`, `${name}-1440.png`, 2400),
    ];
    const zooms = [
      await zoom(path, name, PHONE.width, `${name}-390-before-plain.png`, `${name}-390.png`, label),
      await zoom(path, name, 1440, `${name}-1440-before.png`, `${name}-1440.png`, label),
    ];
    r.shots.zoom = zooms.flatMap((z) => z.files);
    r.moreSpots = zooms.map((z) => z.more);
    r.cutSpots = zooms.map((z) => z.cut);
    r.flakySpots = zooms.map((z) => z.flaky);
    r.shots.compare = [`${name}-compare-390.png`, `${name}-compare-1440.png`];
  }
  return r;
}
const results = [];
for (let i = 0; i < paths.length; i += PARALLEL) results.push(...(await Promise.all(paths.slice(i, i + PARALLEL).map(check))));
await browser.close();
stopBefore();

// ── 보고서 ──
const ruleName = { 1: "Tab 이동", 2: "화면 폭", 3: "상태", 4: "제목 단계", 5: "색·대비", null: "기타" };
const LEVEL = { error: "고칠 것", warn: "판단할 것" };
// 기계로 판정하지 못하는 것: 확인했다고 쓰지 않는다(agent-skills accessibility-engineering: 화면 낭독기는 직접 확인 전까지 '확인 안 함')
const MANUAL = [
  "3번 상태: 로딩 캡처(느린 네트워크)·빈 상태·오류 화면이 각각 맞는지",
  "1.4.1 색만으로 구분하지 않기: 고른 탭·끝난 항목이 굵기·글자·표시로도 구분되는지",
  "폭 캡처에서 겹침·어색한 줄바꿈 (스크립트는 넘침·잘림·짧은 글 줄바꿈만 잡는다)",
  "화면 낭독기(VoiceOver): 제목·영역·링크로 이동, 입력칸 이름, 저장 알림(4.1.3)이 읽히는지. 직접 듣기 전까지 '확인 안 함'",
  "2.4.4 링크 글만 보고 어디로 가는지 알 수 있는지, 3.3.x 오류 안내",
];
const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const tag = (p) => `${p.rule ?? "-"} ${ruleName[p.rule]}${p.wcag ? ` · WCAG ${p.wcag}` : ""}`;
const row = (p) => `| ${p.n ?? "-"} | ${LEVEL[p.level] ?? ""} | ${tag(p)} | ${esc(p.text)}${p.detail ? ` (${esc(p.detail)})` : ""} | \`${String(p.where).replace(/\|/g, "/")}\` |`.replace(/\n/g, " ");
const mdTable = (list) => `| 번호 | 구분 | 규칙 | 문제 | 위치 |\n|---|---|---|---|---|\n${list.map(row).join("\n")}\n\n`;
const htmlTable = (list) =>
  list.length
    ? `<table><tr><th>번호</th><th>구분</th><th>규칙</th><th>문제</th><th>위치</th></tr>${list
        .map((p) => `<tr class="${p.level}"><td>${p.n ?? "-"}</td><td>${LEVEL[p.level] ?? ""}</td><td>${esc(tag(p))}</td><td>${esc(p.text)}${p.detail ? `<br><small>${esc(p.detail)}</small>` : ""}</td><td><code>${esc(p.where)}</code></td></tr>`)
        .join("")}</table>`
    : "<p>없음</p>";
const head = before
  ? `고치기 전: ${before.ref} (${before.sha}), 고친 뒤: 지금 폴더. 바뀐 화면 파일 ${changed.length}개: ${changed.join(", ")}`
  : "고치기 전 비교 없음 (바뀐 화면 파일이 없거나 --no-before)";
let md = `# 화면 점검 결과 (${stamp})\n\n기준: docs/design/workflow.md 4절, WCAG 2.2 AA. 서버: ${base}\n${head}\n\n`;
let html = `<!doctype html><meta charset="utf-8"><title>화면 점검 ${stamp}</title>
<style>body{font:15px/1.6 sans-serif;max-width:1200px;margin:24px auto;padding:0 16px;color:#191f28}
h1{font-size:32px;line-height:1.25}h2{font-size:24px;line-height:1.3;margin-top:40px}h3{font-size:19px;line-height:1.35}
img{max-width:100%;border:1px solid #ddd}table{border-collapse:collapse;margin:8px 0}td,th{border:1px solid #ddd;padding:4px 8px;text-align:left;vertical-align:top}
tr.warn td:nth-child(2){color:${ORANGE}}tr.error td:nth-child(2){color:${RED}}.fix{color:${GREEN}}.bad{color:${RED}}
.thumbs{display:flex;gap:6px;align-items:flex-start;overflow-x:auto}.thumbs figure{margin:0;flex:0 0 auto;width:150px}.thumbs img{width:100%}</style>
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
  const errs = a.problems.filter((p) => p.level === "error").length;
  const warns = a.problems.length - errs;
  md += `- 탭 제목: ${a.title} · 제목: ${a.headings.map((h) => `h${h.level} ${h.text}`).join(" → ") || "없음"} · Tab: ${a.tab.reached}/${a.tab.total}곳\n- 고칠 것 ${errs}건, 판단할 것 ${warns}건\n`;
  html += `<p>탭 제목 "${esc(a.title)}" · Tab ${a.tab.reached}/${a.tab.total}곳 · <b class="bad">고칠 것 ${errs}건</b> · 판단할 것 ${warns}건</p>`;
  if (r.shots.compare) {
    const note = zoomNote(r.shots.zoom.length, r.moreSpots, r.cutSpots, r.flakySpots);
    md += `- 달라진 곳 확대: ${[r.shots.zoom.join(", "), note].filter(Boolean).join(". ")}\n- 화면 전체 비교: ${r.shots.compare.join(", ")} (달라진 곳 390px ${r.diff[0]}%, 1440px ${r.diff[1]}%)\n- 고쳐진 것 ${r.fixed.length}건, 새로 생긴 것 ${r.added.length}건, 원래 있던 것 ${r.still.length}건\n\n`;
    html += `<p><b class="fix">고쳐진 것 ${r.fixed.length}건</b> · <b class="bad">새로 생긴 것 ${r.added.length}건</b> · 원래 있던 것 ${r.still.length}건</p>`;
    html += r.shots.zoom.length ? `<h3>달라진 곳 확대</h3>${r.shots.zoom.map((f) => `<p><a href="${f}"><img src="${f}"></a></p>`).join("")}<p>${esc(note)}</p>` : `<p>${esc(note)}</p>`;
    html += `<details><summary>화면 전체 비교 (누르면 원래 크기로 열림)</summary>${r.shots.compare.map((f) => `<p><a href="${f}"><img src="${f}"></a></p>`).join("")}</details>`;
    for (const [title, list, cls] of [["고쳐진 것 (초록 ✓)", r.fixed, "fix"], ["새로 생긴 것", r.added, "bad"], ["원래 있던 것", r.still, ""]]) {
      if (!list.length) continue;
      md += `${title}:\n\n${mdTable(list)}`;
      html += `<h3 class="${cls}">${title}</h3>${htmlTable(list)}`;
    }
  } else {
    md += `- 캡처: ${r.shots.after}\n\n${a.problems.length ? mdTable(a.problems) : "자동 점검 문제 없음\n\n"}`;
    html += `<p><img src="${r.shots.after}" style="max-width:420px"></p><h3>문제</h3>${htmlTable(a.problems)}`;
  }
  const extra = [
    ...(a.dialogs ?? []).filter((d) => d.shot).map((d) => [d.shot, `"${d.name}" 연 화면`]),
    ...(r.shots.loading ? [[r.shots.loading, "느린 네트워크에서 처음 보이는 화면(로딩 상태)"]] : []),
    ...(r.shots.long ? [[r.shots.long, "긴 글을 넣은 320px 화면"]] : []),
  ];
  if (extra.length) {
    md += `- 그 밖 캡처: ${extra.map(([f, t]) => `${t} ${f}`).join(", ")}\n`;
    html += `<h3>열어 본 창·로딩·긴 글</h3><div class="thumbs">${extra.map(([f, t]) => `<figure><figcaption>${esc(t)}</figcaption><img src="${f}"></figure>`).join("")}</div>`;
  }
  if (a.info.length) {
    md += `- 참고(문제 아님): ${[...new Set(a.info)].slice(0, 6).join(" / ")}\n`;
    html += `<h3>참고 (문제 아님)</h3><ul>${[...new Set(a.info)].slice(0, 10).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
  }
  md += `- 폭 캡처: ${r.shots.widths.join(", ")}\n\n직접 볼 것:\n${MANUAL.map((m) => `- ${m}`).join("\n")}\n\n`;
  html += `<h3>화면 폭 (고친 뒤)</h3><div class="thumbs">${r.shots.widths.map((f, i) => `<figure><figcaption>${WIDTHS[i]}px</figcaption><img src="${f}"></figure>`).join("")}</div>
  <h3>직접 볼 것 (확인 안 함)</h3><ul>${MANUAL.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>`;
  total += errs;
}
md += `---\n고칠 것 ${total}건 (지금 화면 기준). 자동 점검은 접근성 문제의 일부만 잡는다. "직접 볼 것"은 사람이 확인하기 전까지 확인하지 않은 것이다.\n`;
html += `<hr><p>고칠 것 ${total}건 (지금 화면 기준). 자동 점검은 접근성 문제의 일부만 잡는다. "직접 볼 것"은 사람이 확인하기 전까지 확인하지 않은 것이다.</p>`;
writeFileSync(join(out, "report.md"), md);
writeFileSync(join(out, "report.html"), html);
writeFileSync(join(out, "results.json"), JSON.stringify({ before: before && { ref: before.ref, sha: before.sha }, changed, results }, null, 2));
console.log(md);
console.log(`보고서: ${join(out, "report.html")}`);
process.exit(total ? 1 : 0);
