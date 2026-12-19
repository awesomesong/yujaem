// 한 화면을 재는 검사 모음. check-ui.mjs가 고친 뒤·고치기 전 서버에 같은 순서로 부른다.
// 기준: WCAG 2.2 AA(https://www.w3.org/TR/WCAG22/), agent-skills accessibility-engineering·frontend-ui-engineering·
// browser-testing-with-devtools, docs/design/workflow.md 4절. 근거 정리: research/ui-a11y-checks/report.md
//
// 문제 하나: { level, rule, wcag, id, sel, where, text, detail }
//   level  error = 고칠 것 · warn = 사람이 보고 판단(예외일 수 있음) · info = 참고(일부러 한 줄임·가로 넘김 줄)
//   rule   workflow.md 4절 규칙 번호(1 Tab·2 폭·3 상태·4 제목·5 색) 또는 null
//   sel    캡처에 표시할 CSS 선택자(없으면 표시 안 함) · where 같은 문제인지 비교할 때 쓰는 위치

import { join } from "node:path";

export const PHONE = { width: 390, height: 844 };
// 320 = 1280px 화면을 400% 확대(1.4.10 리플로우), 640 = 1280px을 200% 확대(1.4.4 글자 크기)
export const WIDTHS = [320, 360, 390, 414, 640, 768, 1024, 1280, 1440, 1920];
export const MISSING = "/items/__verify_missing__";
const HEADS = "h1, h2, h3, h4";
const LONG = "서울 마포구 망원동 작은 문화공간에서 열리는 아주 긴 이름의 무료 전시회와 공연 안내";

export async function open(browser, srv, width, height, path, opt = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: opt.scale ?? 1, reducedMotion: opt.reducedMotion ?? "no-preference" });
  const errors = [];
  // 없는 주소가 404를 돌려줄 때 브라우저가 그 페이지 자체를 오류로 적는 것은 뺀다
  page.on("console", (m) => m.type() === "error" && m.location()?.url !== srv + path && errors.push(m.text().slice(0, 200)));
  page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
  const res = await page.goto(srv + path, { waitUntil: "networkidle" });
  // 글꼴이 다 불러와진 뒤에 잰다(글꼴이 바뀌면 줄바꿈·잘림이 달라진다: agent-skills browser-testing-with-devtools)
  await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 100)))));
  return { page, status: res?.status(), errors };
}

// ── 화면 안에서 도는 함수들 (page.evaluate로 넣는다: 바깥 변수를 쓰지 않는다) ──

