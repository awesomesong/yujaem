// 하트(저장·빼기)의 화면 상태. 항목마다 '마지막으로 성공한(확정) 상태'와 '최신 의도'를 따로 둔다.
// 한 항목의 요청은 하나씩 차례로 보내므로(serial-by-key.ts) 결과도 누른 차례대로 온다. 그래서 성공은 언제 오든 확정 상태에 반영하고,
// 최신 요청이 실패했을 때만 하트를 확정 상태로 되돌린다. 저장→취소를 빨리 누르고 둘 다 실패해도
// 하트가 '저장'으로 돌아가 실제(미저장)와 어긋나지 않는다.
import type { Session } from "./saves-db";

/**
 * 한 항목의 상태. confirmed·want가 없으면 세션이 준 저장 목록(savedIds)을 따른다.
 * seq는 이 항목에 보낸 마지막 요청 번호: 이전 요청의 알림·로그인 창을 띄우지 않으려고 견준다.
 * settled는 결과가 온 마지막 요청 번호. 결과는 차례대로 오므로 seq > settled 이면 아직 진행 중인 요청이 있다
 */
export type ItemSave = { confirmed?: boolean; want?: boolean; seq: number; settled: number };

/** epoch는 로그인한 사용자가 바뀔 때마다 1씩 는다. 이전 사용자로 보낸 요청 결과를 버리는 데 쓴다 */
export type SaveState = { epoch: number; items: ReadonlyMap<string, ItemSave> };

/** 요청 하나의 표. 결과가 오면 endSave에 그대로 돌려준다 */
export type SaveTicket = { epoch: number; id: string; seq: number; want: boolean };

export const initialSaveState: SaveState = { epoch: 0, items: new Map() };

/** 로그인·로그아웃·다른 계정으로 사용자가 바뀌면 화면에서 먼저 바꿔 둔 값과 진행 중인 결과를 모두 버린다 */
export function resetSaves(state: SaveState): SaveState {
  return { epoch: state.epoch + 1, items: new Map() };
}

/**
 * 세션 프로미스가 새로 왔다(사용자는 아직 모름). 프로미스는 계정이 같아도 새로 만들어진다(저장함 정리의
 * router.refresh → 레이아웃의 loadSession()이 다시 불림). epoch는 그대로 두어 진행 중인 요청 결과는 반영하고,
 * 진행 중이 아닌(결과가 온) 항목만 지워 새 세션의 savedIds를 따르게 한다(예: 모두 지우기 뒤 refresh).
 * 진행 중인 항목은 의도(want)를 지키되, 실패하면 옛 확정 상태가 아니라 새 savedIds로 돌아가게 확정 상태를 지운다. 지울 것이 없으면 같은 객체를 돌려줘 SavesProvider가 다시 그리지 않는다.
 * 새 세션은 컨텍스트 값의 session이 바뀌어 하위가 다시 그려지므로, 여기서 새 객체를 만들 까닭이 없다
 */
export function sessionRefreshed(state: SaveState): SaveState {
  let items: Map<string, ItemSave> | null = null;
  for (const [id, item] of state.items) {
    const pending = item.seq > item.settled;
    if (pending && item.confirmed === undefined) continue;
    items ??= new Map(state.items);
    if (pending) items.set(id, { ...item, confirmed: undefined });
    else items.delete(id);
  }
  return items ? { epoch: state.epoch, items } : state;
}

/**
 * 세션 프로미스가 풀렸다. 사용자 id를 이전 것과 견주어 진행 중인 결과를 버릴지 정한다.
 * - 처음 세션(이전 없음, undefined)·같은 사용자: 그대로 둔다(같은 객체)
 * - 사용자가 바뀜(로그인·로그아웃·다른 계정, null은 로그아웃 상태): 모두 버린다(resetSaves)
 */
export function sessionLoaded(
  state: SaveState,
  prevUserId: string | null | undefined,
  userId: string | null,
): SaveState {
  if (prevUserId === undefined || prevUserId === userId) return state;
  return resetSaves(state);
}

/** 하트를 눌렀다: 화면은 곧바로 want를 보이고, 확정 상태는 그대로 둔다 */
export function beginSave(state: SaveState, id: string, want: boolean): { state: SaveState; ticket: SaveTicket } {
  const prev = state.items.get(id);
  const seq = (prev?.seq ?? 0) + 1;
  const items = new Map(state.items).set(id, { confirmed: prev?.confirmed, want, seq, settled: prev?.settled ?? 0 });
  return { state: { ...state, items }, ticket: { epoch: state.epoch, id, seq, want } };
}

/**
 * 요청 결과가 왔다. latest가 거짓이면(사용자가 바뀌었거나 그 뒤에 또 눌렀으면) 알림·로그인 창을 띄우지 않는다.
 * 성공은 확정 상태에 반영하고, 최신 요청이 실패하면 하트를 확정 상태로 되돌린다
 */
export function endSave(state: SaveState, ticket: SaveTicket, ok: boolean): { state: SaveState; latest: boolean } {
  const prev = state.items.get(ticket.id);
  if (ticket.epoch !== state.epoch || !prev) return { state, latest: false };
  const latest = prev.seq === ticket.seq;
  const confirmed = ok ? ticket.want : prev.confirmed;
  const want = latest && !ok ? confirmed : prev.want;
  const items = new Map(state.items).set(ticket.id, { confirmed, want, seq: prev.seq, settled: ticket.seq });
  return { state: { ...state, items }, latest };
}

/**
 * 화면에 보일 저장 여부를 세션 값과 달리 정한 항목만(id → 저장 여부).
 * 이전 것(prev)과 내용이 같으면 prev를 그대로 돌려줘, 성공 답처럼 화면 값이 안 바뀔 때 하트를 다시 그리지 않는다
 */
export function shownOverrides(
  items: ReadonlyMap<string, ItemSave>,
  prev: ReadonlyMap<string, boolean> = new Map(),
): ReadonlyMap<string, boolean> {
  const out = new Map<string, boolean>();
  for (const [id, item] of items) if (item.want !== undefined) out.set(id, item.want);
  const same = out.size === prev.size && [...out].every(([id, want]) => prev.get(id) === want);
  return same ? prev : out;
}

const EMPTY: ReadonlySet<string> = new Set();
// 세션 객체 하나에 Set 하나. 카드마다 savedIds로 Set을 새로 만들지 않고 모든 카드가 함께 쓴다.
// 세션이 바뀌면 옛 세션 객체와 함께 Set도 버려진다(WeakMap)
const savedSets = new WeakMap<NonNullable<Session>, ReadonlySet<string>>();

/** 세션이 준 저장 목록을 Set으로. 같은 세션이면 같은 Set을 돌려준다 */
export function savedSet(session: Session): ReadonlySet<string> {
  if (!session) return EMPTY;
  let set = savedSets.get(session);
  if (!set) {
    set = new Set(session.savedIds);
    savedSets.set(session, set);
  }
  return set;
}

/** 저장한 개수: 세션 목록 개수에서 화면 값이 세션과 달라진 항목만 더하고 뺀다(overrides 크기만큼만 돈다) */
export function savedCount(base: ReadonlySet<string>, overrides: ReadonlyMap<string, boolean>): number {
  let count = base.size;
  for (const [id, want] of overrides) {
    const had = base.has(id);
    if (want && !had) count += 1;
    else if (!want && had) count -= 1;
  }
  return count;
}
