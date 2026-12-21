// 검색어 속 지역 이름(AI 없이 알아보기). 시·도 먼저, 그다음 시·군·구(시·도가 정해지면 그 안에서)
// 시·군·구 이름이 여러 시·도에 있으면('중구') 검색어의 시·도, 없으면 지금 고른 시·도 안의 것만 쓰고, 그래도 없으면 낱말로 둔다
import type { Region, Sido } from "../regions";
import { nameForms } from "./terms";

const stripSuffix = (name: string) => name.replace(/(구|군|시)$/, "");

/** 지역 이름으로 쓰이는 모든 말(AI가 준 찾을 말에서 뺄 때) */
export const regionNames = (sidos: Sido[]) =>
  new Set(sidos.flatMap((s) => [s.short, `${s.short}시`, ...s.sigungu.flatMap((g) => [g.name, stripSuffix(g.name)])]));

type RegionMatch = { region: Region | null; used: Set<number>; unresolved: Set<number> };

/** 알아들은 지역과 그 이름이 쓰인 낱말 자리. 시·군·구 이름이 여러 곳이라 정하지 않았으면 그 자리를 unresolved로 */
export function matchRegion(words: string[], sidos: Sido[], current: Region): RegionMatch {
  const realSidos = sidos.filter((s) => s.code !== "all");
  const sidoHits = new Map<number, string>();
  words.forEach((w, i) => {
    // '제주시'처럼 실제 시·군·구 이름이면 시·도 별칭('제주' + '시')으로 보지 않는다
    const isSido = (s: Sido, f: string) =>
      f === s.short || (f === `${s.short}시` && !s.sigungu.some((g) => g.name === f));
    const found = realSidos.find((s) => nameForms(w).some((f) => isSido(s, f)));
    if (found) sidoHits.set(i, found.code);
  });
  const sidoCodes = new Set(sidoHits.values());
  const querySido = sidoCodes.size === 1 ? [...sidoCodes][0] : null;

  const sigunguHits = new Map<number, { sido: string; code: string }>();
  const unresolved = new Set<number>();
  words.forEach((w, i) => {
    if (sidoHits.has(i)) return;
    const matches = realSidos.flatMap((s) =>
      s.sigungu
        .filter((g) => nameForms(w).some((f) => f === g.name || (f.length >= 2 && f === stripSuffix(g.name))))
        .map((g) => ({ sido: s.code, code: g.code })),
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
