import { describe, expect, it } from "vitest";
import {
  beginSave,
  endSave,
  initialSaveState,
  resetSaves,
  type SaveState,
  type SaveTicket,
  savedCount,
  savedSet,
  sessionLoaded,
  sessionRefreshed,
  shownOverrides,
} from "./save-state";
import type { Session } from "./saves-db";

// 하트를 빨리 여러 번 눌러도 마지막 화면이 실제 저장 상태와 같아야 한다.
// 한 항목의 요청은 하나씩 차례로 보내므로 결과도 누른 차례대로 온다(serial-by-key.ts)
const shown = (state: SaveState, id: string, base: boolean) => state.items.get(id)?.want ?? base;

/** wants 차례로 누르고, oks 차례로 결과를 받는다. 마지막 하트, 서버의 실제 상태, 각 결과가 최신이었는지 */
function run(base: boolean, wants: boolean[], oks: boolean[]) {
  let state = initialSaveState;
  const tickets: SaveTicket[] = [];
  for (const want of wants) {
    const begun = beginSave(state, "A", want);
    state = begun.state;
    tickets.push(begun.ticket);
  }
  let truth = base;
  const latest: boolean[] = [];
  tickets.forEach((ticket, i) => {
    const ended = endSave(state, ticket, oks[i]);
    state = ended.state;
    latest.push(ended.latest);
    if (oks[i]) truth = ticket.want;
  });
  return { heart: shown(state, "A", base), truth, latest };
}

const combos = (n: number): boolean[][] =>
  n === 0
    ? [[]]
    : combos(n - 1).flatMap((rest) => [
        [true, ...rest],
        [false, ...rest],
      ]);

describe("저장→취소 빨리 누르기", () => {
  it.each(combos(2))("결과가 저장 %s · 취소 %s 여도 하트는 실제 상태와 같다", (first, second) => {
    const { heart, truth, latest } = run(false, [true, false], [first, second]);
    expect(heart).toBe(truth);
    // 앞 요청은 최신이 아니라 알림·로그인 창을 띄우지 않는다
    expect(latest).toEqual([false, true]);
  });

  it("둘 다 실패하면 하트는 처음(미저장)으로 돌아간다", () => {
    expect(run(false, [true, false], [false, false]).heart).toBe(false);
  });

  it("저장은 성공하고 취소만 실패하면 하트는 '저장'으로 남는다", () => {
    expect(run(false, [true, false], [true, false]).heart).toBe(true);
  });
});

describe("세 번 연타", () => {
  it.each(combos(3))("결과가 %s · %s · %s 여도 하트는 실제 상태와 같다", (a, b, c) => {
    const { heart, truth, latest } = run(false, [true, false, true], [a, b, c]);
    expect(heart).toBe(truth);
    expect(latest).toEqual([false, false, true]);
  });

  it("이미 저장된 항목에서 시작해도 같다", () => {
    for (const oks of combos(3)) {
      const { heart, truth } = run(true, [false, true, false], oks);
      expect(heart).toBe(truth);
    }
  });
});

describe("세션이 바뀐 뒤 늦게 온 결과", () => {
  it("성공이든 실패든 버리고, 최신으로 치지 않는다", () => {
    for (const ok of [true, false]) {
      const begun = beginSave(initialSaveState, "A", true);
      const afterReset = resetSaves(begun.state);
      const ended = endSave(afterReset, begun.ticket, ok);
      expect(ended.latest).toBe(false);
      expect(ended.state).toBe(afterReset);
      expect(shown(ended.state, "A", false)).toBe(false);
    }
  });

  it("새 세션에서 누른 것은 이전 세션 결과에 휘둘리지 않는다", () => {
    const old = beginSave(initialSaveState, "A", true);
    const fresh = beginSave(resetSaves(old.state), "A", false);
    const late = endSave(fresh.state, old.ticket, true);
    expect(late.latest).toBe(false);
    expect(shown(late.state, "A", true)).toBe(false);
    const ended = endSave(late.state, fresh.ticket, false);
    expect(ended.latest).toBe(true);
    // 새 세션에서 확정된 값이 없으니 세션이 준 값(저장됨)으로 돌아간다
    expect(shown(ended.state, "A", true)).toBe(true);
  });
});

