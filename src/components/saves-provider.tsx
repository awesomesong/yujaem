"use client";

import { unstable_rethrow, usePathname, useRouter, useSearchParams } from "next/navigation";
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
import { signIn, signOut } from "@/app/auth/actions";
import { saveItem, unsaveItem } from "@/app/saved/actions";
import type { FeedItem } from "@/lib/item";
import { rememberedLoginItem, rememberLoginItem } from "@/lib/login-item";
import { asLoginFailure, type LoginFailure, loginNotices } from "@/lib/login-notices";
import type { Session } from "@/lib/saves-db";
// 로그인 상태와 저장한 항목을 화면 전체에 나눠 준다. 로그인 창·한 줄 알림·로그아웃 확인 창도 여기 하나씩
// 세션은 레이아웃이 만든 프로미스를 use()로 풀어 쓴다(node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md 3단계)
// 흐름: DESIGN.md Layout 저장함, 실패: design/briefs/error-states.md 16~20
import { takeWithdrawn } from "@/lib/withdrawn-notice";
import { ConfirmDialog } from "./confirm-dialog";
import { type LoginReason, LoginSheet } from "./login-sheet";
import type { Provider } from "./social-symbol";
import { Toast } from "./toast";

type LoginRequest = { reason: LoginReason; item: FeedItem | null; failure?: LoginFailure };
type Notice = {
  message: string;
  action?: { label: string; onClick: () => void; chevron?: boolean };
  duration?: number;
};
/** 로그인 알림은 버튼이 없어 짧게 보이고, 이어지는 저장 알림에 자리를 넘긴다 */
const LOGIN_NOTICE_MS = 2000;

type Ctx = {
  session: Promise<Session>;
  overrides: Map<string, boolean>;
  setSaved: (item: FeedItem, want: boolean) => void;
  requestLogin: (req: LoginRequest) => void;
  askLogin: () => void;
  requestLogout: () => void;
};

const SavesContext = createContext<Ctx | null>(null);

