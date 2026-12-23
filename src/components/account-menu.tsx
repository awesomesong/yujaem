"use client";

import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import type { AccountInfo } from "@/lib/account-info";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, PersonIcon } from "./icons";

/** onWithdraw가 없으면 회원 탈퇴 줄을 그리지 않는다(컴포넌트 견본 등) */
type Actions = { onLogout: () => void; onWithdraw?: () => void };

/**
 * 왼쪽 40px 원 안 사람 아이콘 + 이름과 이메일. 받지 못한 것은 빼고, 둘 다 없으면 부르는 쪽이 그리지 않는다.
 * 내 계정·PC 메뉴·탈퇴 화면이 같은 모양을 쓴다(design/account-screens.md AccountMenu). circle은 놓이는 바탕과 다른 원 색
 */
export function AccountIdentity({
  account,
  strong,
  circle,
}: {
  account: AccountInfo;
  strong: string;
  circle: "bg-surface" | "bg-surface-section";
}) {
  const { name, email } = account;
  return (
    <span className="flex items-center gap-3">
      <span
        aria-hidden
        className={`flex size-10 flex-none items-center justify-center rounded-full text-on-surface-secondary ${circle}`}
      >
        <PersonIcon />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        {name && <span className={`wrap-anywhere text-on-surface ${strong}`}>{name}</span>}
        {email && <span className="break-all text-body-sm text-on-surface-muted">{email}</span>}
      </span>
    </span>
  );
}

/** 휴대폰 내 계정 맨 아래 문서 링크 줄. 개인정보 처리방침은 굵게(design/account-screens.md AccountMenu) */
function LegalLinks({ className }: { className: string }) {
  return (
    <nav
      aria-label="약관"
      className={`flex gap-4 border-t border-divider text-label-sm text-on-surface-muted ${className}`}
    >
      <Link href="/terms" className="flex min-h-11 min-w-11 items-center">
        이용약관
      </Link>
      <Link href="/privacy" className="flex min-h-11 min-w-11 items-center font-bold text-on-surface-secondary">
        개인정보 처리방침
      </Link>
    </nav>
  );
}

/** PC: 머리줄 계정 버튼(테두리 알약)과 그 아래 메뉴. 로그아웃·회원 탈퇴는 부모가 ConfirmDialog로 받는다 */
export function AccountMenu({
  account,
  onLogout,
  onWithdraw,
  open,
  onOpenChange,
}: Actions & {
  account: AccountInfo;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <DropdownMenu.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <DropdownMenu.Trigger
        aria-label="내 계정"
        className="group hit-area flex h-10 items-center gap-1 rounded-full border border-divider pr-3 pl-2 text-on-surface data-[state=open]:border-on-surface"
      >
        <PersonIcon />
        <ChevronDown size={14} className="group-data-[state=open]:hidden" />
        <ChevronUp size={14} className="hidden group-data-[state=open]:block" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          // 버튼은 PC에서만 보인다(app-header.tsx). 메뉴는 body에 붙어 따로 숨겨야 창을 줄일 때 혼자 남지 않는다
          className="z-40 w-(--c-account-menu-width) max-md:hidden rounded-lg border border-divider bg-surface p-(--c-account-menu-padding)"
        >
          {(account.name || account.email) && (
            <DropdownMenu.Label className="mb-1.5 border-b border-divider px-3 pt-3 pb-3.5">
              <AccountIdentity account={account} strong="text-title-md" circle="bg-surface-section" />
            </DropdownMenu.Label>
          )}
          <DropdownMenu.Item
            onSelect={onLogout}
            className="flex h-11 items-center rounded-md px-3 text-body-md text-on-surface outline-none data-highlighted:bg-surface-section"
          >
            로그아웃
          </DropdownMenu.Item>
          {onWithdraw && (
            <DropdownMenu.Item
              onSelect={onWithdraw}
              className="flex h-11 items-center rounded-md px-3 text-body-md text-on-surface-muted outline-none data-highlighted:bg-surface-section"
            >
              회원 탈퇴
            </DropdownMenu.Item>
          )}
          {/* 메뉴 안 링크도 화살표 키로 닿게 메뉴 항목으로 둔다 */}
          <div className="mt-1.5 flex gap-4 border-t border-divider px-3 text-label-sm text-on-surface-muted">
            <DropdownMenu.Item
              asChild
              className="flex min-h-11 min-w-11 items-center outline-none data-highlighted:underline"
            >
              <Link href="/terms">이용약관</Link>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              asChild
              className="flex min-h-11 min-w-11 items-center font-bold text-on-surface-secondary outline-none data-highlighted:underline"
            >
              <Link href="/privacy">개인정보 처리방침</Link>
            </DropdownMenu.Item>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** 휴대폰: 내 계정 화면 */
export function AccountPage({
  account,
  savedCount,
  onBack,
  onLogout,
  onWithdraw,
}: Actions & { account: AccountInfo; savedCount: number; onBack: () => void }) {
  const row = "flex h-14 w-full items-center justify-between px-9 text-left text-body-lg";
  return (
    <div className="bg-surface">
      <header className="flex h-(--c-app-header-phone-height) items-center">
        <button
          type="button"
          aria-label="뒤로"
          onClick={onBack}
          className="-ml-px flex size-11 items-center justify-center"
        >
          <ChevronLeft />
        </button>
        <h1 className="-ml-[7px] text-body-lg-strong">내 계정</h1>
      </header>
      <main>
        {(account.name || account.email) && (
          <div className="mx-4 mt-2 mb-3 rounded-lg bg-surface-section p-5">
            <AccountIdentity account={account} strong="text-body-lg-strong" circle="bg-surface" />
          </div>
        )}
        <p className={`${row} text-on-surface`}>
          저장한 항목 <span className="text-on-surface-muted">{savedCount}개</span>
        </p>
        <button type="button" onClick={onLogout} className={`${row} text-on-surface`}>
          로그아웃
          <ChevronRight size={20} className="-mr-1.5 text-on-surface-muted" />
        </button>
        {onWithdraw && (
          <button type="button" onClick={onWithdraw} className={`${row} text-on-surface-muted`}>
            회원 탈퇴
            <ChevronRight size={20} className="-mr-1.5" />
          </button>
        )}
        <LegalLinks className="mt-4 px-9 py-2" />
      </main>
    </div>
  );
}
