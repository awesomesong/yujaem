// 출처 API 부르기. 키가 들어간 주소는 오류 글에 넣지 않는다

import { fetchSource } from "./raw-data";

export type Fetcher = (url: string) => Promise<unknown>;

/** 200인데 본문이 빈 응답. 다른 오류와 나눠 세려고 따로 둔다 */
export class EmptyBodyError extends Error {}

/** 429(호출이 너무 잦음)면 1초·2초·4초 쉬고 다시 부른다 */
async function fetchRetry(url: string) {
  for (let wait = 1000; ; wait *= 2) {
    const res = await fetchSource(url, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
    if (res.status !== 429 || wait > 4000) return res;
    await new Promise((r) => setTimeout(r, wait));
  }
}

/** JSON 응답. 공공데이터포털은 오류를 XML로 줄 때가 있어 글 그대로 앞부분을 오류에 담는다 */
export function jsonFetcher(name: string, { includeInvalidBody = true } = {}): Fetcher {
  return async (url) => {
    const res = await fetchRetry(url);
    const body = await res.text();
    if (!res.ok) throw new Error(`${name} 응답 ${res.status}`);
    if (body.trim() === "") throw new EmptyBodyError(`${name} 응답이 JSON이 아님: 본문이 없음`);
    try {
      return JSON.parse(body);
    } catch {
      throw new Error(`${name} 응답이 JSON이 아님${includeInvalidBody ? `: ${body.slice(0, 120)}` : ""}`);
    }
  };
}

/** XML 응답 → { header: {칸: 값}, items: [{칸: 값}] }. 한눈에보는문화정보처럼 한 겹짜리 item만 다룬다. 정보나루 도서관 목록은 줄 이름이 lib */
export function xmlFetcher(name: string, tag: XmlTag = ITEM): Fetcher {
  return async (url) => {
    const res = await fetchRetry(url);
    const body = await res.text();
    if (!res.ok) throw new Error(`${name} 응답 ${res.status}`);
    if (tag.requireBody && !body.trim()) throw new EmptyBodyError(`${name} 응답에 본문이 없음`);
    const parsed = parseFlatXml(body, tag);
    if (tag.requireBody && !parsed.items.length && !Object.keys(parsed.header).length)
      throw new Error(`${name} XML 응답을 읽을 수 없음`);
    return parsed;
  };
}

type XmlTag = { item: string; list: string; requireBody?: boolean };
const ITEM: XmlTag = { item: "item", list: "items" };

export function parseFlatXml(xml: string, { item, list }: XmlTag = ITEM) {
  const fields = (block: string) => {
    const out: Record<string, string> = {};
    for (const m of block.matchAll(/<([A-Za-z0-9_]+)>([^<]*|<!\[CDATA\[[\s\S]*?\]\]>)<\/\1>/g))
      out[m[1]] = unwrapCdata(m[2]).trim();
    return out;
  };
  const items = [...xml.matchAll(new RegExp(`<${item}>([\\s\\S]*?)</${item}>`, "g"))].map((m) => fields(m[1]));
  const header = fields(xml.replace(new RegExp(`<${list}>[\\s\\S]*</${list}>`), ""));
  return { header, items };
}

// 잎 칸만 읽는다(XML 글에는 CDATA 밖에 '<'가 올 수 없다). 글의 문자 참조는 한 번 푼다. 출처가 HTML 문자를 더 감싸 보내면(&amp;lt;, &amp;amp;#39;) 남은 겹은 고르기에서 decodeEntities가 다 푼다
const XML_ENTITIES: Record<string, string> = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };
function unwrapCdata(s: string) {
  const cdata = /^<!\[CDATA\[([\s\S]*)\]\]>$/.exec(s);
  if (cdata) return cdata[1];
  return s.replace(/&(lt|gt|amp|quot|apos);/g, (_, e: string) => XML_ENTITIES[e]);
}

/** 호출 시작 사이를 1/perSecond초 이상 띄운다. 공공데이터포털은 초당 10건을 넘으면 429 */
export function paced(perSecond: number) {
  let next = 0;
  return async () => {
    const now = Date.now();
    const at = Math.max(now, next);
    next = at + 1000 / perSecond;
    if (at > now) await new Promise((r) => setTimeout(r, at - now));
  };
}

/** list를 limit개씩 동시에 fn에 넣고, 순서대로 결과를 돌려준다 */
export async function mapLimit<T, R>(list: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(list.length);
  let next = 0;
  const worker = async () => {
    while (next < list.length) {
      const i = next++;
      out[i] = await fn(list[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, list.length) }, worker));
  return out;
}

/** 공공데이터포털 키: 포털이 주는 인코딩된 키(%가 있음)는 그대로, 디코딩 키는 인코딩해서 */
export const portalKey = (key: string) => (key.includes("%") ? key : encodeURIComponent(key));
