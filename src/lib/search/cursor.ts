// 검색 결과 이어 받기 커서. 순서는 단계(0: 모든 낱말이 제목에 있음, 1: 그 밖) → 저장 수 내림 → 등록일 내림 → id(docs/tech/stack.md '검색')
import { isUuid } from "../saved";

export type SearchCursor = { phase: 0 | 1; saves: number; listedOn: string; id: string };

export const encodeSearchCursor = (phase: 0 | 1, row: { save_count: number; listed_on: string; id: string }) =>
  Buffer.from(`s|${phase}|${row.save_count}|${row.listed_on}|${row.id}`).toString("base64url");

/** 바깥 입력이라 DB가 받는 값만 통과시킨다. 아니면 처음부터 */
export function decodeSearchCursor(value: string | null | undefined): SearchCursor | null {
  if (!value) return null;
  const parts = Buffer.from(value, "base64url").toString().split("|");
  if (parts.length !== 5 || parts[0] !== "s") return null;
  const [, phase, saves, listedOn, id] = parts;
  if ((phase !== "0" && phase !== "1") || !/^\d{1,9}$/.test(saves) || !isCalendarDate(listedOn) || !isUuid(id))
    return null;
  return { phase: phase === "0" ? 0 : 1, saves: Number(saves), listedOn, id };
}

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

/** 같은 단계 안에서 커서 다음 줄(PostgREST or 조건) */
export const afterSearchCursor = (c: SearchCursor) =>
  `save_count.lt.${c.saves},and(save_count.eq.${c.saves},listed_on.lt.${c.listedOn}),and(save_count.eq.${c.saves},listed_on.eq.${c.listedOn},id.gt.${c.id})`;
