// 소셜 로그인 회사 심볼. 색은 각 회사 가이드 그대로이고 이 심볼·소셜 버튼에만 쓴다(DESIGN.md LoginSheet)
export type Provider = "kakao" | "naver" | "google";

export const PROVIDER_NAME: Record<Provider, string> = {
  kakao: "카카오",
  naver: "네이버",
  google: "구글",
};

export function SocialSymbol({ provider, size = 18 }: { provider: Provider; size?: number }) {
  if (provider === "kakao") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="#000" aria-hidden="true">
        <path d="M12 3.5C6.75 3.5 2.5 6.86 2.5 11c0 2.66 1.76 5 4.4 6.33l-.9 3.32c-.08.3.26.54.52.37l3.97-2.62c.5.06 1 .1 1.51.1 5.25 0 9.5-3.36 9.5-7.5S17.25 3.5 12 3.5z" />
      </svg>
    );
  }
  if (provider === "naver") {
    return (
      <svg width={size - 2} height={size - 2} viewBox="0 0 16 16" fill="#fff" aria-hidden="true">
        <path d="M10.85 8.56 4.97 0H0v16h5.15V7.44L11.03 16H16V0h-5.15z" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** 심볼을 회사 색 칸에 담는다(계정 화면·메뉴) */
export function ProviderBadge({ provider, size }: { provider: Provider; size: "sm" | "md" }) {
  const box = size === "md" ? "size-11 rounded-social" : "size-8 rounded-md";
  const bg = {
    kakao: "bg-[#FEE500]",
    naver: "bg-[#03C75A]",
    google: "border border-[#747775] bg-surface",
  }[provider];
  return (
    <span className={`flex flex-none items-center justify-center ${box} ${bg}`}>
      <SocialSymbol provider={provider} size={size === "md" ? 20 : 16} />
    </span>
  );
}
