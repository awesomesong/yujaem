// 구조화 출력 스키마와 프롬프트. 지역은 코드 enum으로 묶어 목록 밖 지역을 만들지 못하게 한다(enum 값은 스키마당 1,000개까지:
// https://platform.openai.com/docs/guides/structured-outputs). 프롬프트·스키마를 바꾸면 PROMPT_VERSION을 올린다(캐시 키)
import { z } from "zod";
import { CATEGORIES } from "../../categories";
import type { AiRegions } from "./types";

// 2: 날짜에 day_after_tomorrow·next_month를 더함
export const PROMPT_VERSION = 2;
export const MODEL = "gpt-6-luna";
const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [string, ...string[]];
const DATE_KINDS = [
  "today",
  "tomorrow",
  "day_after_tomorrow",
  "this_weekend",
  "next_weekend",
  "this_week",
  "next_week",
  "this_month",
  "next_month",
  "date",
] as const;

export function interpretationSchema(regions: AiRegions) {
  const sido = regions.sido.map((r) => r.code) as [string, ...string[]];
  const sigungu = regions.sigungu.map((r) => r.code) as [string, ...string[]];
  const conditions = z.object({
    category: z.enum(CATEGORY_SLUGS).nullable(),
    sido_code: z.enum(sido).nullable(),
    sigungu_code: z.enum(sigungu).nullable(),
    date: z
      .object({
        kind: z.enum(DATE_KINDS),
        year: z.number().int().nullable(),
        month: z.number().int().nullable(),
        day: z.number().int().nullable(),
      })
      .nullable(),
    keywords: z.array(z.string().max(20)).max(3),
  });
  return z.object({
    conditions,
    // 결과가 0개인 추천을 빼고도 3개가 남도록 5개까지 받는다
    suggestions: z.array(z.object({ text: z.string().max(40), conditions })).max(5),
  });
}

export function systemPrompt(regions: AiRegions) {
  const categories = CATEGORIES.map((c) => `${c.slug}=${c.name}`).join(", ");
  const sido = regions.sido.map((r) => `${r.code}=${r.name}`).join(", ");
  const sigungu = regions.sigungu.map((r) => `${r.code}=${r.name}`).join(", ");
  return [
    "한국에서 오늘 무료로 할 수 있는 행사를 찾는 검색 문장을 검색 조건으로 바꾼다. 행사 내용은 지어내지 않는다.",
    `분야 slug: ${categories}.`,
    `시·도 코드: ${sido}.`,
    `시·군·구 코드: ${sigungu}.`,
    "동네·역·대학 이름은 그곳이 속한 시·군·구 코드로 바꾼다(예: 홍대=마포구, 성수=성동구). 확실하지 않으면 null.",
    "날짜는 kind로: today(오늘), tomorrow(내일), day_after_tomorrow(모레), this_weekend, next_weekend, this_week, next_week, this_month(이번 달), next_month(다음 달), 특정 날짜는 date와 month·day(해를 말했을 때만 year).",
    "문장에 없는 칸은 null. keywords에는 분야·지역·날짜로 이미 나타낸 말, '무료', 주관적인 말(혼자, 데이트, 조용한)을 넣지 않고 제목에 실제로 있을 고유한 말만 넣는다. 없으면 빈 배열.",
    "suggestions는 결과가 있을 법한 비슷한 검색 문장 5개(짧은 한국어, '무료'라는 말은 쓰지 않음)와 그 조건.",
  ].join("\n");
}