// 글자 잘림·예상 밖 줄바꿈·상자 안 스크롤·화면 밖 넘침
function layoutScan() {
  const vis = (e) => {
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && !e.closest('[aria-hidden="true"]');
  };
  const label = (e) => (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().replace(/\s+/g, " ").slice(0, 30);
  const scrolls = (s) => s === "auto" || s === "scroll";
  const clips = (s) => s === "hidden" || s === "clip";
  const intended = (e) => {
    for (let p = e, i = 0; p && i < 3; p = p.parentElement, i++) {
      const s = getComputedStyle(p);
      if (s.textOverflow === "ellipsis" || (s.webkitLineClamp && s.webkitLineClamp !== "none")) return true;
    }
    return false;
  };
  const vw = document.documentElement.clientWidth;
  const out = { pageScroll: document.documentElement.scrollWidth > vw, outside: [], clipped: [], shortened: [], wrapped: [], vscroll: [], hscroll: [] };
  const texty = [...document.body.querySelectorAll("*")].filter(
    (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && vis(e),
  );
  for (const e of texty) {
    const r = e.getBoundingClientRect();
    let scroller = false;
    let clippedBy = null;
    for (let p = e.parentElement, i = 0; p && p !== document.body && i < 8; p = p.parentElement, i++) {
      const s = getComputedStyle(p);
      if (scrolls(s.overflowX) || scrolls(s.overflowY)) {
        scroller = true; // 스크롤 상자 안 내용은 넘겨서 보는 것이라 잘림이 아니다
        break;
      }
      if (clips(s.overflowX) || clips(s.overflowY)) {
        const a = p.getBoundingClientRect();
        if (r.right > a.right + 1 || r.bottom > a.bottom + 1 || r.left < a.left - 1 || r.top < a.top - 1) {
          clippedBy = p;
          break;
        }
      }
    }
    const s = getComputedStyle(e);
    const own = (clips(s.overflowX) || clips(s.overflowY)) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1);
    if (own || clippedBy) (intended(e) ? out.shortened : out.clipped).push(label(e));
    if (!scroller && (r.right > vw + 1 || r.left < -1)) out.outside.push(label(e));
  }
  // 한 줄이어야 할 짧은 글(버튼·링크·탭·딱지)이 두 줄 이상
  for (const e of document.querySelectorAll('button, a, [role=tab], [role=button], label, [class*="tag"], [class*="chip"]')) {
    const t = e.textContent.trim();
    // 카드 전체가 링크인 것처럼 제목·그림을 품은 것은 여러 줄이 정상이라 뺀다
    if (!t || t.length > 20 || !vis(e) || e.querySelector("h1, h2, h3, h4, p, img, picture")) continue;
    // 글자 조각만 센다(아이콘·그림이 위에 있는 분야 탭 같은 것을 줄로 세지 않게)
    const tops = new Set();
    const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const q of range.getClientRects()) if (q.width > 0 && q.height > 0) tops.add(Math.round(q.top / 4));
    }
    if (tops.size > 1) out.wrapped.push(`${label(e)} (${tops.size}줄)`);
  }
  // 상자 안 스크롤: 세로는 사람이 판단, 가로 넘김 줄은 참고
  for (const e of document.body.querySelectorAll("*")) {
    const s = getComputedStyle(e);
    if (!vis(e)) continue;
    if (scrolls(s.overflowY) && e.scrollHeight > e.clientHeight + 1 && !e.closest("[role=dialog]")) out.vscroll.push(label(e));
    if (scrolls(s.overflowX) && e.scrollWidth > e.clientWidth + 1) out.hscroll.push(label(e));
  }
  const uniq = (a) => [...new Set(a)].slice(0, 8);
  for (const k of Object.keys(out)) if (Array.isArray(out[k])) out[k] = uniq(out[k]);
  return out;
}

// 대비 계산 도우미를 페이지에 둔다
function installContrast() {
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => {
    const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  window.__vuBg = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = rgb(getComputedStyle(e).backgroundColor);
      if (c.length === 3 || c[3] > 0) return c.slice(0, 3);
    }
    return [255, 255, 255];
  };
  window.__vuRatio = (fg, bg) => {
    const [a, b] = [lum(rgb(fg).slice(0, 3)), lum(bg)].sort((x, y) => y - x);
    return Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100;
  };
}

// 누르는 영역 24px(2.5.8): 작아도 둘레 24px 원이 다른 것과 겹치지 않으면 예외, 문장 안 링크는 예외일 수 있음
function targetScan() {
  const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && !e.closest('[aria-hidden="true"],[inert]');
  const all = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=checkbox]')].filter(vis);
  const rects = all.map((e) => e.getBoundingClientRect());
  const out = [];
  all.forEach((e, i) => {
    const r = rects[i];
    if (r.width >= 24 && r.height >= 24) return;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const near = rects.some((q, j) => {
      if (j === i || all[j].contains(e) || e.contains(all[j])) return false;
      const dx = Math.max(q.left - cx, 0, cx - q.right);
      const dy = Math.max(q.top - cy, 0, cy - q.bottom);
      return Math.hypot(dx, dy) < 12;
    });
    const inline = getComputedStyle(e).display === "inline" && e.parentElement && e.parentElement.textContent.trim().length > e.textContent.trim().length + 2;
    const name = (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 20);
    if (inline) out.push({ level: "warn", name, size: `${Math.round(r.width)}×${Math.round(r.height)}`, why: "문장 안 링크(예외일 수 있음)" });
    else if (near) out.push({ level: "error", name, size: `${Math.round(r.width)}×${Math.round(r.height)}`, why: "둘레 24px 안에 다른 누를 것이 있음" });
  });
  return out;
}

