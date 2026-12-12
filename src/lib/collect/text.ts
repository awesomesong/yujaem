// 출처 글을 저장할 모양으로 다듬는 작은 함수들

// 출처 제목·본문에 실제로 나오는 이름 있는 문자(2026-12-07 '&middot;' 등). 모르는 이름은 그대로 둔다
const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  middot: "·",
  bull: "•",
  hellip: "…",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  laquo: "«",
  raquo: "»",
  times: "×",
  tilde: "~",
  sim: "∼",
  copy: "©",
  reg: "®",
};

const decodeOnce = (s: string) =>
  s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1));
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });

// 서울 공공서비스예약은 따옴표를 세 겹(&amp;amp;#39;)으로 감싸 보낸다(2026-12-13)
const MAX_LAYERS = 5;

/** HTML 문자(&lt; &#39; &#x27;)를 더 바뀌지 않을 때까지 푼다. 제목의 '<피아노맨즈>' 같은 꺾쇠는 그대로 */
export function decodeEntities(s: string | null | undefined) {
  let out = s ?? "";
  for (let i = 0; i < MAX_LAYERS; i++) {
    const next = decodeOnce(out);
    if (next === out) break;
    out = next;
  }
  return out.replace(/\s+/g, " ").trim();
}

/** 본문 글: 영문 HTML 태그(<br> <a …> <p>)를 빼고 HTML 문자를 푼다 */
export const plainText = (s: string | null | undefined) =>
  decodeEntities((s ?? "").replace(/<\/?[a-z][a-z0-9]*(\s[^>]*)?\/?>/gi, " "));

/** '20261231'·'2026-12-31'·'2026-12-31 00:00:00.0' → '2026-12-31'. 날짜가 아니면 null */
export function isoDay(s: string | null | undefined) {
  const t = (s ?? "").trim();
  const m = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(t);
  if (!m) return null;
  const day = `${m[1]}-${m[2]}-${m[3]}`;
  return Number.isNaN(Date.parse(`${day}T00:00:00Z`)) ? null : day;
}

/** 글 속 첫 링크. href가 있으면 그것, 없으면 http(s)·www로 시작하는 낱말. scheme이 없으면 http:// */
export function firstUrl(...texts: (string | null | undefined)[]) {
  for (const raw of texts) {
    // 출처가 HTML 문자로 감싸 보낸 주소(&amp;)를 푼다. href는 이 다음에 찾는다
    const t = raw ? decodeEntities(raw) : "";
    if (!t) continue;
    const href = /href\s*=\s*["']([^"']+)["']/i.exec(t)?.[1];
    const word = href ?? /(https?:\/\/|www\.)[^\s"'<>]+/i.exec(t)?.[0] ?? bareDomain(t);
    if (!word) continue;
    const url = /^https?:\/\//i.test(word) ? word : `http://${word}`;
    try {
      return new URL(url).toString();
    } catch {}
  }
  return null;
}

// 'bongsanarts.or.kr/x'처럼 scheme도 www도 없는 주소 한 낱말
function bareDomain(t: string) {
  const s = t.trim();
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(s) ? s : null;
}

export const numOrNull = (s: string | null | undefined) => {
  const t = (s ?? "").trim();
  return t && Number.isFinite(Number(t)) ? Number(t) : null;
};
