"use client";

import { unstable_rethrow, usePathname, useRouter, useSearchParams } from "next/navigation";
import { use, useEffect } from "react";
import { clearWithdrawnSession } from "@/app/account/withdraw/actions";
import { join, leave, signIn } from "@/app/auth/actions";
import type { FeedItem } from "@/lib/item";
import { rememberedLoginItem, rememberLoginItem } from "@/lib/login-item";
import { asLoginFailure, type LoginFailure, loginNotices } from "@/lib/login-notices";
import type { Session } from "@/lib/saves-db";
import { takeWithdrawn } from "@/lib/withdrawn-notice";
import { ConsentSheet } from "./consent-sheet";
import { type LoginReason, LoginSheet } from "./login-sheet";
import type { Provider } from "./social-symbol";
import type { Notice } from "./use-notice-queue";

/** consent는 소셜 로그인 뒤 가입 전인 사람에게 여는 동의 창. 로그인 창과 같은 상태 하나로 다룬다 */
export type LoginRequest = {
  reason: LoginReason | "consent";
  item: FeedItem | null;
  failure?: LoginFailure;
  /** 동의 창을 연 로그인(consent일 때만). 다른 탭에서 계정이 바뀌었는지 서버가 견준다 */
  attempt?: string | null;
};

/** 로그인 알림은 버튼이 없어 짧게 보이고, 이어지는 저장 알림에 자리를 넘긴다 */
const LOGIN_NOTICE_MS = 2000;

/**
 * 로그인·동의 창과, 로그인에서 돌아온 주소의 표시(login=done·saved=1: 알림 차례로, login=cancelled·failed: 이유와 함께 로그인 창 다시,
 * login=consent: 동의 창). 세션을 기다리므로 SavesProvider가 Suspense 안에 둔다. 세션(계정)이 확인될 때만 로그인·저장 알림을 띄운다
 */
export function LoginFlow({
  session,
  login,
  loginTurn,
  closedOn,
  setLogin,
  showNotices,
  start,
  pending,
  termsVersion,
}: {
  session: Promise<Session>;
  login: LoginRequest | null;
  loginTurn: React.RefObject<number>;
  closedOn: React.RefObject<string | null>;
  setLogin: (req: LoginRequest | null) => void;
  showNotices: (n: readonly Notice[]) => void;
  start: React.TransitionStartFunction;
  pending: boolean;
  termsVersion: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  // 로그인하지 않은 채 /?login=done&saved=1 을 열어도 알림이 뜨지 않게 계정을 확인한다
  const signedIn = Boolean(use(session)?.account);
  const saved = params.get("saved");
  const loginResult = params.get("login");

  // 탈퇴한 그 탭에서 피드를 새로 열면 한 번 알린다(withdrawn-notice.ts)
  useEffect(() => {
    if (takeWithdrawn()) showNotices([{ message: "탈퇴했어요" }]);
  }, [showNotices]);

  useEffect(() => {
    if (!saved && !loginResult) return;
    const shown = loginNotices(params, signedIn).map(
      (kind): Notice =>
        kind === "login"
          ? { message: "로그인했어요", duration: LOGIN_NOTICE_MS }
          : {
              message: "저장했어요",
              action: { label: "저장함 보기", chevron: true, onClick: () => router.push("/saved") },
            },
    );
    if (shown.length) showNotices(shown);
    const failure = asLoginFailure(loginResult);
    // 하트를 눌러 시작했으면 그 항목을 다시 보이고, 동의·로그인하면 저장이 이어진다
    // 가입한 회원이 이 주소를 열면 동의 창을 띄우지 않는다(닫을 때 로그아웃되지 않게)
    if (loginResult === "consent") {
      if (!signedIn) setLogin({ reason: "consent", item: rememberedLoginItem(), attempt: params.get("attempt") });
    } else if (failure) {
      const item = rememberedLoginItem();
      setLogin({
        reason: item ? "save" : pathname === "/saved" ? "saved-list" : "login",
        item,
        failure,
      });
    } else if (loginResult) rememberLoginItem(null);
    // 표시는 알림을 띄웠든 아니든 주소에서 지운다
    const rest = new URLSearchParams(params);
    rest.delete("saved");
    rest.delete("login");
    rest.delete("attempt");
    router.replace(rest.size ? `${pathname}?${rest}` : pathname, { scroll: false });
  }, [saved, loginResult, params, pathname, router, setLogin, showNotices, signedIn]);

  // 다른 화면에 다녀오면 저장함이 로그인 창을 다시 열 수 있다
  useEffect(() => {
    if (closedOn.current !== pathname) closedOn.current = null;
  }, [pathname, closedOn]);

  /** 돌아올 곳: 지금 화면(로그인 표시를 뺀 주소) */
  const here = () => {
    const rest = new URLSearchParams(params);
    rest.delete("saved");
    rest.delete("login");
    return rest.size ? `${pathname}?${rest}` : pathname;
  };

  const onLogin = (provider: Provider) => {
    const next = login?.reason === "saved-list" ? "/saved" : here();
    const turn = loginTurn.current;
    rememberLoginItem(login?.item ?? null);
    start(async () => {
      try {
        await signIn(provider, next, login?.item?.id ?? null);
      } catch (e) {
        unstable_rethrow(e); // 로그인 화면으로 가는 redirect는 그대로 지나가게
        if (login && loginTurn.current === turn) setLogin({ ...login, failure: "failed" });
      }
    });
  };

  const onJoin = () => {
    const turn = loginTurn.current;
    start(async () => {
      try {
        const result = await join(login?.attempt ?? null, here(), login?.item?.id ?? null, termsVersion);
        // 창을 연 뒤 약관이 바뀜: 이유를 보이고 새 판을 받아 오면 동의 판이 새로 그려져 체크가 풀린다(ConsentSheet key)
        if (result === "terms-changed" && login && loginTurn.current === turn) {
          setLogin({ ...login, failure: "terms-changed" });
          router.refresh();
        }
        // 다른 탭에서 계정이 바뀜: 옛 동의 창을 닫고 지금 계정으로 다시 불러온다
        if (result === "changed") {
          onClose();
          router.refresh();
        }
      } catch (e) {
        unstable_rethrow(e); // 가입이 끝나 돌아가는 redirect는 그대로 지나가게
        if (login && loginTurn.current === turn) setLogin({ ...login, failure: "failed" });
      }
    });
  };

  const onClose = () => {
    rememberLoginItem(null);
    closedOn.current = window.location.pathname;
    setLogin(null);
  };

  const consent = login?.reason === "consent";
  return (
    <>
      <LoginSheet
        open={login !== null && !consent}
        onOpenChange={(open) => !open && onClose()}
        onLogin={onLogin}
        pendingItem={login?.item ?? null}
        reason={login && login.reason !== "consent" ? login.reason : undefined}
        failure={login?.failure}
      />
      <ConsentSheet
        open={consent}
        onOpenChange={(open) => {
          if (open) return;
          const attempt = login?.attempt;
          onClose();
          if (!attempt) return;
          // 동의하지 않고 닫음: 가입 전 계정이면 지우고 이 기기를 로그아웃한다. 실패해도 하루 한 번 정리 작업이 지운다
          start(async () => {
            try {
              const left = await leave(attempt);
              if (left) await clearWithdrawnSession(left);
            } catch {}
          });
        }}
        onJoin={onJoin}
        pendingItem={login?.item ?? null}
        failure={login?.failure}
        termsVersion={termsVersion}
        pending={pending}
      />
    </>
  );
}
