"use client";

import { AccountPage } from "@components/account-menu";
import { useSaves } from "@components/saves-provider";
import { useRouter } from "next/navigation";

export function Account() {
  const router = useRouter();
  const saves = useSaves();
  if (!saves.provider) return null;
  return (
    <AccountPage
      provider={saves.provider}
      savedCount={saves.savedCount}
      onBack={() => router.back()}
      onLogout={saves.requestLogout}
    />
  );
}
