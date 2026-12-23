// 회원 탈퇴 화면(design/account-screens.md WithdrawPage, 시안 mockups/withdraw-and-legal/ 2번 A안 + 확인 체크).
// 로그인 전이면 피드로, 로그인 서버가 잠깐 응답하지 않으면 다시 시도 화면

import { EmptyState, emptyPrimary } from "@components/empty-state";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { accountInfo } from "@/lib/account-info";
import { WITHDRAW_LOAD_FAILED } from "@/lib/empty-copy";
import { signedInDb, userDb } from "@/lib/supabase/server";
import { withdrawPageGate } from "@/lib/withdraw";
import { PageHeader } from "../../page-header";
import { type ProviderKind, WithdrawScreen } from "./withdraw-parts";

export const metadata: Metadata = { title: "회원 탈퇴" };

const PROVIDERS: ProviderKind[] = ["kakao", "google"];

export default function WithdrawRoute() {
  return (
    <Suspense>
      <Withdraw />
    </Suspense>
  );
}

async function Withdraw() {
  const db = await userDb();
  const { data, error: authError } = await db.auth.getUser();
  // 로그인 서버의 일시 오류(네트워크·429·5xx)는 '로그인 안 함'이 아니다: 피드로 튕기지 않고 탈퇴 버튼 없이 다시 시도 화면.
  // 실행 단계(actions.ts withdraw)와 같은 기준 isAuthOutage. 세션이 없거나 무효면 지금처럼 피드로
  const gate = withdrawPageGate(data.user, authError);
  if (gate === "retry") {
    // 저장함 불러오기 실패와 같은 EmptyState·그림·설명·버튼, 제목만 탈퇴용(empty-copy.ts WITHDRAW_LOAD_FAILED). 다시 시도는 이 화면을 다시 연다
    return (
      <>
        <PageHeader />
        <main className="md:mx-auto md:max-w-container">
          <EmptyState
            {...WITHDRAW_LOAD_FAILED}
            titleAs="h1"
            primary={
              <Link href="/account/withdraw" className={`${emptyPrimary} content-center`}>
                {WITHDRAW_LOAD_FAILED.primary}
              </Link>
            }
          />
        </main>
      </>
    );
  }
  if (gate === "feed" || !data.user) redirect("/");
  const user = data.user;
  // 약관에 동의하지 않은 로그인은 다른 화면처럼 로그인 전으로 본다. 읽지 못하면 탈퇴를 막지 않는다
  if (!(await signedInDb().catch(() => true))) redirect("/");
  // 한 계정에 카카오·구글이 함께 연결될 수 있어 연결 정보 전체를 본다(처음 로그인한 회사는 app_metadata.provider)
  const linked = [...(user.identities ?? []).map((i) => i.provider), user.app_metadata.provider];
  const providers = PROVIDERS.filter((p) => linked.includes(p));
  // 개수를 못 읽으면(오류, 또는 오류 없이 개수가 비어 옴) 0개로 보이지 않고 '불러오지 못했어요'. 탈퇴는 막지 않는다
  const { count, error } = await db.from("saves").select("item_id", { count: "exact", head: true });
  return (
    <>
      <div className="hidden md:block">
        <PageHeader />
      </div>
      {/* 지워질 계정을 이름·이메일로 보여, 다른 탭에서 계정이 바뀌었어도 어느 계정인지 보고 확인하게 한다 */}
      <WithdrawScreen
        userId={user.id}
        account={accountInfo(user)}
        savedCount={error ? null : count}
        providers={providers}
      />
    </>
  );
}
