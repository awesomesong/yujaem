"use client";

import { DropdownMenu } from "radix-ui";
import type { AccountInfo } from "@/lib/account-info";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, PersonIcon } from "./icons";

/** onWithdraw가 없으면 회원 탈퇴 줄을 그리지 않는다(탈퇴는 나중에, QUESTIONS.md H) */
type Actions = { onLogout: () => void; onWithdraw?: () => void };

/** 이름과 이메일. 받지 못한 것은 빼고, 둘 다 없으면 그리지 않는다 */
function Identity({ account, strong }: { account: AccountInfo; strong: string }) {
  const { name, email } = account;
  return (
    <>
      {name && <span className={`wrap-anywhere text-on-surface ${strong}`}>{name}</span>}
      {email && <span className="break-all text-body-sm text-on-surface-muted">{email}</span>}
    </>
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
          className="z-40 w-(--c-account-menu-width) rounded-lg border border-divider bg-surface p-(--c-account-menu-padding)"
        >
          {(account.name || account.email) && (
            <DropdownMenu.Label className="mb-1.5 flex flex-col gap-0.5 border-b border-divider px-3 pt-3 pb-3.5">
              <Identity account={account} strong="text-title-md" />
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
          <div className="mx-4 mt-2 mb-3 flex flex-col gap-0.5 rounded-lg bg-surface-section p-5">
            <Identity account={account} strong="text-body-lg-strong" />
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
      </main>
    </div>
  );
}
