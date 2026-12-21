import { SavesProvider } from "@components/saves-provider";
import { ToastProvider } from "@components/toast";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { TERMS_VERSION } from "@/lib/legal-docs";
import { loadSession } from "@/lib/saves-db";
import "./globals.css";

const pretendard = localFont({
  src: "../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

export const metadata: Metadata = {
  // 화면마다 "저장함 · 유잼"처럼 다른 탭 제목(WCAG 2.4.2). 첫 화면은 "유잼"
  title: { default: "유잼", template: "%s · 유잼" },
  description: "한국에서 하루하루 재미있게 살아보자!",
};

export const viewport: Viewport = { themeColor: "#FFFFFF" }; // DESIGN.md colors.surface

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${pretendard.variable} font-sans antialiased`}>
      <body>
        <ToastProvider>
          {/* 세션은 기다리지 않고 프로미스로 넘긴다. 하트·머리줄이 Suspense 안에서 푼다 */}
          {/* 로그인 창이 보여 준 약관 판을 동의와 함께 보낸다(signIn): 약관 원문은 서버에만 두고 판(시행일)만 넘긴다 */}
          <SavesProvider session={loadSession().catch(() => null)} termsVersion={TERMS_VERSION}>
            {children}
          </SavesProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
