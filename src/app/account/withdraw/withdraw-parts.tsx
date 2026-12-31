"use client";

import { AccountIdentity } from "@components/account-menu";
import { CheckIcon, ChevronLeft } from "@components/icons";
// 탈퇴 화면 본문: 지워지는 것, 확인 체크, 취소·탈퇴하기(design/account-screens.md WithdrawPage). 붙잡는 문구는 쓰지 않는다
import { Toast } from "@components/toast";
import { unstable_rethrow, useRouter } from "next/navigation";
import { Checkbox } from "radix-ui";
import { useLayoutEffect, useState, useTransition } from "react";
import type { AccountInfo } from "@/lib/account-info";
import { goBack } from "@/lib/go-back";
import { markWithdrawn } from "@/lib/withdrawn-notice";
import { BackButton } from "../../feed-parts";
import { clearWithdrawnSession, type WithdrawError, withdraw } from "./actions";

const ERROR_TEXT: Record<WithdrawError, string> = {
  failed: "탈퇴하지 못했어요. 다시 시도해 주세요",
  "account-changed": "로그인한 계정이 바뀌었어요. 다시 확인해 주세요",
};

export type ProviderKind = "kakao" | "google";

type Props = {
  userId: string;
  /** 지워질 계정의 이름·이메일(받지 못한 것은 null) */
  account: AccountInfo;
  /** null이면 개수를 읽지 못함 */
  savedCount: number | null;
  /** 이 계정에 연결된 로그인 회사(카카오·구글) */
  providers: ProviderKind[];
};

/** 알림은 계정이 바뀌어 폼이 새로 만들어져도 남도록 폼 밖에 둔다 */
export function WithdrawScreen(props: Props) {
  const [error, setError] = useState<WithdrawError | null>(null);
  // 다른 화면으로 갔다 오면 지난 알림을 다시 띄우지 않는다
  useLayoutEffect(() => () => setError(null), []);
  // '탈퇴하는 중'은 머리줄 뒤로와 아래 취소가 함께 본다: 처리 중에는 둘 다 막는다
  const [pending, start] = useTransition();
  return (
    <>
      <WithdrawHeader pending={pending} />
      {/* 다른 계정의 화면으로 다시 그려지면 폼(체크)은 처음 상태로 */}
      <WithdrawForm key={props.userId} {...props} onError={setError} pending={pending} start={start} />
      <Toast
        open={error !== null}
        onOpenChange={(open) => !open && setError(null)}
        message={error ? ERROR_TEXT[error] : ""}
      />
    </>
  );
}

export function WithdrawHeader({ pending }: { pending: boolean }) {
  return (
    <header className="flex h-(--c-app-header-phone-height) items-center pl-1 md:hidden">
      {/* 갈 곳이 없으면 피드가 아니라 내 계정으로: 아래 '취소'와 같다 */}
      <BackButton
        label="뒤로"
        fallback="/account"
        disabled={pending}
        className="flex size-11 items-center justify-center"
      >
        <ChevronLeft />
      </BackButton>
      <h1 className="-ml-[7px] text-body-lg-strong">회원 탈퇴</h1>
    </header>
  );
}

function WithdrawForm({
  userId,
  account,
  savedCount,
  providers,
  onError,
  pending,
  start,
}: Props & {
  onError: (error: WithdrawError | null) => void;
  pending: boolean;
  start: React.TransitionStartFunction;
}) {
  const router = useRouter();
  // 확인은 그때 보인 계정에 묶는다: 다른 탭에서 계정이 바뀌어 화면이 새로 그려지면 체크가 풀린다
  const [confirmedFor, setConfirmedFor] = useState<string | null>(null);
  const confirmed = confirmedFor === userId;
  const setConfirmed = (v: boolean) => setConfirmedFor(v ? userId : null);
  // cacheComponents에서는 떠난 화면을 지우지 않고 숨겨 둔다(React Activity). 숨겨질 때 체크를 풀어,
  // 취소하고 다시 들어오면 처음부터 다시 확인하게 한다: node_modules/next/dist/docs/app/guides/preserving-ui-state.md
  useLayoutEffect(() => () => setConfirmedFor(null), []);
  const ready = confirmed && !pending;

  const onWithdraw = () => {
    if (!ready) return;
    onError(null);
    start(async () => {
      let result: Awaited<ReturnType<typeof withdraw>>;
      try {
        result = await withdraw(userId);
      } catch (e) {
        unstable_rethrow(e); // 로그인이 끊겨 피드로 가는 redirect는 그대로 지나가게
        onError("failed"); // 인터넷이 끊기는 등 요청이 닿지 않음
        return;
      }
      if ("ok" in result) {
        // 탈퇴가 끝난 뒤 따로 이 기기를 로그아웃한다. 이 요청의 쿠키가 탈퇴한 계정일 때만 지워, 기다리는 사이
        // 다른 탭에서 로그인한 계정은 그대로 둔다(actions.ts clearWithdrawnSession). 실패해도 탈퇴는 끝났고,
        // 탈퇴 액션이 남긴 표시 쿠키 덕에 지워진 계정의 세션은 화면·서버 액션 모두 로그인 없음으로 읽힌다(supabase/server.ts signedInDb)
        await clearWithdrawnSession(userId).catch(() => undefined);
        // 이 탭에만 표시를 남기고 피드를 새로 연다: 로그아웃된 상태로 처음부터 그리고, 뒤로 가기로 탈퇴 화면에 오지 않게
        markWithdrawn();
        window.location.replace("/");
        return;
      }
      onError(result.error);
      // 바뀐 계정의 내용으로 화면을 다시 그리고 체크를 풀어 다시 확인하게 한다
      if (result.error === "account-changed") {
        setConfirmedFor(null);
        router.refresh();
      }
    });
  };

  return (
    <WithdrawContent
      account={account}
      savedCount={savedCount}
      providers={providers}
      pending={pending}
      confirmed={confirmed}
      setConfirmed={setConfirmed}
      onWithdraw={onWithdraw}
    />
  );
}

