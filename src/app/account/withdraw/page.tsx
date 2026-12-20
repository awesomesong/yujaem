// 회원 탈퇴 화면(design/account-screens.md WithdrawPage, 시안 mockups/withdraw-and-legal/ 2번 A안 + 확인 체크). 로그인 전이면 피드로

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { accountInfo } from "@/lib/account-info";
import { userDb } from "@/lib/supabase/server";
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
  const { data } = await db.auth.getUser();
  if (!data.user) redirect("/");
  const user = data.user;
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
