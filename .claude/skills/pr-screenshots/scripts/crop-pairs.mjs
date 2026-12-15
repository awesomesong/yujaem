// verify 점검이 찍은 전·후 캡처에서 달라진 곳만 같은 크기로 잘라 PR 본문용 표를 만든다.
//
// 쓰는 법:
//   node .claude/skills/pr-screenshots/scripts/crop-pairs.mjs
//   옵션: --run <점검 폴더>   기본은 가장 최근 test-results/verify-ui/<시각>
//         --base-ref <git 기준> PR이 합쳐질 곳. 기본 origin/main
//         --pair "<이름>" <전.png> <후.png>   점검이 찍지 않은 상태(열린 창, 알림)를 더한다
//         --new "<이름>" <후.png>             전 화면이 없는 새 화면을 더한다
// 결과: <점검 폴더>/pr/screenshots.md 와 잘라 낸 *.png
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";

const GAP = 40; // 이만큼 안쪽으로 떨어진 변경은 한 곳으로 본다(px)
const PAD = 32; // 잘라 낸 곳 둘레에 남기는 여백
const MIN_HEIGHT = 480; // 작은 변경도 주변이 보이게 남기는 최소 높이
const TAIL = 200; // 화면 끝까지 이만큼 안쪽으로 남으면 끝까지 싣는다(창 아래쪽이 잘리지 않게)
const MAX_HEIGHT = 900; // 한 장의 최대 높이. 아래로 밀린 화면 전체가 잡히는 것을 막는다
const MAX_SPOTS = 3; // 화면·폭마다 싣는 곳
const MIN_PIXELS = 20; // 이보다 적게 달라지면 글자 가장자리 흔들림으로 본다
const MIN_WIDTH = 640; // PC 화면에서 주변이 보이게 남기는 최소 폭

const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const root = git("rev-parse", "--show-toplevel");

const args = process.argv.slice(2);
let run = null;
let baseRef = "origin/main";
const extra = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--run") run = resolve(args[++i]);
  else if (args[i] === "--base-ref") baseRef = args[++i];
  else if (args[i] === "--pair") extra.push({ label: args[++i], before: resolve(args[++i]), after: resolve(args[++i]) });
  else if (args[i] === "--new") extra.push({ label: args[++i], before: null, after: resolve(args[++i]) });
  else fail(`모르는 옵션: ${args[i]}`);
}

// ── 이 PR의 전·후가 맞는 점검인지 확인 ──
const runs = join(root, "test-results", "verify-ui");
if (!run) {
  const last = existsSync(runs) ? readdirSync(runs).filter((d) => existsSync(join(runs, d, "results.json"))).sort().at(-1) : null;
  if (!last) fail("화면 점검 결과가 없다. verify 스킬의 check-ui.mjs를 먼저 돌린다");
  run = join(runs, last);
}
const resultsFile = join(run, "results.json");
const { before, results } = JSON.parse(readFileSync(resultsFile, "utf8"));
const base = git("merge-base", "HEAD", baseRef);
const rerun = `node .claude/skills/verify/scripts/check-ui.mjs --before ${base.slice(0, 7)}`;
if (!before || !base.startsWith(before.sha)) fail(`이 점검의 '전'(${before?.sha ?? "없음"})이 PR의 시작점(${base.slice(0, 7)})이 아니다. 다시 돌린다: ${rerun}`);
const checkedAt = statSync(resultsFile).mtimeMs;
const uiFiles = ["src/app", "src/components", "src/lib", "docs/design/DESIGN.md"];
const changed = [...git("diff", "--name-only", base, "--", ...uiFiles).split("\n"), ...git("ls-files", "-o", "--exclude-standard", "--", ...uiFiles).split("\n")];
const newer = changed.filter((f) => f && existsSync(join(root, f)) && statSync(join(root, f)).mtimeMs > checkedAt);
if (newer.length) fail(`점검한 뒤에 화면 파일이 또 바뀌었다(${newer.join(", ")}). 다시 돌린다: ${rerun}`);

