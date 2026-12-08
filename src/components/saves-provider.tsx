"use client";

// 로그인 상태와 저장한 항목을 화면 전체에 나눠 준다. 로그인 창·한 줄 알림·로그아웃 확인 창도 여기 하나씩
// 세션은 레이아웃이 만든 프로미스를 use()로 풀어 쓴다(node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md 3단계)
// 흐름: DESIGN.md Layout 저장함, 실패: design/briefs/error-states.md 16~20
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  Suspense,
  use,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { signIn, signOut } from "@/app/auth/actions";
import { saveItem, unsaveItem } from "@/app/saved/actions";
import type { FeedItem } from "@/lib/item";
import type { Session } from "@/lib/saves-db";
import { ConfirmDialog } from "./confirm-dialog";
import { LoginSheet } from "./login-sheet";
import type { Provider } from "./social-symbol";
import { Toast } from "./toast";

type LoginRequest = { reason: "save" | "saved-list"; item: FeedItem | null };
type Notice = { message: string; action?: { label: string; onClick: () => void; chevron?: boolean } };

type Ctx = {
  session: Promise<Session>;
  overrides: Map<string, boolean>;
  setSaved: (item: FeedItem, want: boolean) => void;
  requestLogin: (req: LoginRequest) => void;
  requestLogout: () => void;
};

const SavesContext = createContext<Ctx | null>(null);

export function SavesProvider({ session, children }: { session: Promise<Session>; children: React.ReactNode }) {
  const router = useRouter();
  const [overrides, setOverrides] = useState(new Map<string, boolean>());
  const [login, setLogin] = useState<LoginRequest | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [, startTransition] = useTransition();

  // 로그인·로그아웃으로 세션이 바뀌면 화면에서 먼저 바꿔 둔 값을 버린다
  useEffect(() => {
    void session;
    setOverrides(new Map());
  }, [session]);

  const override = useCallback((id: string, value: boolean) => {
    setOverrides((prev) => new Map(prev).set(id, value));
  }, []);

  const setSaved = useCallback(
    async (item: FeedItem, want: boolean) => {
      override(item.id, want);
      setNotice(null);
      let result: Awaited<ReturnType<typeof saveItem>>;
      try {
        result = want ? await saveItem(item.id) : await unsaveItem(item.id);
      } catch {
        result = "error";
      }
      if (result === "ok") {
        setNotice(
          want
            ? {
                message: "저장했어요",
                action: { label: "저장함 보기", chevron: true, onClick: () => router.push("/saved") },
              }
            : { message: "저장함에서 뺐어요", action: { label: "되돌리기", onClick: () => setSaved(item, true) } },
        );
        return;
      }
      override(item.id, !want);
      if (result === "login") {
        setLogin({ reason: "save", item: want ? item : null });
        return;
      }
      setNotice({
        message: want ? "저장하지 못했어요" : "빼지 못했어요",
        action: { label: "다시 시도", onClick: () => setSaved(item, want) },
      });
    },
    [override, router],
  );

  const value = useMemo<Ctx>(
    () => ({
      session,
      overrides,
      setSaved: (item, want) => void setSaved(item, want),
      requestLogin: setLogin,
      requestLogout: () => setLogoutOpen(true),
    }),
    [session, overrides, setSaved],
  );

  return (
    <SavesContext value={value}>
      {children}
      <Suspense>
        <LoginFlow login={login} setLogin={setLogin} setNotice={setNotice} start={startTransition} />
      </Suspense>
      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="로그아웃할까요?"
        onConfirm={() =>
          startTransition(async () => {
            await signOut();
            // 로그인해야 보는 화면(저장함·내 계정)에서는 피드로, 그 밖에서는 그 자리에서 로그인 전 화면으로.
            // 주소는 누른 때에만 읽는다: layout의 이 컴포넌트에서 usePathname을 부르면 /items/[id] 미리 그리기가 막힌다
            const here = window.location.pathname;
            if (here === "/saved" || here === "/account") router.replace("/");
            else router.refresh();
          })
        }
      />
      <Toast
        open={notice !== null}
        onOpenChange={(open) => !open && setNotice(null)}
        message={notice?.message ?? ""}
        action={notice?.action}
      />
    </SavesContext>
  );
}

/** 로그인 창과, 로그인에서 돌아온 주소의 표시(saved=1: 저장 알림, login=failed: 로그인 창 다시) */
function LoginFlow({
  login,
  setLogin,
  setNotice,
  start,
}: {
  login: LoginRequest | null;
  setLogin: (req: LoginRequest | null) => void;
  setNotice: (n: Notice | null) => void;
  start: React.TransitionStartFunction;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const saved = params.get("saved");
  const failed = params.get("login");

  useEffect(() => {
    if (!saved && !failed) return;
    if (saved === "1") {
      setNotice({
        message: "저장했어요",
        action: { label: "저장함 보기", chevron: true, onClick: () => router.push("/saved") },
      });
    }
    if (failed === "failed") setLogin({ reason: pathname === "/saved" ? "saved-list" : "save", item: null });
    const rest = new URLSearchParams(params);
    rest.delete("saved");
    rest.delete("login");
    router.replace(rest.size ? `${pathname}?${rest}` : pathname, { scroll: false });
  }, [saved, failed, params, pathname, router, setLogin, setNotice]);

  const onLogin = (provider: Provider) => {
    const rest = new URLSearchParams(params);
    rest.delete("saved");
    rest.delete("login");
    const here = rest.size ? `${pathname}?${rest}` : pathname;
    const next = login?.reason === "saved-list" ? "/saved" : here;
    start(() => signIn(provider, next, login?.item?.id ?? null));
  };

  return (
    <LoginSheet
      open={login !== null}
      onOpenChange={(open) => !open && setLogin(null)}
      onLogin={onLogin}
      pendingItem={login?.item ?? null}
      reason={login?.reason ?? "save"}
    />
  );
}

/** 하트·머리줄이 쓰는 로그인 상태와 저장 여부. 세션을 기다리므로 Suspense 안에서 부른다 */
export function useSaves() {
  const ctx = useContext(SavesContext);
  if (!ctx) throw new Error("SavesProvider 안에서 쓴다");
  const session = use(ctx.session);
  const ids = useMemo(() => new Set(session?.savedIds ?? []), [session]);
  const provider = session?.provider ?? null;
  const isSaved = (id: string) => ctx.overrides.get(id) ?? ids.has(id);
  return {
    provider,
    savedCount: [...ids, ...ctx.overrides.keys()].filter((id, i, all) => all.indexOf(id) === i && isSaved(id)).length,
    isSaved,
    toggle: (item: FeedItem) => {
      if (!provider) ctx.requestLogin({ reason: "save", item });
      else ctx.setSaved(item, !isSaved(item.id));
    },
    requestLogin: (reason: "saved-list" | "login") =>
      ctx.requestLogin({ reason: reason === "saved-list" ? "saved-list" : "save", item: null }),
    requestLogout: ctx.requestLogout,
  };
}
