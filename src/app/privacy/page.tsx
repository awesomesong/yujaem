// 개인정보 처리방침(spec.md 만드는 순서 11, design/account-screens.md LegalPage). 원본 docs/legal/privacy.md
import type { Metadata } from "next";
import { PRIVACY } from "@/lib/legal-docs";
import { LegalPage } from "../legal-parts";

export const metadata: Metadata = { title: "개인정보 처리방침", description: "유잼 개인정보 처리방침" };

export default function PrivacyRoute() {
  return <LegalPage doc={PRIVACY} kind="privacy" />;
}