// ── 비교할 짝 모으기 ──
const NAMES = { "/": "첫 화면", "/saved": "저장함", "/account": "내 계정", "/dev/components": "컴포넌트 모음" };
const nameOf = (r) => NAMES[r.path] ?? (r.after.status === 404 ? "없는 항목" : r.path.startsWith("/items/") ? "상세" : r.path);
const shots = [];
for (const r of results) {
  if (r.skipped || !r.before) continue;
  const isNew = r.before.status === 404 && r.after.status !== 404;
  for (const [device, b, a] of [
    ["휴대폰", `${r.name}-390-before-plain.png`, `${r.name}-390.png`],
    ["PC", `${r.name}-1440-before.png`, `${r.name}-1440.png`],
  ])
    shots.push({ label: `${nameOf(r)}, ${device}`, before: isNew ? null : join(run, b), after: join(run, a) });
}
shots.push(...extra);
for (const s of shots) for (const f of [s.before, s.after]) if (f && !existsSync(f)) fail(`캡처 파일이 없다: ${f}`);

const out = join(run, "pr");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// ── 달라진 곳을 찾아 전·후를 같은 네모로 자르기 ──
const browser = await chromium.launch();
const page = await browser.newPage();
const url = (f) => f && `data:image/png;base64,${readFileSync(f).toString("base64")}`;
const pairs = [];
const fresh = [];
const same = [];
const left = [];
for (const [n, s] of shots.entries()) {
  const got = await page.evaluate(
    async ({ b, a, GAP, PAD, TAIL, MIN_HEIGHT, MAX_HEIGHT, MAX_SPOTS, MIN_PIXELS, MIN_WIDTH }) => {
      const load = async (src) => {
        const i = new Image();
        i.src = src;
        await i.decode();
        return i;
      };
      const cut = (img, r) => {
        const c = document.createElement("canvas");
        c.width = r.w;
        c.height = r.h;
        const x = c.getContext("2d");
        x.fillStyle = "#fff";
        x.fillRect(0, 0, r.w, r.h);
        x.drawImage(img, -r.x, -r.y);
        return c.toDataURL("image/png").split(",")[1];
      };
      const after = await load(a);
      if (!b) return { spots: [{ after: cut(after, { x: 0, y: 0, w: after.naturalWidth, h: Math.min(after.naturalHeight, MAX_HEIGHT) }) }], more: 0 };
      const before = await load(b);
      const w = Math.max(before.naturalWidth, after.naturalWidth);
      const h = Math.max(before.naturalHeight, after.naturalHeight);
      const px = (img) => {
        const x = new OffscreenCanvas(w, h).getContext("2d");
        x.fillStyle = "#fff";
        x.fillRect(0, 0, w, h);
        x.drawImage(img, 0, 0);
        return x.getImageData(0, 0, w, h).data;
      };
      const [pb, pa] = [px(before), px(after)];
      const spots = [];
      for (let y = 0; y < h; y++) {
        let count = 0;
        let x0 = w;
        let x1 = 0;
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2]) <= 12) continue;
          count++;
          if (x < x0) x0 = x;
          x1 = x;
        }
        if (!count) continue;
        const last = spots.at(-1);
        if (last && y - last.y1 <= GAP) Object.assign(last, { y1: y, x0: Math.min(last.x0, x0), x1: Math.max(last.x1, x1), count: last.count + count });
        else spots.push({ y0: y, y1: y, x0, x1, count });
      }
      // 자를 세로 범위. 작은 변경은 MIN_HEIGHT까지 위아래로 넓힌다
      const span = (p) => {
        const need = p.y1 - p.y0 + PAD * 2;
        const sh = Math.min(h, Math.max(need, MIN_HEIGHT));
        const y = Math.round(Math.min(Math.max(0, (p.y0 + p.y1 - sh) / 2), h - sh));
        const toEnd = h - y <= MAX_HEIGHT && h - y - sh <= TAIL;
        return { y, h: toEnd ? h - y : Math.min(sh, MAX_HEIGHT), capped: sh > MAX_HEIGHT };
      };
      // 넓힌 범위가 겹치면 한 곳으로 합친다
      const real = [];
      for (const p of spots.filter((q) => q.count >= MIN_PIXELS)) {
        const last = real.at(-1);
        const prev = last && span(last);
        if (prev && span(p).y < prev.y + prev.h) Object.assign(last, { y1: p.y1, x0: Math.min(last.x0, p.x0), x1: Math.max(last.x1, p.x1) });
        else real.push({ ...p });
      }
      // 최대 높이를 넘긴 곳 아래는 대개 밀린 화면이라 싣지 않고 몇 곳인지만 알린다
      const cappedAt = real.findIndex((p) => span(p).capped);
      const keep = Math.min(MAX_SPOTS, cappedAt < 0 ? MAX_SPOTS : cappedAt + 1);
      const shown = real.slice(0, keep).map((p) => {
        const cw = Math.min(w, Math.max(p.x1 - p.x0 + PAD * 2, MIN_WIDTH));
        const x = Math.round(Math.min(Math.max(0, (p.x0 + p.x1 - cw) / 2), w - cw));
        const { y, h: ch } = span(p);
        const r = { x, y, w: cw, h: ch };
        return { before: cut(before, r), after: cut(after, r) };
      });
      return { spots: shown, more: real.length - shown.length };
    },
    { b: url(s.before), a: url(s.after), GAP, PAD, TAIL, MIN_HEIGHT, MAX_HEIGHT, MAX_SPOTS, MIN_PIXELS, MIN_WIDTH },
  );
  if (!got.spots.length) same.push(s.label);
  if (got.more) left.push(`${s.label} ${got.more}곳`);
  got.spots.forEach((p, i) => {
    const row = { label: got.spots.length > 1 ? `${s.label} (${i + 1})` : s.label };
    for (const side of ["before", "after"]) {
      if (!p[side]) continue;
      row[side] = `${n + 1}-${i + 1}-${side}.png`;
      writeFileSync(join(out, row[side]), Buffer.from(p[side], "base64"));
    }
    (row.before ? pairs : fresh).push(row);
  });
}
await browser.close();

