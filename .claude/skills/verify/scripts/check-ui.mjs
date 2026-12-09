// 화면 점검: workflow.md §4의 UI 규칙 1~5 중 기계로 잴 수 있는 것을 재고, 문제 위치를 표시한 캡처를 남긴다.
// 쓰는 법: node .claude/skills/verify/scripts/check-ui.mjs [--base http://localhost:3100] [경로 ...]
// 결과: test-results/verify-ui/<시각>/report.md, results.json, *.png (test-results/는 .gitignore에 있음)
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { chromium } from "@playwright/test";

const AXE_VERSION = "4.13.0"; // agent-skills accessibility-engineering이 고정한 버전과 같게
const PHONE = { width: 390, height: 844 };
const WIDTHS = [320, 768, 1024, 1440];
const DEFAULT_PATHS = ["/", "/saved", "/account", "/items/__verify_missing__"];

const args = process.argv.slice(2);
let base = "http://localhost:3100";
const paths = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--base") base = args[++i];
  else paths.push(args[i]);
}
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const out = join(process.cwd(), "test-results", "verify-ui", stamp);
mkdirSync(out, { recursive: true });

// axe-core는 프로젝트 의존성이 아니다: npx 캐시에서 고정 버전을 받아 그 파일을 페이지에 넣는다
const npxBin = execSync(`npx --yes -p axe-core@${AXE_VERSION} -c 'echo $PATH'`, { encoding: "utf8" })
  .trim()
  .split(":")[0];
const axePath = join(dirname(npxBin), "axe-core", "axe.min.js");

const browser = await chromium.launch();
const results = [];

async function open(width, height, path) {
  const page = await browser.newPage({ viewport: { width, height } });
  const res = await page.goto(base + path, { waitUntil: "networkidle" });
  return { page, status: res?.status() };
}

// 피드에 항목이 있으면 첫 상세 화면도 본다
if (paths.length === 0) {
  paths.push(...DEFAULT_PATHS);
  const { page } = await open(PHONE.width, PHONE.height, "/");
  const href = await page.evaluate(() => document.querySelector('a[href^="/items/"]')?.getAttribute("href"));
  if (href) paths.splice(3, 0, href);
  await page.close();
}

const slug = (p) => p.replace(/^\/$/, "home").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");

