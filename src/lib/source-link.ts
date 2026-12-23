// 상세의 원문 버튼을 보일지. docs/tech/collection.md 5절 original_site
// 클라이언트 화면(SourceLink)도 읽어 수집 코드를 가져오지 않는다. id는 sources/public-events.ts·lifelong-learning.ts와 같다(source-link.test.ts가 맞춰 본다)

// 원문 주소가 그 행사가 아니라 운영·주관 기관 누리집인 출처
const INSTITUTION_HOMEPAGE = ["public-events", "lifelong-learning"];

/** 기관 누리집을 주는 출처는 원문 점검에서 대표 제목이 맞았을 때(check_has_title)만 버튼. 다른 출처는 늘 버튼 */
export const linksToOriginal = (sourceId: string, hasTitle: boolean) =>
  hasTitle || !INSTITUTION_HOMEPAGE.includes(sourceId);

/** 버튼 자리에 보이는 누를 수 없는 글 */
export const contactLine = (site: string) => `신청·문의: ${site}`;
