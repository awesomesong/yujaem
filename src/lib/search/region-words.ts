// 검색어 속 지역 이름(AI 없이 알아보기). 시·도 먼저, 그다음 시·군·구. 알아본 지역이 여럿이면 모두(ADR 0012)
// - 같은 시·도의 시·군·구가 있으면 그 시·도는 시·군·구에 흡수한다('서울 마포' → 마포구)
// - 시·군·구 이름이 여러 시·도에 있으면('중구') 검색어의 시·도 안, 검색어에 시·도가 없으면 지금 고른 시·도 안에서
//   하나로 정해질 때만 쓰고, 아니면 어느 곳인지 모르는 이름이라 낱말로 둔다(unresolved)
import type { Region, Sido } from "../regions";
import { nameForms } from "./terms";

const stripSuffix = (name: string) => name.replace(/(구|군|시)$/, "");

// 이름 맞추기 규칙(지역 찾기와 찾을 말 거르기가 같이 쓴다)
// - 시·도와 시·군·구 온 이름('고양시')은 조사를 떼고 본다('고양시에서' → 고양시)
// - 줄임말('고양', '마포')은 장소 조사만 뗀다('마포에서' → 마포). 다른 조사까지 떼면 보통 낱말이 줄임말이 된다('고양이' → 고양, Codex 검토 P1)
// - '제주시'처럼 실제 시·군·구 이름이면 시·도 별칭('제주' + '시')으로 보지 않는다
const isSidoName = ({ forms }: WordForms, s: Sido) =>
  forms.some((f) => f === s.short || (f === `${s.short}시` && !s.sigungu.some((g) => g.name === f)));
const PLACE_PARTICLE = /(에서는|에서도|에서|에는|에|까지|부터)$/;
const isSigunguName = ({ forms, short }: WordForms, name: string) =>
  forms.includes(name) || (short.length >= 2 && short !== name && short === stripSuffix(name));

/** 이름과 맞춰 볼 낱말의 꼴. 지역마다 다시 만들지 않게 낱말마다 한 번만 만든다 */
type WordForms = { forms: string[]; short: string };
const wordForms = (word: string): WordForms => ({ forms: nameForms(word), short: word.replace(PLACE_PARTICLE, "") });

/** 지역 이름인가(AI가 준 찾을 말에서 뺄 때). '전국'도 지역 이름이다 */
export const isRegionWord = (word: string, sidos: Sido[]) => {
  const w = wordForms(word);
  return sidos.some((s) => isSidoName(w, s) || s.sigungu.some((g) => isSigunguName(w, g.name)));
};

type RegionMatch = { regions: Region[]; used: Set<number>; unresolved: Set<number> };
type SigunguHit = { sido: string; code: string };

/** 알아들은 지역(검색어에 나온 순서, 겹치지 않게)과 그 이름이 쓰인 낱말 자리. 어느 곳인지 모르는 시·군·구 이름의 자리는 unresolved */
export function matchRegion(words: string[], sidos: Sido[], current: Region): RegionMatch {
  const realSidos = sidos.filter((s) => s.code !== "all");
  const forms = words.map(wordForms);
  const sidoHits = new Map<number, string>();
  forms.forEach((w, i) => {
    const found = realSidos.find((s) => isSidoName(w, s));
    if (found) sidoHits.set(i, found.code);
  });
  const querySidos = new Set(sidoHits.values());

  const sigunguHits = new Map<number, SigunguHit>();
  const unresolved = new Set<number>();
  forms.forEach((w, i) => {
    if (sidoHits.has(i)) return;
    const matches = realSidos.flatMap((s) =>
      s.sigungu.filter((g) => isSigunguName(w, g.name)).map((g) => ({ sido: s.code, code: g.code })),
    );
    const pick = pickSigungu(matches, querySidos, current);
    if (pick) sigunguHits.set(i, pick);
    else if (matches.length > 1) unresolved.add(i);
  });

  const absorbed = new Set([...sigunguHits.values()].map((g) => g.sido));
  const found = new Map<string, Region>();
  const used = new Set<number>();
  words.forEach((_, i) => {
    const sigungu = sigunguHits.get(i);
    const sido = sidoHits.get(i);
    if (sigungu) found.set(sigungu.code, { sido: sigungu.sido, sigungu: sigungu.code });
    else if (sido && !absorbed.has(sido)) found.set(sido, { sido, sigungu: null });
    if (sigungu || sido) used.add(i);
  });
  return { regions: [...found.values()], used, unresolved };
}

/** 이름이 맞는 시·군·구 중 하나로 정해지면 그것. 여러 곳이면 검색어의 시·도(없으면 지금 고른 시·도) 안에서 하나일 때만 */
function pickSigungu(matches: SigunguHit[], querySidos: Set<string>, current: Region): SigunguHit | null {
  if (matches.length <= 1) return matches[0] ?? null;
  const within =
    querySidos.size > 0
      ? matches.filter((m) => querySidos.has(m.sido))
      : matches.filter((m) => m.sido === current.sido);
  return within.length === 1 ? within[0] : null;
}