for (const path of paths) {
  const r = { path, problems: [], manual: [], shots: [] };
  const name = slug(path);

  // ── 휴대폰 폭: axe, 제목, 입력칸 안내 글 대비, Tab 이동 ──
  const { page, status } = await open(PHONE.width, PHONE.height, path);
  r.status = status;
  r.finalPath = new URL(page.url()).pathname;
  if (r.finalPath !== path && results.some((x) => x.finalPath === r.finalPath)) {
    r.skipped = `${r.finalPath}로 넘어감 (이미 본 화면)`;
    results.push(r);
    await page.close();
    continue;
  }
  await page.addScriptTag({ path: axePath });
  const axe = await page.evaluate(() =>
    window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
      resultTypes: ["violations"],
    }),
  );
  const marks = []; // 캡처에 번호로 표시할 것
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
      marks.push(n.target[0]);
      r.problems.push({
        n: marks.length,
        rule,
        id: v.id,
        impact: v.impact,
        where: String(n.target[0]),
        text: v.help,
        detail: (n.any[0] || n.all[0] || n.none[0])?.message ?? "",
      });
    }
  }

  // 4번: h1 하나, 단계 건너뛰지 않기 (axe는 h1이 없는 것만 잡고 두 개인 것은 안 잡는다)
  const heads = await page.evaluate(() =>
    [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")]
      .filter((h) => h.getClientRects().length)
      .map((h) => ({ level: +h.tagName[1], text: h.textContent.trim().slice(0, 30) })),
  );
  r.headings = heads;
  const h1s = heads.filter((h) => h.level === 1).length;
  if (h1s !== 1)
    r.problems.push({ n: null, rule: 4, id: "h1-count", impact: "moderate", where: "html", text: `h1이 ${h1s}개 (하나여야 함)`, detail: heads.map((h) => `h${h.level} ${h.text}`).join(" / ") });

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
        const id = i.id ? `#${i.id}` : `input[placeholder="${i.placeholder}"]`;
        return { id, text: i.placeholder, ratio: Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100 };
      });
  });
  for (const p of ph)
    if (p.ratio < 4.5) {
      marks.push(p.id);
      r.problems.push({ n: marks.length, rule: 5, id: "placeholder-contrast", impact: "serious", where: p.id, text: `입력칸 안내 글 "${p.text}" 대비 ${p.ratio}:1 (기준 4.5:1)`, detail: "" });
    }

  // 1번: Tab만으로 누르는 것 모두에 닿고, 닿을 때 테두리가 생기는지
  // 시작할 때(초점 없음) 요소마다 테두리 모양을 적어 두고, Tab으로 닿았을 때와 비교한다
  const tab = await page.evaluate(() => {
    const ring = (el) => [el, el.parentElement, el.parentElement?.parentElement].filter(Boolean)
      .map((e) => { const s = getComputedStyle(e); return `${s.outlineStyle} ${s.outlineWidth} ${s.boxShadow}`; }).join("|");
    window.__vuRing = ring;
    const usable = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden"
      && !e.closest('[inert],[aria-hidden="true"]') && !e.hasAttribute("data-radix-focus-guard");
    const all = [...document.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(usable);
    // 처음부터 초점이 가 있던 요소(대화상자가 열리며 자동 초점)는 비교할 기준이 없어 뺀다
    window.__vuBase = all.map((e, i) => { e.dataset.vu = i; return e === document.activeElement ? null : ring(e); });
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
      return { key: el.dataset.vu, idx: +el.dataset.vu, visible: window.__vuBase[+el.dataset.vu] === null || window.__vuRing(el) !== window.__vuBase[+el.dataset.vu] };
    });
    if (!info || reached.has(info.key)) break;
    reached.add(info.key);
    if (info.idx !== null && !info.visible) noRing.push(tab.labels[info.idx]);
  }
  const unreached = tab.labels.filter((_, i) => !reached.has(String(i)));
  r.tab = { total: tab.total, reached: tab.total - unreached.length, noRing, unreached };
  if (unreached.length)
    r.problems.push({ n: null, rule: 1, id: "tab-unreached", impact: "serious", where: "-", text: `Tab으로 닿지 않는 곳 ${unreached.length}개`, detail: unreached.join(" / ") });
  for (const l of noRing)
    r.problems.push({ n: null, rule: 1, id: "focus-not-visible", impact: "serious", where: l, text: `"${l}"에 초점이 가도 테두리가 안 바뀜`, detail: "" });

  // 문제 위치에 번호를 붙여 캡처: 화면 전체 1장 + 문제마다 확대 1장
  // Tab으로 옮겨 다니며 가로 넘김 줄이 밀렸을 수 있어 다시 불러온 뒤 찍는다
  await page.reload({ waitUntil: "networkidle" });
  const boxes = await page.evaluate((sels) => {
    return sels.map((sel, i) => {
      let el;
      try { el = document.querySelector(sel); } catch { el = null; }
      if (!el || sel === "html") return null;
      const b = el.getBoundingClientRect();
      const tag = document.createElement("div");
      Object.assign(tag.style, { position: "absolute", left: `${b.left + scrollX - 4}px`, top: `${b.top + scrollY - 4}px`, width: `${b.width + 8}px`, height: `${b.height + 8}px`, outline: "3px solid #ff0040", zIndex: 99999, pointerEvents: "none" });
      const no = document.createElement("span");
      no.textContent = i + 1;
      Object.assign(no.style, { position: "absolute", left: "-14px", top: "-14px", background: "#ff0040", color: "#fff", font: "700 12px sans-serif", borderRadius: "10px", padding: "2px 6px" });
      tag.appendChild(no);
      document.body.appendChild(tag);
      return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height };
    });
  }, marks);
  const full = `${name}-390-marked.png`;
  await page.screenshot({ path: join(out, full), fullPage: true });
  r.shots.push(full);
  for (const [i, b] of boxes.entries()) {
    if (!b) continue;
    const pad = 40;
    const clip = { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: Math.min(PHONE.width, b.w + pad * 2), height: b.h + pad * 2 };
    const f = `${name}-problem-${i + 1}.png`;
    await page.screenshot({ path: join(out, f), clip, fullPage: true });
    const p = r.problems.find((x) => x.n === i + 1);
    if (p) p.shot = f;
  }
  await page.close();

  // ── 2번: 폭마다 가로로 넘치거나 잘리는 곳 ──
  for (const w of WIDTHS) {
    const { page: pg } = await open(w, 900, path);
    const over = await pg.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const scroll = document.documentElement.scrollWidth > vw;
      // 가로 스크롤 칸(분야 줄 등) 안에 있는 것은 일부러 넘치는 것이라 뺀다
      const inScroller = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return true; } return false; };
      const cut = [...document.body.querySelectorAll("*")]
        .filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > vw + 1 || b.left < -1) && !inScroller(e); })
        .slice(0, 5)
        .map((e) => (e.textContent || e.tagName).trim().slice(0, 30));
      return { scroll, cut };
    });
    const f = `${name}-${w}.png`;
    await pg.screenshot({ path: join(out, f), fullPage: true });
    r.shots.push(f);
    if (over.scroll || over.cut.length)
      r.problems.push({ n: null, rule: 2, id: "overflow", impact: "serious", where: `${w}px`, text: `${w}px에서 화면 밖으로 넘침`, detail: over.cut.join(" / "), shot: f });
    await pg.close();
  }

  // 기계로 판정할 수 없는 것: 사람이 캡처를 보고 판단
  r.manual.push("3번: 이 화면의 로딩·빈·오류 상태가 각각 있는지 (빈 상태는 데이터 없이, 오류는 서버를 끄거나 없는 주소로)");
  r.manual.push("5번: 고른 탭·끝난 항목 같은 상태가 색 말고 글자·굵기·표시로도 구분되는지");
  results.push(r);
}
await browser.close();