export function SavesProvider({
  session,
  termsVersion,
  children,
}: {
  session: Promise<Session>;
  /** 로그인 창이 보여 주는 약관 판(시행일). 동의와 함께 signIn에 보낸다 */
  termsVersion: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [overrides, setOverrides] = useState(new Map<string, boolean>());
  const [login, setLoginState] = useState<LoginRequest | null>(null);
  // 사람이 로그인 창을 열거나 닫을 때마다 1씩 는다. 늦게 온 응답이 그 뒤의 창을 덮지 않게 견준다
  const loginTurn = useRef(0);
  // 로그인 창을 닫은 화면. 저장함이 늦게 준비돼도 거기서 닫은 창을 다시 열지 않는다
  const closedOn = useRef<string | null>(null);
  const setLogin = useCallback((req: LoginRequest | null) => {
    loginTurn.current += 1;
    setLoginState(req);
  }, []);
  // 알림은 하나씩 차례로 보인다(로그인 → 저장). 앞 알림이 닫히면 다음 것을 연다
  const [notices, setNotices] = useState<Notice[]>([]);
  const [noticeKey, setNoticeKey] = useState(0);
  const notice = notices[0] ?? null;
  const setNotice = useCallback((n: Notice | null) => {
    setNotices(n ? [n] : []);
    setNoticeKey((k) => k + 1);
  }, []);
  const closeNotice = useCallback(() => {
    setNotices((prev) => prev.slice(1));
    setNoticeKey((k) => k + 1);
  }, []);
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
    [override, router, setNotice, setLogin],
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
      setSaved: (item, want) => void setSaved(item, want),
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
          login={login}
          loginTurn={loginTurn}
          closedOn={closedOn}
          setLogin={setLogin}
          setNotices={setNotices}
          start={startTransition}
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

/** 로그인 창과, 로그인에서 돌아온 주소의 표시(login=done·saved=1: 알림 차례로, login=cancelled·failed: 이유와 함께 로그인 창 다시) */
function LoginFlow({
  login,
  loginTurn,
  closedOn,
  setLogin,
  setNotices,
  start,
  termsVersion,
}: {
  login: LoginRequest | null;
  loginTurn: React.RefObject<number>;
  closedOn: React.RefObject<string | null>;
  setLogin: (req: LoginRequest | null) => void;
  setNotices: (n: Notice[]) => void;
  start: React.TransitionStartFunction;
  termsVersion: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  // 로그인 창이 보여 주는 약관 판. 서버가 약관이 바뀌었다고 하면 그 판으로 바꾼다(signIn)
  const [shownTerms, setShownTerms] = useState(termsVersion);
  // 약관이 바뀌었다는 답을 받을 때마다 1씩 늘려 동의 판을 새로 그린다(체크를 푼다)
  const [consentRound, setConsentRound] = useState(0);
  const saved = params.get("saved");
  const loginResult = params.get("login");

  // 탈퇴한 그 탭에서 피드를 새로 열면 한 번 알린다(withdrawn-notice.ts)
  useEffect(() => {
    if (takeWithdrawn()) setNotices([{ message: "탈퇴했어요" }]);
  }, [setNotices]);

  useEffect(() => {
    if (!saved && !loginResult) return;
    const shown = loginNotices(params).map(
      (kind): Notice =>
        kind === "login"
          ? { message: "로그인했어요", duration: LOGIN_NOTICE_MS }
          : {
              message: "저장했어요",
              action: { label: "저장함 보기", chevron: true, onClick: () => router.push("/saved") },
            },
    );
    if (shown.length) setNotices(shown);
    const failure = asLoginFailure(loginResult);
    if (failure) {
      // 하트를 눌러 시작했으면 그 항목을 다시 보이고, 로그인하면 저장이 이어진다
      const item = rememberedLoginItem();
      setLogin({
        reason: item ? "save" : pathname === "/saved" ? "saved-list" : "login",
        item,
        failure,
      });
    } else if (loginResult) rememberLoginItem(null);
    const rest = new URLSearchParams(params);
    rest.delete("saved");
    rest.delete("login");
    router.replace(rest.size ? `${pathname}?${rest}` : pathname, { scroll: false });
  }, [saved, loginResult, params, pathname, router, setLogin, setNotices]);

  // 다른 화면에 다녀오면 저장함이 로그인 창을 다시 열 수 있다
  useEffect(() => {
    if (closedOn.current !== pathname) closedOn.current = null;
  }, [pathname, closedOn]);

  const onLogin = (provider: Provider) => {
    const rest = new URLSearchParams(params);
    rest.delete("saved");
    rest.delete("login");
    const here = rest.size ? `${pathname}?${rest}` : pathname;
    const next = login?.reason === "saved-list" ? "/saved" : here;
    const turn = loginTurn.current;
    rememberLoginItem(login?.item ?? null);
    start(async () => {
      try {
        // 로그인 창은 동의 판을 다 골라야 onLogin을 부른다(LoginSheet). 그때 보여 준 약관 판에 동의한 것으로 보낸다
        const result = await signIn(provider, next, login?.item?.id ?? null, shownTerms);
        // 창을 연 뒤 약관이 바뀜: 새 판으로 바꾸고 동의 판을 새로 그려(consentKey) 다시 확인하게 한다
        if (result?.termsChanged && login && loginTurn.current === turn) {
          setShownTerms(result.termsChanged);
          setConsentRound((n) => n + 1);
          setLogin({ ...login, failure: "terms-changed" });
        }
      } catch (e) {
        unstable_rethrow(e); // 로그인 화면으로 가는 redirect는 그대로 지나가게
        if (login && loginTurn.current === turn) setLogin({ ...login, failure: "failed" });
      }
    });
  };

  const onClose = () => {
    rememberLoginItem(null);
    closedOn.current = window.location.pathname;
    setLogin(null);
  };

  return (
    <LoginSheet
      open={login !== null}
      onOpenChange={(open) => !open && onClose()}
      onLogin={onLogin}
      pendingItem={login?.item ?? null}
      reason={login?.reason}
      failure={login?.failure}
      consentKey={consentRound}
    />
  );
}

/** 하트·머리줄이 쓰는 로그인 상태와 저장 여부. 세션을 기다리므로 Suspense 안에서 부른다 */
export function useSaves() {
  const ctx = useContext(SavesContext);
  if (!ctx) throw new Error("SavesProvider 안에서 쓴다");
  const session = use(ctx.session);
  const ids = useMemo(() => new Set(session?.savedIds ?? []), [session]);
  const account = session?.account ?? null;
  const isSaved = (id: string) => ctx.overrides.get(id) ?? ids.has(id);
  return {
    account,
    savedCount: [...ids, ...ctx.overrides.keys()].filter((id, i, all) => all.indexOf(id) === i && isSaved(id)).length,
    isSaved,
    toggle: (item: FeedItem) => {
      if (!account) ctx.requestLogin({ reason: "save", item });
      else ctx.setSaved(item, !isSaved(item.id));
    },
    requestLogin: (reason: "saved-list" | "login") => ctx.requestLogin({ reason, item: null }),
    /** 로그인 전 저장함이 스스로 여는 창. 이미 열린 창은 그대로 둔다 */
    askLogin: ctx.askLogin,
    requestLogout: ctx.requestLogout,
  };
}
