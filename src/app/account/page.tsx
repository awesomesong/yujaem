// 휴대폰 내 계정(시안 캔버스 Logout-A-Account, design/account-screens.md AccountMenu). 로그인 전이면 피드로

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentUser } from "@/lib/supabase/server";
import { Account } from "./account-parts";

export const metadata: Metadata = { title: "내 계정" };

export default function AccountRoute() {
  return (
    <Suspense>
      <AccountGate />
    </Suspense>
  );
}

async function AccountGate() {
  if (!(await currentUser())) redirect("/");
  return <Account />;
}
