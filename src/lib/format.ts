// 카드·상세의 날짜 줄과 표지 글자 크기. 규칙: docs/design/guides/card-copy.md, DESIGN.md
// 날짜는 'YYYY-MM-DD'(한국 시간 기준 날짜), 시간은 'HH:MM'.

const dotted = (date: string) => date.replaceAll("-", ".");

function koreanTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  const half = h < 12 ? "오전" : "오후";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${half} ${hour}시${m ? ` ${m}분` : ""}`;
}

export function dateLine(item: { startsOn: string; endsOn: string | null; startsAt?: string | null }) {
  if (!item.endsOn) return "상시";
  if (item.startsOn === item.endsOn) {
    return item.startsAt ? `${dotted(item.startsOn)} ${koreanTime(item.startsAt)}` : dotted(item.startsOn);
  }
  return `${dotted(item.startsOn)} ~ ${dotted(item.endsOn)}`;
}

export function endLine(endsOn: string | null) {
  return endsOn ? `${dotted(endsOn)}까지` : "상시";
}

export function todayInSeoul(now: Date = new Date()) {
  // en-CA 형식이 YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(now);
}

const DAY = 24 * 60 * 60 * 1000;

/** 7일 안에 끝나면 'D-숫자', 오늘 끝나면 'D-day', 그 밖에는 null */
export function ddayLabel(endsOn: string | null, today: string) {
  if (!endsOn) return null;
  const days = Math.round((Date.parse(endsOn) - Date.parse(today)) / DAY);
  if (days < 0 || days > 7) return null;
  return days === 0 ? "D-day" : `D-${days}`;
}

/** 표지 제목은 40자(공백 포함)까지. 넘으면 39자 + "…" (전체 제목은 카드 h3·상세 제목에 그대로 있다) */
const COVER_TITLE_MAX = 40;
export function coverTitle(title: string) {
  const chars = [...title];
  if (chars.length <= COVER_TITLE_MAX) return title;
  const head = chars
    .slice(0, COVER_TITLE_MAX - 1)
    .join("")
    .trimEnd();
  return `${head}…`;
}

/** 글자 표지 제목 크기: 공백 뺀 길이 12자·22자 기준 세 단계, 표지 폭에 비례 */
export function coverTitleSize(title: string) {
  const length = [...title.replace(/\s/g, "")].length;
  if (length <= 12) return "10.5cqw";
  if (length <= 22) return "9cqw";
  return "7.7cqw";
}

/** 'YYYY-MM-DD'에서 며칠 앞뒤 날짜 */
export function shiftDay(day: string, days: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
