// 문장 검색 해석이 어디서 오나: 기억(memory.ts) → 없으면 AI(ask-ai.ts). 새 답은 결과를 보인 뒤에 기억한다(later, 서버에서는 next/server after)
// useConditions: 이 검색어의 조건을 쓸지(문장 검색 true, 단어 검색이 추천만 받으려 묻는 것은 false)
import type { Sido } from "../regions";
import type { SearchAi } from "./ai/types";
import { askAi } from "./ask-ai";
import type { CachedSearch, SearchCache } from "./cache";
import { forgetOld, recall, remember } from "./memory";

export type InterpretDeps = {
  ai: SearchAi | null;
  cache: SearchCache | null;
  /** 지출 한도에 닿았을 때(슬랙 알림, 하루 한 번은 부르는 쪽이 정한다) */
  onSpendLimit?: () => Promise<void> | void;
  /** 결과를 기다리게 하지 않을 일(기억 넣기·지우기, 지출 한도 알림). 없으면 그 자리에서 끝낸다(테스트) */
  later?: (task: () => Promise<void>) => void;
};

/** 결과 뒤에 할 일. 실패해도 검색에는 영향이 없다 */
async function runLater(deps: Pick<InterpretDeps, "later">, task: () => Promise<void>) {
  const safe = () => task().catch(() => {});
  if (deps.later) deps.later(safe);
  else await safe();
}

/** 실패하면 null(부르는 쪽이 단어 검색으로 넘어간다) */
export async function interpret(
  q: string,
  sidos: Sido[],
  deps: InterpretDeps,
  useConditions: boolean,
): Promise<CachedSearch | null> {
  const hit = await recall(q, deps.cache);
  if (hit) return hit;
  if (!deps.ai) return null;
  const { onSpendLimit } = deps;
  const answer = await askAi(q, sidos, deps.ai, () =>
    runLater(deps, async () => {
      await onSpendLimit?.();
    }),
  );
  if (!answer) return null;
  const value: CachedSearch = { useConditions, ...answer };
  await runLater(deps, async () => {
    await remember(q, value, deps.cache);
    await forgetOld(deps.cache);
  });
  return value;
}
