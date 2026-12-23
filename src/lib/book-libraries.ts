// 책 상세의 소장 도서관 목록: 도서관 줄을 시·도로 묶는다(DESIGN.md LibraryList). DB에서 읽는 것은 feed-db.ts
import { type Region, regionLabel, type Sido } from "./regions";

export type LibraryRow = { lib_code: string; name: string; sido_code: string; sigungu_code: string };

export type LibraryGroup = {
  /** 시·도 코드와 이름 */
  code: string;
  name: string;
  libraries: { code: string; name: string /** '서울 마포구', 세종처럼 시·군·구가 없으면 '세종' */; area: string }[];
};

/** 시·도는 지역 고르기와 같은 순서에 고른 지역의 시·도만 맨 앞, 도서관은 가나다순. 그 책이 없는 시·도는 넣지 않는다 */
export function groupLibraries(rows: LibraryRow[], sidos: Sido[], region: Region): LibraryGroup[] {
  const sorted = [...rows].sort((a, b) => a.name.localeCompare(b.name, "ko"));
  const first = sidos.filter((s) => s.code === region.sido);
  const rest = sidos.filter((s) => s.code !== region.sido);
  return [...first, ...rest].flatMap((s) => {
    const libraries = sorted
      .filter((r) => r.sido_code === s.code)
      .map((r) => {
        const hasSigungu = s.sigungu.some((g) => g.code === r.sigungu_code);
        const area = hasSigungu ? regionLabel({ sido: s.code, sigungu: r.sigungu_code }, sidos, true) : s.short;
        return { code: r.lib_code, name: r.name, area };
      });
    return libraries.length > 0 ? [{ code: s.code, name: s.short, libraries }] : [];
  });
}
