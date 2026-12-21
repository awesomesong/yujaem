// 검색어 속 지역 이름(AI 없이 알아보기). 시·도 먼저, 그다음 시·군·구(시·도가 정해지면 그 안에서)
// 시·군·구 이름이 여러 시·도에 있으면('중구') 검색어의 시·도, 없으면 지금 고른 시·도 안의 것만 쓰고, 그래도 없으면 낱말로 둔다
import type { Region, Sido } from "../regions";
import { nameForms } from "./terms";

const stripSuffix = (name: string) => name.replace(/(구|군|시)$/, "");

// 이름 맞추기 규칙(지역 찾기와 찾을 말 거르기가 같이 쓴다)
// - 시·도와 시·군·구 온 이름('고양시')은 조사를 떼고 본다('고양시에서' → 고양시)
// - 줄임말('고양', '마포')은 장소 조사만 뗀다('마포에서' → 마포). 다른 조사까지 떼면 보통 낱말이 줄임말이 된다('고양이' → 고양, Codex 검토 P1)
// - '제주시'처럼 실제 시·군·구 이름이면 시·도 별칭('제주' + '시')으로 보지 않는다
const isSidoName = (word: string, s: Sido) =>
  nameForms(word).some((f) => f === s.short || (f === `${s.short}시` && !s.sigungu.some((g) => g.name === f)));
const PLACE_PARTICLE = /(에서는|에서도|에서|에는|에|까지|부터)$/;
const isSigunguName = (word: string, name: string) => {
  const short = word.replace(PLACE_PARTICLE, "");
  return nameForms(word).includes(name) || (short.length >= 2 && short !== name && short === stripSuffix(name));
};

/** 지역 이름인가(AI가 준 찾을 말에서 뺄 때). '전국'도 지역 이름이다 */
export const isRegionWord = (word: string, sidos: Sido[]) =>
  sidos.some((s) => isSidoName(word, s) || s.sigungu.some((g) => isSigunguName(word, g.name)));

type RegionMatch = { region: Region | null; used: Set<number>; unresolved: Set<number> };

/** 알아들은 지역과 그 이름이 쓰인 낱말 자리. 시·군·구 이름이 여러 곳이라 정하지 않았으면 그 자리를 unresolved로 */
export function matchRegion(words: string[], sidos: Sido[], current: Region): RegionMatch {
  const realSidos = sidos.filter((s) => s.code !== "all");
  const sidoHits = new Map<number, string>();
  words.forEach((w, i) => {
    const found = realSidos.find((s) => isSidoName(w, s));
    if (found) sidoHits.set(i, found.code);
  });
  const sidoCodes = new Set(sidoHits.values());
  const querySido = sidoCodes.size === 1 ? [...sidoCodes][0] : null;

  const sigunguHits = new Map<number, { sido: string; code: string }>();
  const unresolved = new Set<number>();
  words.forEach((w, i) => {
    if (sidoHits.has(i)) return;
    const matches = realSidos.flatMap((s) =>
      s.sigungu.filter((g) => isSigunguName(w, g.name)).map((g) => ({ sido: s.code, code: g.code })),
    );
    const within = (sido: string | null) => (sido ? matches.filter((m) => m.sido === sido) : []);
    const pick =
      matches.length === 1
        ? matches[0]
        : ((within(querySido).length === 1 ? within(querySido)[0] : null) ??
          (within(current.sido).length === 1 ? within(current.sido)[0] : null));
    if (pick && (!querySido || pick.sido === querySido)) sigunguHits.set(i, pick);
    else if (matches.length > 1) unresolved.add(i);
  });
  const sigungus = [...new Map([...sigunguHits.values()].map((g) => [g.code, g])).values()];
  const sigungu = sigungus.length === 1 ? sigungus[0] : null;

  const used = new Set<number>();
  if (sigungu) {
    for (const [i, g] of sigunguHits) if (g.code === sigungu.code) used.add(i);
    for (const [i, code] of sidoHits) if (code === sigungu.sido) used.add(i);
    return { region: { sido: sigungu.sido, sigungu: sigungu.code }, used, unresolved };
  }
  if (querySido && sigunguHits.size === 0) {
    for (const i of sidoHits.keys()) used.add(i);
    return { region: { sido: querySido, sigungu: null }, used, unresolved };
  }
  return { region: null, used, unresolved };
}
