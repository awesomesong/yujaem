// 출처 글을 저장할 모양으로 다듬는 작은 함수들
import { decodeHTMLStrict } from "entities";

// HTML 표준 문자표 전체(https://html.spec.whatwg.org/multipage/named-characters.html)로 한 겹 푼다.
// 세미콜론까지 있는 것만 푼다(Strict): 'A&copy' 같은 글은 그대로. 표준에 없는 이름은 남아 깨진 글자 알림이 잡는다
const decodeOnce = decodeHTMLStrict;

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
