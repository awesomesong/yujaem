"use client";

import { AccountPage } from "@components/account-menu";
import { useSaves } from "@components/saves-provider";
import { useRouter } from "next/navigation";
import { goBack } from "@/lib/go-back";

export function Account() {
  const router = useRouter();
  const saves = useSaves();
  if (!saves.account) return null;
  return (
    <AccountPage
      account={saves.account}
      savedCount={saves.savedCount}
      onBack={() => goBack(router, "/")} // 주소로 바로 들어왔으면 피드로
      onLogout={saves.requestLogout}
      onWithdraw={() => router.push("/account/withdraw")}
    />
  );
}
