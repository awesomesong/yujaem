// 요리 분야: 교육 출처에서 직접 만드는 요리 수업만 고른다(사용자 결정 2026-12-07, venture/docs/tech/collection.md 3절)
// 말 목록의 원본은 collection.md 3절 요리 줄. 떡잎·요리조리처럼 다른 뜻은 뺀다
const COOKING = /요리(?!조리)|쿠킹|베이킹|제과|제빵|반찬|김치|떡(?!잎)|케이크/;

export const isCookingClass = (title: string) => COOKING.test(title);
