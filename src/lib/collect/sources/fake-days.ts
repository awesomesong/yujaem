// 가짜 출처 날짜: 오늘에서 며칠 앞뒤. 언제 돌려도 끝나지 않게 한다
export function shiftDay(today: string, days: number) {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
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
