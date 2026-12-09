// 단어 검색(임시): 제목·장소에 검색어가 들어 있는 항목. 조각 7에서 PGroonga 검색으로 바꾼다(docs/04-spec.md 수용 조건 7)

const MAX_QUERY = 100;

/** 주소의 q를 검색어로. 공백만이면 없음 */
export function parseQuery(value: string | string[] | null | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const q = raw?.trim().slice(0, MAX_QUERY);
  return q ? q : null;
}

/** PostgREST or() 조건. 조건 문법(쉼표·괄호·따옴표·와일드카드·역슬래시)을 깨는 글자는 뺀다 */
export function keywordFilter(q: string | null): string | null {
  const safe = q?.replace(/[,()*%\\"]/g, "").trim();
  if (!safe) return null;
  return `title.ilike.*${safe}*,place_name.ilike.*${safe}*`;
}
