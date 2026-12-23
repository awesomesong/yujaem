"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  Suspense,
  use,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { signOut } from "@/app/auth/actions";
import { type SaveResult, saveItem, unsaveItem } from "@/app/saved/actions";
import type { FeedItem } from "@/lib/item";
import {
  beginSave,
  endSave,
  initialSaveState,
  type SaveState,
  savedCount,
  savedSet,
  sessionLoaded,
  sessionRefreshed,
  shownOverrides,
} from "@/lib/save-state";
import type { Session } from "@/lib/saves-db";
import { serialByKey } from "@/lib/serial-by-key";
// 로그인 상태와 저장한 항목을 화면 전체에 나눠 준다. 로그인 창(login-flow.tsx)·한 줄 알림(use-notice-queue.ts)·
// 로그아웃 확인 창도 여기 하나씩. 하트 상태의 순수 로직은 lib/save-state.ts
// 세션은 레이아웃이 만든 프로미스를 하위 Suspense 안에서 use()로 풀어 쓴다. 여기 맨 위에서는 기다리지 않는다
// (node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md 3단계)
// 흐름: DESIGN.md Layout 저장함, 실패: design/briefs/error-states.md 16~20
import { ConfirmDialog } from "./confirm-dialog";
import { LoginFlow, type LoginRequest } from "./login-flow";
import { Toast } from "./toast";
import { useNoticeQueue } from "./use-notice-queue";

type Ctx = {
  session: Promise<Session>;
  overrides: ReadonlyMap<string, boolean>;
  setSaved: (userId: string, item: FeedItem, want: boolean) => void;
  requestLogin: (req: LoginRequest) => void;
  askLogin: () => void;
  requestLogout: () => void;
};

/** 한 항목의 저장·빼기를 누른 차례대로 하나씩 보낸다 */
const inOrder = serialByKey();

const SavesContext = createContext<Ctx | null>(null);

