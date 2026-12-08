"use client";

import { DropdownMenu } from "radix-ui";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, PersonIcon } from "./icons";
import { PROVIDER_NAME, type Provider, ProviderBadge } from "./social-symbol";

/** onWithdraw가 없으면 회원 탈퇴 줄을 그리지 않는다(탈퇴는 나중에, QUESTIONS.md H) */
type Actions = { onLogout: () => void; onWithdraw?: () => void };

/** PC: 머리줄 계정 버튼(테두리 알약)과 그 아래 메뉴. 로그아웃·회원 탈퇴는 부모가 ConfirmDialog로 받는다 */
export function AccountMenu({
  provider,
  onLogout,
  onWithdraw,
  open,
  onOpenChange,
}: Actions & {
  provider: Provider;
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
          className="z-40 w-(--c-account-menu-width) rounded-lg border border-divider bg-surface p-(--c-account-menu-padding)"
        >
          <DropdownMenu.Label className="mb-1.5 flex items-center gap-2.5 border-b border-divider px-3 pt-3 pb-3.5 text-title-md">
            <ProviderBadge provider={provider} size="sm" />
            {PROVIDER_NAME[provider]}로 로그인했어요
          </DropdownMenu.Label>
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
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** 휴대폰: 내 계정 화면 */
export function AccountPage({
  provider,
  savedCount,
  onBack,
  onLogout,
  onWithdraw,
}: Actions & { provider: Provider; savedCount: number; onBack: () => void }) {
  const row = "flex h-14 w-full items-center justify-between px-5 text-left text-body-lg";
  return (
    <div className="bg-surface">
      <header className="flex h-(--c-app-header-phone-height) items-center gap-0.5 px-1.5">
        <button type="button" aria-label="뒤로" onClick={onBack} className="flex size-11 items-center justify-center">
          <ChevronLeft />
        </button>
        <h1 className="text-body-lg-strong">내 계정</h1>
      </header>
      <main>
        <div className="mx-4 mt-2 mb-4 flex items-center gap-3.5 rounded-lg bg-surface-section p-5">
          <ProviderBadge provider={provider} size="md" />
          <span className="flex flex-col gap-0.5">
            <span className="text-body-lg-strong">{PROVIDER_NAME[provider]}로 로그인했어요</span>
            <span className="text-body-sm text-on-surface-muted">저장한 항목 {savedCount}개</span>
          </span>
        </div>
        <button type="button" onClick={onLogout} className={`${row} text-on-surface`}>
          로그아웃
          <ChevronRight size={20} className="text-on-surface-muted" />
        </button>
        {onWithdraw && (
          <button type="button" onClick={onWithdraw} className={`${row} text-on-surface-muted`}>
            회원 탈퇴
            <ChevronRight size={20} />
          </button>
        )}
      </main>
    </div>
  );
}
