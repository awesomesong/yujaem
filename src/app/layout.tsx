import { SavesProvider } from "@components/saves-provider";
import { ToastProvider } from "@components/toast";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { loadSession } from "@/lib/saves-db";
import "./globals.css";

const pretendard = localFont({
  src: "../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

export const metadata: Metadata = {
  title: "유잼",
  description: "한국에서 하루하루 재미있게 살아보자!",
};

export const viewport: Viewport = { themeColor: "#FFFFFF" }; // DESIGN.md colors.surface

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${pretendard.variable} font-sans antialiased`}>
      <body>
        <ToastProvider>
          {/* 세션은 기다리지 않고 프로미스로 넘긴다. 하트·머리줄이 Suspense 안에서 푼다 */}
          <SavesProvider session={loadSession().catch(() => null)}>{children}</SavesProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