// 세션 프로미스는 같은 계정이어도 새로 온다(저장함 정리의 router.refresh). 사용자 id가 바뀔 때만 버린다.
// SavesProvider와 같은 차례: 프로미스가 바뀐 즉시 sessionRefreshed, 풀린 뒤 sessionLoaded
const refresh = (state: SaveState, prev: string | null | undefined, next: string | null) =>
  sessionLoaded(sessionRefreshed(state), prev, next);

describe("sessionRefreshed", () => {
  it("지울 것이 없으면 같은 객체를 돌려준다(SavesProvider가 다시 그리지 않는다)", () => {
    expect(sessionRefreshed(initialSaveState)).toBe(initialSaveState);
    const pending = beginSave(initialSaveState, "A", true).state;
    expect(sessionRefreshed(pending)).toBe(pending);
  });

  it("결과가 온 항목이 있으면 그것만 지운 새 객체, 진행 중인 항목은 그대로 남는다", () => {
    const b = beginSave(initialSaveState, "B", true);
    const settled = endSave(b.state, b.ticket, true).state;
    const a = beginSave(settled, "A", false);
    const next = sessionRefreshed(a.state);
    expect(next).not.toBe(a.state);
    expect(next.items).not.toBe(a.state.items);
    expect(next.epoch).toBe(a.state.epoch);
    expect(next.items.has("B")).toBe(false);
    expect(next.items.get("A")).toBe(a.state.items.get("A"));
    // 원래 상태는 건드리지 않는다
    expect(a.state.items.has("B")).toBe(true);
    // 한 번 더 와도 지울 것이 없으니 같은 객체
    expect(sessionRefreshed(next)).toBe(next);
  });
});

describe("같은 사용자로 세션이 새로 옴", () => {
  it("진행 중인 저장 성공이 반영되고 알림 대상(latest)이다", () => {
    const begun = beginSave(initialSaveState, "A", true);
    const refreshed = refresh(begun.state, "u1", "u1");
    expect(refreshed.epoch).toBe(begun.state.epoch);
    const ended = endSave(refreshed, begun.ticket, true);
    expect(ended.latest).toBe(true);
    expect(ended.state.items.get("A")?.confirmed).toBe(true);
    expect(shown(ended.state, "A", false)).toBe(true);
  });

  it("진행 중인 요청이 실패하면 지금처럼 확정 상태로 되돌리고 알림 대상이다", () => {
    const begun = beginSave(initialSaveState, "A", true);
    const ended = endSave(refresh(begun.state, "u1", "u1"), begun.ticket, false);
    expect(ended.latest).toBe(true);
    expect(shown(ended.state, "A", false)).toBe(false);
  });

  it("진행 중이 아닌 항목은 지워 새 세션 값을 따르고, 진행 중인 항목의 의도는 남긴다", () => {
    const b = beginSave(initialSaveState, "B", true);
    const settled = endSave(b.state, b.ticket, true).state;
    const a = beginSave(settled, "A", false);
    const refreshed = refresh(a.state, "u1", "u1");
    expect(refreshed.items.has("B")).toBe(false);
    expect(refreshed.items.get("A")?.want).toBe(false);
    expect([...shownOverrides(refreshed.items)]).toEqual([["A", false]]);
  });

  it("그사이 다른 탭에서 뺐으면, 진행 중이던 빼기가 실패해도 옛 확정 상태가 아니라 새 세션 값을 따른다", () => {
    const first = beginSave(initialSaveState, "A", true);
    const saved = endSave(first.state, first.ticket, true).state;
    const unsave = beginSave(saved, "A", false);
    const ended = endSave(refresh(unsave.state, "u1", "u1"), unsave.ticket, false);
    expect(ended.latest).toBe(true);
    // 새 세션에는 A가 없다
    expect(shown(ended.state, "A", false)).toBe(false);
  });

  it("연타 중(앞 결과만 옴)이어도 진행 중으로 남고, 뒤 결과가 최신으로 반영된다", () => {
    const first = beginSave(initialSaveState, "A", true);
    const second = beginSave(first.state, "A", false);
    const half = endSave(second.state, first.ticket, true).state;
    const refreshed = refresh(half, "u1", "u1");
    expect(refreshed.items.get("A")?.want).toBe(false);
    const ended = endSave(refreshed, second.ticket, true);
    expect(ended.latest).toBe(true);
    expect(shown(ended.state, "A", true)).toBe(false);
  });

  it("풀린 뒤 같은 사용자면 sessionLoaded는 같은 상태를 돌려준다(다시 그리지 않는다)", () => {
    const begun = beginSave(initialSaveState, "A", true);
    expect(sessionLoaded(begun.state, "u1", "u1")).toBe(begun.state);
  });
});

