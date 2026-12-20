// 주소의 검색어 읽기. 찾기는 search/terms.ts와 DB 함수 search_items(docs/tech/stack.md '검색')

const MAX_QUERY = 100;

/** 주소의 q를 검색어로. 공백만이면 없음 */
export function parseQuery(value: string | string[] | null | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const q = raw?.trim().slice(0, MAX_QUERY);
  return q ? q : null;
}