// ── 보고서 ──
const ruleName = { 1: "Tab 이동", 2: "화면 폭", 3: "상태", 4: "제목 단계", 5: "색·대비", null: "기타" };
let md = `# 화면 점검 결과 (${stamp})\n\n기준: docs/design/workflow.md §4. 서버: ${base}\n\n`;
let total = 0;
for (const r of results) {
  md += `## ${r.path} (HTTP ${r.status}${r.finalPath && r.finalPath !== r.path ? ` → ${r.finalPath}` : ""})\n\n`;
  if (r.skipped) { md += `${r.skipped}. 로그인이 필요한 화면이면 직접 로그인해 본다\n\n`; continue; }
  md += `- 제목: ${r.headings.map((h) => `h${h.level} ${h.text}`).join(" → ") || "없음"}\n`;
  md += `- Tab: ${r.tab.reached}/${r.tab.total}곳에 닿음\n`;
  md += `- 캡처: ${r.shots.join(", ")}\n\n`;
  if (r.problems.length) {
    md += "| 번호 | 규칙 | 문제 | 위치 | 확대 캡처 |\n|---|---|---|---|---|\n";
    for (const p of r.problems) md += `| ${p.n ?? "-"} | ${p.rule ?? "-"} ${ruleName[p.rule]} | ${p.text} ${p.detail ? `(${p.detail.replace(/\|/g, "/")})` : ""} | \`${p.where}\` | ${p.shot ?? ""} |\n`;
  } else md += "자동 점검 문제 없음\n";
  md += `\n직접 볼 것:\n${r.manual.map((m) => `- ${m}`).join("\n")}\n\n`;
  total += r.problems.length;
}
md += `---\n자동 점검 문제 ${total}건. axe는 접근성 문제의 일부만 잡는다(Tab 순서의 자연스러움, 화면 낭독, 상태 화면은 사람이 본다).\n`;
writeFileSync(join(out, "report.md"), md);
writeFileSync(join(out, "results.json"), JSON.stringify(results, null, 2));
console.log(md);
console.log(`보고서: ${join(out, "report.md")}`);
process.exit(total ? 1 : 0);