export function WithdrawContent({
  account,
  savedCount,
  providers,
  pending,
  confirmed,
  setConfirmed,
  onWithdraw,
}: Omit<Props, "userId"> & {
  pending: boolean;
  confirmed: boolean;
  setConfirmed: (checked: boolean) => void;
  onWithdraw: () => void;
}) {
  const router = useRouter();
  const ready = confirmed && !pending;
  return (
    <main className="px-5 pt-2 pb-32 md:mx-auto md:max-w-(--c-withdraw-page-width) md:px-0 md:pt-10 md:pb-20">
      <h2 className="text-headline-md md:hidden">탈퇴하면 이렇게 돼요</h2>
      <h1 className="hidden text-headline-display md:block">회원 탈퇴</h1>
      <p className="mt-2 mb-5 text-body-md text-on-surface-secondary">
        계정과 아래 정보가 바로 지워지고, 다시 살릴 수 없어요.
      </p>
      {/* 지워지는 것 목록: 맨 위 줄이 지워질 계정(이름·이메일), 아래로 저장한 항목과 로그인 연결 */}
      <div className="rounded-lg bg-surface-section px-5 py-1.5">
        {(account.name || account.email) && (
          <section aria-label="지워질 계정" className="border-b border-divider py-3.5">
            <AccountIdentity account={account} strong="text-body-lg-strong" circle="bg-surface" />
          </section>
        )}
        <dl>
          <div className="flex min-h-14 items-center justify-between gap-3">
            <dt className="text-body-lg">저장한 항목</dt>
            <dd className="text-body-md text-on-surface-muted">
              {savedCount === null ? "불러오지 못했어요" : savedCount > 0 ? `${savedCount}개 모두 지워져요` : "없어요"}
            </dd>
          </div>
          {providers.includes("kakao") && (
            <div className="flex min-h-14 items-center justify-between gap-3 border-t border-divider">
              <dt className="text-body-lg">카카오 로그인 연결</dt>
              <dd className="text-body-md text-on-surface-muted">끊어져요</dd>
            </div>
          )}
          {providers.includes("google") && (
            <div className="flex min-h-14 items-center justify-between gap-3 border-t border-divider">
              <dt className="text-body-lg">Google 로그인 정보</dt>
              <dd className="text-body-md text-on-surface-muted">유잼에서 지워져요</dd>
            </div>
          )}
        </dl>
      </div>
      {savedCount === null && (
        <p className="mt-4 flex flex-wrap items-center gap-x-2 text-body-sm text-on-surface-muted">
          <button
            type="button"
            onClick={() => router.refresh()}
            className="min-h-11 text-title-sm text-on-surface underline underline-offset-2"
          >
            다시 불러오기
          </button>
        </p>
      )}
      {/* 카카오 연결은 판의 줄 하나로 알린다. 구글 쪽 앱 연결은 유잼이 끊지 못해 이 안내만 따로 둔다 */}
      {providers.includes("google") && (
        <p className="mt-4 text-body-sm text-on-surface-muted">
          Google 계정의 연결된 앱 목록에서 유잼을 지우려면 Google 계정 설정에서 직접 지워 주세요.
        </p>
      )}
      <div className="mt-4 flex min-h-11 items-center gap-2.5">
        <Checkbox.Root
          id="withdraw-confirm"
          checked={confirmed}
          onCheckedChange={(v) => setConfirmed(v === true)}
          className="hit-area flex size-(--c-check-circle-size) flex-none items-center justify-center rounded-full border-2 border-on-surface-muted data-[state=checked]:border-selected data-[state=checked]:bg-selected data-[state=checked]:text-on-selected"
        >
          <Checkbox.Indicator>
            <CheckIcon size={14} strokeWidth={2.4} />
          </Checkbox.Indicator>
        </Checkbox.Root>
        <label htmlFor="withdraw-confirm" className="flex min-h-11 flex-1 cursor-pointer items-center text-body-md">
          위 내용을 확인했어요
        </label>
      </div>
      <div className="fixed inset-x-0 bottom-0 flex gap-2 bg-surface px-4 pt-4 pb-6 md:static md:mt-7 md:p-0">
        <button
          type="button"
          aria-disabled={pending}
          onClick={() => {
            if (pending) return;
            // 맨 위 뒤로와 같다: 앞 화면이 이 사이트면 돌아가고, 아니면 내 계정으로
            goBack(router, "/account");
          }}
          className="h-(--c-button-secondary-height) flex-1 rounded-full bg-surface-section text-title-md text-on-surface aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
        >
          취소
        </button>
        <button
          type="button"
          aria-disabled={!ready}
          onClick={onWithdraw}
          className="h-(--c-button-primary-height) flex-1 rounded-full bg-accent text-title-md text-on-accent aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
        >
          {pending ? "탈퇴하는 중…" : "탈퇴하기"}
        </button>
      </div>
    </main>
  );
}