// 그림만 있는 버튼·링크의 아이콘 대비 3:1(1.4.11)
function iconScan() {
  const out = [];
  for (const c of document.querySelectorAll("a, button, [role=button]")) {
    if (c.textContent.trim() || !c.getClientRects().length) continue;
    const svg = c.querySelector("svg");
    if (!svg) continue;
    const part = svg.querySelector("path, circle, rect, line, polyline, polygon") || svg;
    const s = getComputedStyle(part);
    const color = s.stroke && s.stroke !== "none" && parseFloat(s.strokeWidth) > 0 ? s.stroke : s.fill && s.fill !== "none" ? s.fill : getComputedStyle(svg).color;
    if (!/^rgb/.test(color)) continue;
    const ratio = window.__vuRatio(color, window.__vuBg(c));
    if (ratio < 3) out.push({ name: (c.getAttribute("aria-label") || "아이콘 버튼").slice(0, 20), ratio, sel: c.getAttribute("aria-label") ? `[aria-label="${c.getAttribute("aria-label")}"]` : null });
  }
  return out;
}

// ── 한 화면 재기 ──
export async function measure(browser, srv, path, opt) {
  const { axePath, homeTitle, shoot } = opt;
  const r = { problems: [], info: [], shots: {} };
  const add = (p) => r.problems.push({ level: "error", rule: null, wcag: null, sel: null, detail: "", ...p });
  const note = (text) => r.info.push(text);

  const { page, status, errors } = await open(browser, srv, PHONE.width, PHONE.height, path);
  r.status = status;
  r.finalPath = new URL(page.url()).pathname;
  r.title = await page.title();

  // 없는 주소는 404여야 한다(검색엔진·브라우저가 없는 쪽으로 안다)
  if (path === MISSING && status === 200) add({ id: "not-found-status", where: "HTTP", text: "없는 주소가 404가 아니라 200으로 응답" });

  // axe: WCAG 2.2 A·AA + best-practice
  await page.addScriptTag({ path: axePath });
  const axe = await page.evaluate(() =>
    window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
      resultTypes: ["violations"],
    }),
  );
  for (const v of axe.violations) {
    const rule = v.id.startsWith("heading") || v.id === "page-has-heading-one" ? 4 : v.id.includes("contrast") || v.id === "link-in-text-block" ? 5 : /focus|tabindex|scrollable-region/.test(v.id) ? 1 : null;
    const sc = v.tags.map((t) => t.match(/^wcag(\d)(\d)(\d+)$/)).find(Boolean);
    for (const n of v.nodes) {
      const sel = String(n.target[0]);
      add({
        level: v.tags.includes("best-practice") && !sc ? "warn" : "error",
        rule, wcag: sc ? `${sc[1]}.${sc[2]}.${sc[3]}` : null, id: v.id,
        sel: sel !== "html" ? sel : rule === 4 ? HEADS : null, where: sel,
        text: v.help, detail: (n.any[0] || n.all[0] || n.none[0])?.message ?? "",
      });
    }
  }

  // 4번: h1 하나 (axe는 h1이 없는 것만 잡고 두 개인 것은 안 잡는다)
  r.headings = await page.evaluate(() =>
    [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].filter((h) => h.getClientRects().length).map((h) => ({ level: +h.tagName[1], text: h.textContent.trim().slice(0, 30) })),
  );
  const h1s = r.headings.filter((h) => h.level === 1).length;
  // 견본 모음(/dev/components)은 피드·저장함·내 계정 화면의 제목을 한데 모아 h1이 여럿인 것이 정상이라 판단할 것으로 둔다
  if (h1s !== 1) add({ level: path === "/dev/components" && h1s > 1 ? "warn" : "error", rule: 4, wcag: "1.3.1", id: "h1-count", sel: HEADS, where: "html", text: `h1이 ${h1s}개 (하나여야 함)`, detail: r.headings.map((h) => `h${h.level} ${h.text}`).join(" / ") });

  // 2.4.2 화면 제목: 첫 화면 말고는 화면마다 다른 탭 제목
  if (path !== "/" && r.finalPath !== "/" && homeTitle && r.title === homeTitle)
    add({ wcag: "2.4.2", id: "page-title", where: "title", text: `브라우저 탭 제목이 첫 화면과 같음("${r.title}")` });

  // 5번·1.4.3: 입력칸 안내 글 대비(axe는 placeholder를 안 본다), 1.4.11: 그림만 있는 버튼 대비
  await page.evaluate(installContrast);
  const ph = await page.evaluate(() =>
    [...document.querySelectorAll("input[placeholder],textarea[placeholder]")]
      .filter((i) => i.getClientRects().length)
      .map((i) => ({ sel: i.id ? `#${i.id}` : `input[placeholder="${i.placeholder}"]`, text: i.placeholder, ratio: window.__vuRatio(getComputedStyle(i, "::placeholder").color, window.__vuBg(i)) })),
  );
  for (const p of ph) if (p.ratio < 4.5) add({ rule: 5, wcag: "1.4.3", id: "placeholder-contrast", sel: p.sel, where: p.sel, text: `입력칸 안내 글 "${p.text}" 대비 ${p.ratio}:1 (기준 4.5:1)` });
  for (const ic of await page.evaluate(iconScan))
    add({ rule: 5, wcag: "1.4.11", id: "icon-contrast", sel: ic.sel, where: ic.name, text: `"${ic.name}" 아이콘 대비 ${ic.ratio}:1 (기준 3:1)` });

  // 2.5.8 누르는 영역
  for (const t of await page.evaluate(targetScan))
    add({ level: t.level, wcag: "2.5.8", id: "target-size", where: t.name, text: `"${t.name}" 누르는 영역 ${t.size}px (24px보다 작음)`, detail: t.why });

  // 2.4.1 건너뛰기: 첫 Tab이 본문으로 가는 링크인지. 없으면 main 영역이 있는지만 보고 사람이 판단
  const bypass = await page.evaluate(() => ({ main: !!document.querySelector("main,[role=main]") }));

  // 1번: Tab 이동. 닿는지(2.1.1), 테두리가 보이는지(2.4.7), 고정 영역에 가려지지 않는지(2.4.11), 순서가 화면과 맞는지(2.4.3)
  const tab = await page.evaluate(() => {
    const ring = (el) =>
      [el, el.parentElement, el.parentElement?.parentElement].filter(Boolean).map((e) => { const s = getComputedStyle(e); return `${s.outlineStyle} ${s.outlineWidth} ${s.boxShadow}`; }).join("|");
    window.__vuRing = ring;
    // tabindex=-1(화살표로 옮겨 다니는 목록의 나머지 칸 등)은 원래 Tab 대상이 아니다
    const usable = (e) => e.getClientRects().length && e.tabIndex >= 0 && getComputedStyle(e).visibility !== "hidden" && !e.closest('[inert],[aria-hidden="true"]') && !e.hasAttribute("data-radix-focus-guard");
    const all = [...document.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(usable);
    // 처음부터 초점이 가 있던 요소(대화상자가 열리며 자동 초점)는 비교할 기준이 없어 뺀다
    window.__vuBase = all.map((e, i) => { e.dataset.vu = i; return e === document.activeElement ? null : ring(e); });
    return { total: all.length, modal: !!document.querySelector('[role=dialog][aria-modal="true"],[role=alertdialog]'), labels: all.map((e) => (e.getAttribute("aria-label") || e.textContent || e.getAttribute("placeholder") || e.tagName).trim().slice(0, 30)) };
  });
  const reached = new Set();
  const noRing = [];
  const hidden = [];
  const order = [];
  let first = null;
  for (let i = 0; i < Math.max(80, tab.total + 10); i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      // 초점 간 요소의 다섯 점이 모두 고정·붙박이 영역에 덮이면 가려진 것
      const covered = [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]].every(([fx, fy]) => {
        const t = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
        if (!t || el.contains(t) || t.contains(el)) return false;
        for (let p = t; p; p = p.parentElement) { const pos = getComputedStyle(p).position; if (pos === "fixed" || pos === "sticky") return !p.contains(el); }
        return false;
      });
      const href = el.getAttribute("href");
      const base = { top: r.top + scrollY, left: r.left + scrollX, covered, skip: !!href && href.startsWith("#") && href.length > 1 };
      if (el.dataset.vu === undefined) return { ...base, key: el.outerHTML.slice(0, 120), idx: null };
      const b = window.__vuBase[+el.dataset.vu];
      return { ...base, key: el.dataset.vu, idx: +el.dataset.vu, visible: b === null || window.__vuRing(el) !== b };
    });
    if (!info || reached.has(info.key)) break;
    if (first === null) first = info;
    reached.add(info.key);
    const name = info.idx !== null ? tab.labels[info.idx] : "(새로 생긴 요소)";
    if (info.idx !== null && !info.visible) noRing.push(name);
    if (info.covered) hidden.push(name);
    order.push({ name, top: info.top });
  }
  const unreached = tab.labels.filter((_, i) => !reached.has(String(i)));
  r.tab = { total: tab.total, reached: tab.total - unreached.length };
  if (unreached.length) add({ rule: 1, wcag: "2.1.1", id: "tab-unreached", where: "Tab", text: `Tab으로 닿지 않는 곳 ${unreached.length}개`, detail: unreached.join(" / ") });
  for (const l of noRing) add({ rule: 1, wcag: "2.4.7", id: "focus-not-visible", where: l, text: `"${l}"에 초점이 가도 테두리가 안 바뀜` });
  for (const l of hidden) add({ rule: 1, wcag: "2.4.11", id: "focus-obscured", where: l, text: `"${l}"에 초점이 가면 고정 영역에 가려짐` });
  const jumps = order.slice(1).filter((o, i) => o.top < order[i].top - 60).map((o, i) => `${order[i].name} → ${o.name}`);
  if (jumps.length) add({ level: "warn", rule: 1, wcag: "2.4.3", id: "focus-order", where: "Tab 순서", text: `Tab 순서가 위로 거슬러 올라감 ${jumps.length}번`, detail: jumps.slice(0, 5).join(" / ") });
  if (!tab.modal && !first?.skip)
    add({ level: bypass.main ? "warn" : "error", wcag: "2.4.1", id: "bypass", where: "skip", text: bypass.main ? "본문 건너뛰기 링크 없음 (main 영역이 있어 예외일 수 있음)" : "본문 건너뛰기 링크도 main 영역도 없음" });
  if (errors.length) add({ id: "console-error", where: "console", text: `콘솔 오류 ${errors.length}건`, detail: errors.slice(0, 3).join(" / ") });
  await page.close();

  // 대화상자·메뉴: Enter로 열리고(2.1.1), 초점이 안으로 가고, 창 안에 머물고(2.4.3), Esc로 닫히고(2.1.2·1.4.13), 초점이 돌아오는지
  const { page: p0 } = await open(browser, srv, PHONE.width, PHONE.height, path);
  const triggers = await p0.evaluate(() =>
    [...document.querySelectorAll('[aria-haspopup="dialog"],[aria-haspopup="menu"],[aria-haspopup="true"],button[aria-expanded="false"]')]
      .filter((e) => e.getClientRects().length && !e.closest('[aria-hidden="true"],[inert]'))
      .slice(0, 3)
      .map((e, i) => { e.dataset.vuTrigger = i; return (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 20); }),
  );
  await p0.close();
  r.dialogs = [];
  for (const [i, name] of triggers.entries()) {
    const { page: pg } = await open(browser, srv, PHONE.width, PHONE.height, path);
    const sel = `[data-vu-trigger="${i}"]`;
    await pg.evaluate((n) => {
      const e = [...document.querySelectorAll('[aria-haspopup="dialog"],[aria-haspopup="menu"],[aria-haspopup="true"],button[aria-expanded="false"]')].filter((x) => x.getClientRects().length && !x.closest('[aria-hidden="true"],[inert]'))[n];
      e.dataset.vuTrigger = n;
      e.focus();
    }, i);
    await pg.keyboard.press("Enter");
    await pg.waitForTimeout(400);
    const pop = '[role=dialog],[role=menu],[role=alertdialog],[data-radix-popper-content-wrapper] > *';
    const st = await pg.evaluate((p) => {
      const d = [...document.querySelectorAll(p)].find((e) => e.getClientRects().length);
      return { open: !!d, inside: !!d && d.contains(document.activeElement), // Radix 대화상자는 aria-modal 대신 바깥을 aria-hidden으로 가린다(data-aria-hidden)
        modal: !!d && (d.getAttribute("aria-modal") === "true" || d.getAttribute("role") === "alertdialog" || !!document.querySelector('[data-aria-hidden="true"]')) };
    }, pop);
    const res = { name, ...st };
    if (!st.open) add({ wcag: "2.1.1", id: "popup-enter", where: name, sel, text: `"${name}"을 Enter로 눌러도 창·메뉴가 안 열림` });
    else {
      if (shoot) {
        res.shot = `${shoot.name}-popup-${i + 1}.png`;
        await pg.screenshot({ path: join(shoot.dir, res.shot) });
      }
      if (!st.inside) add({ wcag: "2.4.3", id: "popup-focus-in", where: name, text: `"${name}" 창이 열려도 초점이 창 안으로 안 감` });
      if (st.modal) {
        let escaped = false;
        for (let k = 0; k < 25 && !escaped; k++) {
          await pg.keyboard.press("Tab");
          escaped = await pg.evaluate((p) => { const d = [...document.querySelectorAll(p)].find((e) => e.getClientRects().length); return !d || !d.contains(document.activeElement); }, pop);
        }
        if (escaped) add({ wcag: "2.4.3", id: "popup-trap", where: name, text: `"${name}" 창이 열린 채로 Tab을 누르면 초점이 창 밖으로 나감` });
      }
      await pg.keyboard.press("Escape");
      await pg.waitForTimeout(400);
      const after = await pg.evaluate(([p, s]) => ({ closed: ![...document.querySelectorAll(p)].some((e) => e.getClientRects().length), back: document.activeElement === document.querySelector(s) }), [pop, sel]);
      if (!after.closed) add({ wcag: "2.1.2", id: "popup-esc", where: name, text: `"${name}" 창·메뉴가 Esc로 안 닫힘` });
      else if (!after.back) add({ wcag: "2.4.3", id: "popup-focus-back", where: name, text: `"${name}" 창을 닫은 뒤 초점이 누른 버튼으로 안 돌아옴` });
    }
    r.dialogs.push(res);
    await pg.close();
  }

  // 동작 줄이기 설정을 켜도 계속 도는 움직임
  const { page: pm } = await open(browser, srv, PHONE.width, PHONE.height, path, { reducedMotion: "reduce" });
  const moving = await pm.evaluate(() =>
    document.getAnimations().filter((a) => a.playState === "running" && (a.effect?.getTiming().iterations === Infinity || Number(a.effect?.getTiming().duration) > 500)).length,
  );
  if (moving) add({ wcag: "2.3.3", level: "warn", id: "reduced-motion", where: "motion", text: `동작 줄이기를 켜도 움직임 ${moving}개가 계속 돎` });
  // 1.3.4 화면 방향을 묶어 두는 CSS
  const orient = await pm.evaluate(() => {
    let n = 0;
    for (const sh of document.styleSheets) { try { for (const ru of sh.cssRules) if (ru.media && /orientation/.test(ru.media.mediaText)) n++; } catch {} }
    return n;
  });
  if (orient) add({ level: "warn", wcag: "1.3.4", id: "orientation", where: "css", text: `화면 방향(orientation) 조건 CSS ${orient}개: 가로·세로 한쪽에서 막히지 않는지 확인` });
  await pm.close();

  // 2번: 폭마다 넘침·잘림·줄바꿈·상자 안 스크롤. 같은 문제는 폭을 모아 한 줄로
  const by = new Map();
  const collect = (id, name, w, p) => {
    const k = `${id}|${name}`;
    if (!by.has(k)) by.set(k, { ...p, id, where: name, widths: [] });
    by.get(k).widths.push(w);
  };
  for (const w of WIDTHS) {
    const { page: pg } = await open(browser, srv, w, 900, path);
    const s = await pg.evaluate(layoutScan);
    if (s.pageScroll) collect("page-scroll", "화면 전체", w, { rule: 2, wcag: "1.4.10", text: "화면 전체에 가로 스크롤이 생김" });
    for (const n of s.outside) collect("outside", n, w, { rule: 2, wcag: "1.4.10", text: `"${n}"이 화면 밖으로 나감` });
    for (const n of s.clipped) collect("clipped", n, w, { rule: 2, wcag: "1.4.10", text: `"${n}" 글자가 잘려 다 안 보임` });
    for (const n of s.wrapped) collect("wrapped", n, w, { rule: 2, level: "warn", text: `"${n}" 한 줄이어야 할 글자가 줄바꿈됨` });
    for (const n of s.vscroll) collect("inner-scroll", n, w, { rule: 2, level: "warn", text: `"${n}" 상자 안에 세로 스크롤이 생김` });
    for (const n of s.shortened) note(`일부러 줄인 글자('…'·줄 수 제한): "${n}" (${w}px)`);
    for (const n of s.hscroll) note(`옆으로 넘기는 줄: "${n}" (${w}px)`);
    await pg.close();
  }
  // 1.4.12 글자 간격을 늘려도 잘리지 않는지 (휴대폰·PC)
  for (const w of [390, 1280]) {
    const { page: pg } = await open(browser, srv, w, 900, path);
    await pg.addStyleTag({ content: "*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}" });
    await pg.waitForTimeout(100);
    const s = await pg.evaluate(layoutScan);
    for (const n of [...s.clipped, ...s.outside]) collect("text-spacing", n, w, { rule: 2, wcag: "1.4.12", text: `글자 간격을 늘리면 "${n}"이 잘림` });
    await pg.close();
  }
  // 긴 글 넣어 보기: 실제 길이의 글이라야 줄바꿈·넘침이 드러난다(agent-skills frontend-ui-engineering). 가장 좁은 폭에서
  {
    const { page: pg } = await open(browser, srv, 320, 900, path);
    await pg.evaluate((long) => {
      for (const e of document.querySelectorAll("main h1, main h2, main h3, main p, main li, main dd, main span, article *")) {
        if (e.children.length || !e.textContent.trim() || e.closest('button, a[role=button], nav, [role=tab], label, [class*="tag"], [class*="chip"]') || e.textContent.trim().length < 6) continue;
        e.textContent = `${e.textContent.trim()} ${long}`;
      }
    }, LONG);
    await pg.waitForTimeout(100);
    const s = await pg.evaluate(layoutScan);
    if (s.pageScroll) collect("long-text", "화면 전체", 320, { rule: 2, level: "warn", text: "긴 글을 넣으면 화면 전체에 가로 스크롤이 생김" });
    for (const n of [...s.clipped, ...s.outside]) collect("long-text", n, 320, { rule: 2, level: "warn", text: `긴 글을 넣으면 "${n}"이 잘리거나 넘침` });
    if (shoot) {
      r.shots.long = `${shoot.name}-long-320.png`;
      await pg.screenshot({ path: join(shoot.dir, r.shots.long), fullPage: true });
    }
    await pg.close();
  }
  for (const p of by.values()) {
    const { widths, ...rest } = p;
    add({ ...rest, detail: `${widths.join("·")}px${rest.detail ? ` / ${rest.detail}` : ""}` });
  }

  // 3번: 느린 네트워크에서 처음 보이는 화면(로딩 상태) 캡처. 판정은 사람이
  if (shoot) {
    const pg = await browser.newPage({ viewport: PHONE });
    const cdp = await pg.context().newCDPSession(pg);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 1500, downloadThroughput: 60 * 1024, uploadThroughput: 30 * 1024 });
    try {
      await pg.goto(srv + path, { waitUntil: "commit", timeout: 30000 });
      await pg.waitForTimeout(1200);
      r.shots.loading = `${shoot.name}-loading.png`;
      await pg.screenshot({ path: join(shoot.dir, r.shots.loading) });
    } catch {}
    await pg.close();
  }
  return r;
}
