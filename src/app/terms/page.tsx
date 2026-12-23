// 이용약관(spec.md 만드는 순서 11, design/account-screens.md LegalPage). 원본 docs/legal/terms.md
import type { Metadata } from "next";
import { TERMS } from "@/lib/legal-docs";
import { LegalPage } from "../legal-parts";

export const metadata: Metadata = { title: "이용약관", description: "유잼 이용약관" };

export default function TermsRoute() {
  return <LegalPage doc={TERMS} kind="terms" />;
}
