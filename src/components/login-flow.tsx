"use client";

import { unstable_rethrow, usePathname, useRouter, useSearchParams } from "next/navigation";
import { use, useEffect, useState } from "react";
import { signIn } from "@/app/auth/actions";
import type { FeedItem } from "@/lib/item";
import { rememberedLoginItem, rememberLoginItem } from "@/lib/login-item";
import { asLoginFailure, type LoginFailure, loginNotices } from "@/lib/login-notices";
import type { Session } from "@/lib/saves-db";
import { takeWithdrawn } from "@/lib/withdrawn-notice";
import { type LoginReason, LoginSheet } from "./login-sheet";
import type { Provider } from "./social-symbol";
import type { Notice } from "./use-notice-queue";

export type LoginRequest = { reason: LoginReason; item: FeedItem | null; failure?: LoginFailure };

/** 로그인 알림은 버튼이 없어 짧게 보이고, 이어지는 저장 알림에 자리를 넘긴다 */
const LOGIN_NOTICE_MS = 2000;

/**
 * 로그인 창과, 로그인에서 돌아온 주소의 표시(login=done·saved=1: 알림 차례로, login=cancelled·failed: 이유와 함께 로그인 창 다시).
 * 세션을 기다리므로 SavesProvider가 Suspense 안에 둔다. 세션(계정)이 확인될 때만 로그인·저장 알림을 띄운다
 */
export function LoginFlow({
  session,
  login,
  loginTurn,
  closedOn,
  setLogin,
  showNotices,
  start,
  termsVersion,
}: {
  session: Promise<Session>;
  login: LoginRequest | null;
  loginTurn: React.RefObject<number>;
  closedOn: React.RefObject<string | null>;
  setLogin: (req: LoginRequest | null) => void;
  showNotices: (n: readonly Notice[]) => void;
  start: React.TransitionStartFunction;
  termsVersion: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  // 로그인하지 않은 채 /?login=done&saved=1 을 열어도 알림이 뜨지 않게 계정을 확인한다
  const signedIn = Boolean(use(session)?.account);
  // 로그인 창이 보여 주는 약관 판. 서버가 약관이 바뀌었다고 하면 그 판으로 바꾼다(signIn)
  const [shownTerms, setShownTerms] = useState(termsVersion);
  // 약관이 바뀌었다는 답을 받을 때마다 1씩 늘려 동의 판을 새로 그린다(체크를 푼다)
  const [consentRound, setConsentRound] = useState(0);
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
    if (failure) {
      // 하트를 눌러 시작했으면 그 항목을 다시 보이고, 로그인하면 저장이 이어진다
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
    router.replace(rest.size ? `${pathname}?${rest}` : pathname, { scroll: false });
  }, [saved, loginResult, params, pathname, router, setLogin, showNotices, signedIn]);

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
