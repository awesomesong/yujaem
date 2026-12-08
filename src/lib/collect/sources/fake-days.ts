// 가짜 출처 날짜: 오늘에서 며칠 앞뒤. 언제 돌려도 끝나지 않게 한다
import { shiftDay } from "../../format";

export { shiftDay };
export const compactDay = (today: string, days: number) => shiftDay(today, days).replaceAll("-", "");

/** 가짜 행을 한 쪽으로 주는 출처 */
export function fakeSource<T>(id: string, rows: unknown[], normalize: T) {
  return {
    id,
    async *fetchPages() {
      yield rows;
    },
    normalize,
  };
}
