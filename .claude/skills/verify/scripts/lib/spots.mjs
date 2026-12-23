// 전·후 캡처에서 달라진 곳을 찾아 같은 네모로 자른다. check-ui.mjs(확대 그림)와 pr-screenshots의 crop-pairs.mjs가 함께 쓴다.
// 값은 실제 화면을 보고 정했다: research/pr-screenshots-skill/report.md "우리가 정한 값"
const GAP = 40; // 이만큼 안쪽으로 떨어진 변경은 한 곳으로 본다(px)
const PAD = 32; // 잘라 낸 곳 둘레에 남기는 여백
const MIN_HEIGHT = 480; // 작은 변경도 주변이 보이게 남기는 최소 높이
const TAIL = 200; // 화면 끝까지 이만큼 안쪽으로 남으면 끝까지 싣는다(창 아래쪽이 잘리지 않게)
const MAX_HEIGHT = 900; // 한 장의 최대 높이. 아래로 밀린 화면 전체가 잡히는 것을 막는다
const MAX_SPOTS = 3; // 화면·폭마다 싣는 곳
const MIN_PIXELS = 20; // 이보다 적게 달라지면 글자 가장자리 흔들림으로 본다
const MIN_WIDTH = 640; // PC 화면에서 주변이 보이게 남기는 최소 폭
export const SPOT = { GAP, PAD, TAIL, MIN_HEIGHT, MAX_HEIGHT, MAX_SPOTS, MIN_PIXELS, MIN_WIDTH };

// page.evaluate로 넣는다: 바깥 변수를 쓰지 않는다. b·a는 같은 폭의 전·후 그림(data URL), b가 없으면 새 화면.
// rows는 denseRows가 2배 그림에서 찾은 줄(없어도 된다)
export async function cropSpots({ b, a, rows = [], GAP, PAD, TAIL, MIN_HEIGHT, MAX_HEIGHT, MAX_SPOTS, MIN_PIXELS, MIN_WIDTH }) {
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
  if (!b) {
    const [w, h] = [after.naturalWidth, after.naturalHeight];
    return { spots: [{ after: cut(after, { x: 0, y: 0, w, h: Math.min(h, MAX_HEIGHT) }), capped: h > MAX_HEIGHT }], more: 0 };
  }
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
  const dense = new Map(rows.map((r) => [r.y, r]));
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
    const d = dense.get(y);
    if (d) [count, x0, x1] = [Math.max(count, d.count), Math.min(x0, d.x0), Math.min(w - 1, Math.max(x1, d.x1))];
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
    const { y, h: ch, capped } = span(p);
    const r = { x, y, w: cw, h: ch };
    // rect는 자른 네모, box는 그 안에서 실제로 달라진 곳(자른 네모 기준), capped는 최대 높이를 넘겨 아래가 잘렸는지
    const box = { x: p.x0 - x, y: p.y0 - y, w: p.x1 - p.x0 + 1, h: Math.min(p.y1 - p.y0 + 1, ch - (p.y0 - y)) };
    return { before: cut(before, r), after: cut(after, r), rect: r, box, capped };
  });
  return { spots: shown, more: real.length - shown.length };
}

// page.evaluate로 넣는다. 2배로 찍은 전·후 조각(PNG base64, 없는 자리는 null)에서 달라진 줄을 1배 좌표로 돌려준다.
// srcset의 큰 파일만 바뀌면 1배 그림에서는 같아 보인다. top은 조각이 시작하는 높이, w·h는 조각 크기(1배)
export async function denseRows({ was, now, top, w, h }) {
  const [b, a] = await Promise.all(
    [was, now].map(async (src) => {
      const x = new OffscreenCanvas(w * 2, h * 2).getContext("2d");
      x.fillStyle = "#fff";
      x.fillRect(0, 0, w * 2, h * 2);
      if (src) {
        const img = new Image();
        img.src = `data:image/png;base64,${src}`;
        await img.decode();
        x.drawImage(img, 0, 0);
      }
      return x.getImageData(0, 0, w * 2, h * 2).data;
    }),
  );
  const rows = [];
  for (let y = 0; y < h; y++) {
    const row = { y: top + y, count: 0, x0: w, x1: 0 };
    for (let i = y * 2 * w * 2; i < (y + 1) * 2 * w * 2; i++) {
      const p = i * 4;
      if (Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]) <= 12) continue;
      const x = (i % (w * 2)) >> 1;
      row.count += 1 / 4; // 2배 그림의 점 네 개가 1배의 한 점
      if (x < row.x0) row.x0 = x;
      if (x > row.x1) row.x1 = x;
    }
    if (row.count) rows.push(row);
  }
  return rows;
}

// 확대 그림 옆에 적는 말. more·cut·flaky는 [390px, 1440px] 곳 수. 확인하지 못한 곳이 남았으면 "달라진 곳 없음"이라고 하지 않는다
export function zoomNote(shown, more, cut, flaky) {
  const count = ([phone, pc]) => `390px ${phone}곳, 1440px ${pc}곳`;
  const notes = [];
  if (more.some(Boolean)) notes.push(`${shown ? "" : "확대한 그림은 없지만 "}확대해 보지 못한 곳이 남음(${count(more)}): 화면 전체 비교를 열어 본다`);
  else if (!shown) notes.push("달라진 곳 없음");
  if (cut.some(Boolean)) notes.push(`아래쪽이 잘린 확대 그림이 있음(${count(cut)}): 화면 전체 비교에서 이어서 본다`);
  if (flaky.some(Boolean)) notes.push(`다시 찍으니 같아서 뺀 곳(${count(flaky)}): 늦게 뜬 사진 등`);
  return notes.join(". ");
}