export function SavesProvider({
  session,
  termsVersion,
  children,
}: {
  session: Promise<Session>;
  /** 동의 창이 보여 주는 약관 판(시행일). 동의와 함께 join에 보낸다 */
  termsVersion: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  // 하트 상태. 요청 표를 곧바로 만들어야 해서 ref에 두고, 화면에 보일 값(overrides)만 state로 둔다
  const saves = useRef<SaveState>(initialSaveState);
  const [overrides, setOverrides] = useState<ReadonlyMap<string, boolean>>(() => new Map());
  const applySaves = useCallback((next: SaveState) => {
    saves.current = next;
    setOverrides((prev) => shownOverrides(next.items, prev));
  }, []);
  const [login, setLoginState] = useState<LoginRequest | null>(null);
  // 사람이 로그인 창을 열거나 닫을 때마다 1씩 는다. 늦게 온 응답이 그 뒤의 창을 덮지 않게 견준다
  const loginTurn = useRef(0);
  // 로그인 창을 닫은 화면. 저장함이 늦게 준비돼도 거기서 닫은 창을 다시 열지 않는다
  const closedOn = useRef<string | null>(null);
  const setLogin = useCallback((req: LoginRequest | null) => {
    loginTurn.current += 1;
    setLoginState(req);
  }, []);
  const { notice, noticeKey, showNotices, setNotice, closeNotice } = useNoticeQueue();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  // 마지막으로 풀린 세션의 사용자 id. undefined는 처음 세션이 아직 안 풀림, null은 로그아웃 상태
  const sessionUser = useRef<string | null | undefined>(undefined);
  // 세션 프로미스는 계정이 같아도 새로 온다(저장함 정리의 router.refresh → 레이아웃 loadSession()).
  // 하위는 컨텍스트 값의 session이 바뀌어 다시 그려지므로, 하트 상태는 실제로 바뀔 때만 갈아 다시 그리기를 줄인다
  // 1) 바뀐 즉시: 결과가 온 항목만 지워 새 세션 값을 따르게 한다. 지울 게 없으면 같은 객체라 그대로(sessionRefreshed)
  // 2) 풀린 뒤: 여기서 use()로 기다리지 않고 사용자 id를 견주어, 실제로 바뀔 때만 진행 중인 결과를 버린다(sessionLoaded)
  useEffect(() => {
    let live = true;
    const refreshed = sessionRefreshed(saves.current);
    if (refreshed !== saves.current) applySaves(refreshed);
    void session.then((s) => {
      if (!live) return;
      const userId = s?.userId ?? null;
      const prev = sessionUser.current;
      sessionUser.current = userId;
      const next = sessionLoaded(saves.current, prev, userId);
      if (next !== saves.current) applySaves(next);
    });
    return () => {
      live = false;
    };
  }, [session, applySaves]);

  const setSaved = useCallback(
    async (userId: string, item: FeedItem, want: boolean) => {
      const begun = beginSave(saves.current, item.id, want);
      applySaves(begun.state);
      setNotice(null);
      let result: SaveResult;
      try {
        result = await inOrder(item.id, () => (want ? saveItem(userId, item.id) : unsaveItem(userId, item.id)));
      } catch {
        // 답을 못 받았다: 서버에는 저장됐을 수도 있으니 실제 저장 목록을 다시 불러온다
        result = "error";
        router.refresh();
      }
      const ended = endSave(saves.current, begun.ticket, result === "ok");
      applySaves(ended.state);
      // 그 뒤에 또 눌렀거나 사용자가 바뀌었으면 이 요청의 알림·로그인 창은 띄우지 않는다
      if (!ended.latest) return;
      if (result === "ok") {
        setNotice(
          want
            ? {
                message: "저장했어요",
                action: { label: "저장함 보기", chevron: true, onClick: () => router.push("/saved") },
              }
            : {
                message: "저장함에서 뺐어요",
                action: { label: "되돌리기", onClick: () => setSaved(userId, item, true) },
              },
        );
        return;
      }
      if (result === "login") {
        setLogin({ reason: "save", item: want ? item : null });
        return;
      }
      if (result === "changed") {
        router.refresh();
        return;
      }
      setNotice({
        message: want ? "저장하지 못했어요" : "빼지 못했어요",
        action: { label: "다시 시도", onClick: () => setSaved(userId, item, want) },
      });
    },
    [applySaves, router, setNotice, setLogin],
  );

  const logout = () =>
    startTransition(async () => {
      try {
        await signOut();
      } catch {
        setNotice({ message: "로그아웃하지 못했어요", action: { label: "다시 시도", onClick: logout } });
        return;
      }
      // 로그인해야 보는 화면(저장함·내 계정)에서는 피드로, 그 밖에서는 그 자리에서 로그인 전 화면으로.
      // 주소는 누른 때에만 읽는다: layout의 이 컴포넌트에서 usePathname을 부르면 /items/[id] 미리 그리기가 막힌다
      const here = window.location.pathname;
      if (here === "/saved" || here === "/account") router.replace("/");
      else router.refresh();
    });

  const value = useMemo<Ctx>(
    () => ({
      session,
      overrides,
      setSaved: (userId, item, want) => void setSaved(userId, item, want),
      requestLogin: setLogin,
      askLogin: () => {
        if (closedOn.current !== "/saved") setLoginState((prev) => prev ?? { reason: "saved-list", item: null });
      },
      requestLogout: () => setLogoutOpen(true),
    }),
    [session, overrides, setSaved, setLogin],
  );

  return (
    <SavesContext value={value}>
      {children}
      <Suspense>
        <LoginFlow
          session={session}
          login={login}
          loginTurn={loginTurn}
          closedOn={closedOn}
          setLogin={setLogin}
          showNotices={showNotices}
          start={startTransition}
          pending={pending}
          termsVersion={termsVersion}
        />
      </Suspense>
      <ConfirmDialog open={logoutOpen} onOpenChange={setLogoutOpen} title="로그아웃할까요?" onConfirm={logout} />
      <Toast
        key={noticeKey}
        open={notice !== null}
        onOpenChange={(open) => !open && closeNotice()}
        message={notice?.message ?? ""}
        action={notice?.action}
        duration={notice?.duration}
      />
    </SavesContext>
  );
}

/** 하트·머리줄이 쓰는 로그인 상태와 저장 여부. 세션을 기다리므로 Suspense 안에서 부른다 */
export function useSaves() {
  const ctx = useContext(SavesContext);
  if (!ctx) throw new Error("SavesProvider 안에서 쓴다");
  const session = use(ctx.session);
  // 세션마다 Set 하나를 모든 카드가 함께 쓴다(save-state.ts savedSet)
  const ids = savedSet(session);
  const isSaved = (id: string) => ctx.overrides.get(id) ?? ids.has(id);
  return {
    account: session?.account ?? null,
    savedCount: savedCount(ids, ctx.overrides),
    isSaved,
    toggle: (item: FeedItem) => {
      if (!session) ctx.requestLogin({ reason: "save", item });
      else ctx.setSaved(session.userId, item, !isSaved(item.id));
    },
    requestLogin: (reason: "saved-list" | "login") => ctx.requestLogin({ reason, item: null }),
    /** 로그인 전 저장함이 스스로 여는 창. 이미 열린 창은 그대로 둔다 */
    askLogin: ctx.askLogin,
    requestLogout: ctx.requestLogout,
  };
}