// ── PR 본문에 넣을 표 (gh --attach는 마크다운 그림 주소만 바꿔 준다) ──
let md = "";
if (pairs.length) {
  md += "| 화면 | As-is | To-be |\n| --- | --- | --- |\n";
  for (const p of pairs) md += `| ${p.label} | ![${p.label} As-is](./${p.before}) | ![${p.label} To-be](./${p.after}) |\n`;
}
if (fresh.length) {
  md += `${md ? "\n" : ""}| 화면 | To-be |\n| --- | --- |\n`;
  for (const p of fresh) md += `| ${p.label} | ![${p.label} To-be](./${p.after}) |\n`;
}
if (md) {
  md += `\nAs-is는 \`${before.sha}\`, 달라진 곳만 잘랐다.`;
  if (left.length) md += ` 아래쪽에 더 달라졌지만 싣지 않은 곳: ${left.join(" · ")}.`;
  if (same.length) md += ` 그대로인 화면: ${same.join(" · ")}.`;
  md += "\n";
}
writeFileSync(join(out, "screenshots.md"), md);
console.log(`점검한 화면: ${results.map((r) => r.path).join(" ")} (바뀐 화면이 빠졌으면 ${rerun})\n`);
console.log(md ? `${join(out, "screenshots.md")}\n\n${md}` : "점검한 화면에서 달라진 곳이 없다. 열린 창·알림처럼 점검이 찍지 않은 상태가 바뀌었으면 --pair로 더한다");