describe("사용자가 바뀜", () => {
  it.each<[string, string | null, string | null]>([
    ["다른 계정", "u1", "u2"],
    ["로그인→로그아웃", "u1", null],
    ["로그아웃→로그인", null, "u1"],
  ])("%s이면 진행 중인 결과를 버린다", (_, prev, next) => {
    for (const ok of [true, false]) {
      const begun = beginSave(initialSaveState, "A", true);
      const changed = refresh(begun.state, prev, next);
      expect(changed.epoch).toBe(begun.state.epoch + 1);
      expect(changed.items.size).toBe(0);
      const ended = endSave(changed, begun.ticket, ok);
      expect(ended.latest).toBe(false);
      expect(ended.state).toBe(changed);
      expect(shown(ended.state, "A", false)).toBe(false);
    }
  });

  it("로그아웃 상태로 새로 와도(null→null) 버리지 않는다", () => {
    const state = beginSave(initialSaveState, "A", true).state;
    expect(refresh(state, null, null).epoch).toBe(state.epoch);
  });
});

describe("처음 세션(이전 없음)", () => {
  it.each(["u1", null])("사용자 %s 로 처음 풀리면 버리지 않는다", (userId) => {
    expect(sessionLoaded(initialSaveState, undefined, userId)).toBe(initialSaveState);
    const first = refresh(initialSaveState, undefined, userId);
    expect(first.epoch).toBe(initialSaveState.epoch);
    expect(first.items.size).toBe(0);
    const begun = beginSave(initialSaveState, "A", true);
    const loaded = refresh(begun.state, undefined, userId);
    expect(loaded.epoch).toBe(begun.state.epoch);
    expect(endSave(loaded, begun.ticket, true).latest).toBe(true);
  });
});

describe("shownOverrides", () => {
  it("성공 답이 와도 화면 값이 그대로면 같은 객체를 돌려준다(하트를 다시 그리지 않는다)", () => {
    const begun = beginSave(initialSaveState, "A", true);
    const pressed = shownOverrides(begun.state.items);
    const saved = endSave(begun.state, begun.ticket, true).state;
    expect(shownOverrides(saved.items, pressed)).toBe(pressed);
    // 실패해 되돌아가면 화면 값이 바뀌니 새 객체
    const failed = endSave(begun.state, begun.ticket, false).state;
    expect(shownOverrides(failed.items, pressed)).not.toBe(pressed);
  });

  it("되돌려 세션 값을 따르는 항목은 빠진다", () => {
    const begun = beginSave(initialSaveState, "A", true);
    const failed = endSave(begun.state, begun.ticket, false).state;
    const other = beginSave(failed, "B", false).state;
    expect([...shownOverrides(other.items)]).toEqual([["B", false]]);
  });
});

describe("savedCount", () => {
  it("기본 [A,B]에 A=false·B=true·C=true면 2", () => {
    const overrides = new Map([
      ["A", false],
      ["B", true],
      ["C", true],
    ]);
    expect(savedCount(new Set(["A", "B"]), overrides)).toBe(2);
  });

  it("세션 목록에 같은 id가 겹쳐도 한 번만 센다", () => {
    const session: Session = { userId: "u1", account: null as never, savedIds: ["A", "A", "B"] };
    expect(savedCount(savedSet(session), new Map([["A", true]]))).toBe(2);
  });

  it("세션이 없으면 화면에서 저장한 것만 센다", () => {
    expect(savedCount(savedSet(null), new Map())).toBe(0);
    expect(
      savedCount(
        savedSet(null),
        new Map([
          ["A", true],
          ["B", false],
        ]),
      ),
    ).toBe(1);
  });
});

describe("savedSet", () => {
  it("같은 세션이면 모든 카드가 같은 Set을 함께 쓴다", () => {
    const session: Session = { userId: "u1", account: null as never, savedIds: ["A"] };
    expect(savedSet(session)).toBe(savedSet(session));
    expect(savedSet({ userId: "u1", account: null as never, savedIds: ["A"] })).not.toBe(savedSet(session));
  });

  it("세션이 없으면 빈 Set", () => {
    expect(savedSet(null).size).toBe(0);
  });
});
