import { SavesProvider } from "@components/saves-provider";
import { ToastProvider } from "@components/toast";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { TERMS_VERSION } from "@/lib/legal-docs";
import { loadSession } from "@/lib/saves-db";
import { OPEN_GRAPH_BASE, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const pretendard = localFont({
  src: "../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

// 검색 결과·공유 미리보기의 소개 문장(사용자 결정)
const DESCRIPTION =
  "힘든 시기를 보내는 20~30대 청년이 한국에서 무료로 행복한 하루를 보낼 수 있도록, 무료 전시·공연·책·교육 정보를 지역별로 모았어요. 오늘 하루, 유잼에서 즐겁게 보내세요.";

export const metadata: Metadata = {
  // 공유 미리보기 사진 같은 상대 주소를 대표 주소로 바꾼다
  metadataBase: new URL(SITE_URL),
  // 화면마다 "저장함 · 유잼"처럼 다른 탭 제목(WCAG 2.4.2). 첫 화면은 "유잼"
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: DESCRIPTION,
  // 공유 사진은 파일 규칙(src/app/opengraph-image.png, 시안 docs/design/mockups/share-and-icons.html 나안)
  openGraph: { ...OPEN_GRAPH_BASE, title: SITE_NAME, description: DESCRIPTION },
  twitter: { card: "summary_large_image" },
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
