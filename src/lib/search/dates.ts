// AI가 돌려준 날짜 조건(상대 값이나 월·일) → 실제 날짜 범위. 검색할 때마다 한국 시간 오늘을 기준으로 푼다(docs/tech/stack.md '자연어 검색')
// 주는 월요일에 시작한다. 날짜 범위와 행사 기간이 겹치면 걸린다(검색 쪽에서)

type DateKind =
  | "today"
  | "tomorrow"
  | "day_after_tomorrow"
  | "this_weekend"
  | "next_weekend"
  | "this_week"
  | "next_week"
  | "this_month"
  | "next_month"
  | "date";
export type DateCondition = { kind: DateKind; year: number | null; month: number | null; day: number | null };
export type DateRange = { from: string; to: string };

const DAY = 86_400_000;
const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const toIso = (time: number) => new Date(time).toISOString().slice(0, 10);
const add = (iso: string, days: number) => toIso(toUtc(iso) + days * DAY);
/** 월 0 … 일 6 */
const weekday = (iso: string) => (new Date(toUtc(iso)).getUTCDay() + 6) % 7;

function isRealDate(y: number, m: number, d: number) {
  const t = Date.UTC(y, m - 1, d);
  const date = new Date(t);
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** today는 한국 날짜(YYYY-MM-DD). 풀 수 없는 날짜(2월 30일 등)는 null */
export function resolveDate(c: DateCondition, today: string): DateRange | null {
  const wd = weekday(today);
  switch (c.kind) {
    case "today":
      return { from: today, to: today };
    case "tomorrow":
      return { from: add(today, 1), to: add(today, 1) };
    case "day_after_tomorrow":
      return { from: add(today, 2), to: add(today, 2) };
    case "this_weekend": {
      // 토요일부터 일요일. 주말 중이면 오늘부터
      const saturday = add(today, 5 - wd);
      return { from: wd >= 5 ? today : saturday, to: add(today, 6 - wd) };
    }
    case "next_weekend": {
      const saturday = add(today, 5 - wd + 7);
      return { from: saturday, to: add(saturday, 1) };
    }
    case "this_week":
      return { from: today, to: add(today, 6 - wd) };
    case "next_week": {
      const monday = add(today, 7 - wd);
      return { from: monday, to: add(monday, 6) };
    }
    case "this_month": {
      const [y, m] = today.split("-").map(Number);
      return { from: today, to: toIso(Date.UTC(y, m, 0)) };
    }
    case "next_month": {
      const [y, m] = today.split("-").map(Number);
      return { from: toIso(Date.UTC(y, m, 1)), to: toIso(Date.UTC(y, m + 1, 0)) };
    }
    case "date": {
      if (!c.month || !c.day) return null;
      const thisYear = Number(today.slice(0, 4));
      if (c.year) return isRealDate(c.year, c.month, c.day) ? single(c.year, c.month, c.day) : null;
      // 해를 말하지 않으면 오늘 이후 가장 가까운 그 날짜
      for (const y of [thisYear, thisYear + 1, thisYear + 2, thisYear + 3, thisYear + 4]) {
        if (!isRealDate(y, c.month, c.day)) continue;
        const iso = toIso(Date.UTC(y, c.month - 1, c.day));
        if (iso >= today) return { from: iso, to: iso };
      }
      return null;
    }
  }
}

const single = (y: number, m: number, d: number) => {
  const iso = toIso(Date.UTC(y, m - 1, d));
  return { from: iso, to: iso };
};

/** 딱지 이름 */
export function dateLabel(c: DateCondition): string {
  const names: Record<Exclude<DateKind, "date">, string> = {
    today: "오늘",
    tomorrow: "내일",
    day_after_tomorrow: "모레",
    this_weekend: "이번 주말",
    next_weekend: "다음 주말",
    this_week: "이번 주",
    next_week: "다음 주",
    this_month: "이번 달",
    next_month: "다음 달",
  };
  if (c.kind !== "date") return names[c.kind];
  return `${c.year ? `${c.year}년 ` : ""}${c.month}월 ${c.day}일`;
}
