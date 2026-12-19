"use client";

import Link from "next/link";
import { Dialog, Popover } from "radix-ui";
import { useState } from "react";
import type { AccountInfo } from "@/lib/account-info";
import { type Region, regionLabel, type Sido } from "@/lib/regions";
import { useHydrated, useIsDesktop } from "@/lib/use-media-query";
import { AccountMenu } from "./account-menu";
import { ChevronDown, ChevronUp, PersonIcon } from "./icons";
import { Logo } from "./logo";
import { RegionPicker } from "./region-picker";
import { SaveHeart } from "./save-heart";

type Props = {
  region: Region;
  /** 전국을 맨 앞에 둔 시·도 목록(DB regions) */
  sidos: Sido[];
  onRegionChange: (region: Region) => void;
  /** 로그인한 사람의 이름·이메일. null이면 로그인 전 */
  account: AccountInfo | null;
  /** 로그인 전에 저장함 하트나 PC 로그인 버튼을 누르면 */
  onRequestLogin: (reason: "saved-list" | "login") => void;
  onLogout: () => void;
  /** 회원 탈퇴를 만들 때 넘긴다. 없으면 계정 메뉴에 로그아웃만 */
  onWithdraw?: () => void;
  savedHref?: string;
  accountHref?: string;
};

/** 로고, 지역 버튼, 저장함, 로그인(로그인 뒤에는 계정 버튼) */
export function AppHeader({
  region,
  sidos,
  onRegionChange,
  account,
  onRequestLogin,
  onLogout,
  onWithdraw,
  savedHref = "/saved",
  accountHref = "/account",
}: Props) {
  const desktop = useIsDesktop();
  return (
    <header className="border-divider md:border-b">
      <div className="flex h-(--c-app-header-phone-height) items-center gap-1.5 pr-1.5 pl-4 md:mx-auto md:h-(--c-app-header-height) md:max-w-container md:gap-5 md:px-margin">
        <Link href="/" aria-label="유잼 홈" className="hit-area flex">
          <Logo className="h-5.5 w-auto md:h-7.5" />
        </Link>
        <RegionButton region={region} sidos={sidos} onChange={onRegionChange} desktop={desktop} />
        <span className="flex-1" />
        {account ? (
          <Link href={savedHref} aria-label="저장함" className="flex size-11 items-center justify-center">
            <SaveHeart on />
          </Link>
        ) : (
          <button
            type="button"
            aria-label="저장함"
            onClick={() => onRequestLogin("saved-list")}
            className="flex size-11 items-center justify-center"
          >
            <SaveHeart on />
          </button>
        )}
        {account && !desktop && (
          <Link href={accountHref} aria-label="내 계정" className="flex size-11 items-center justify-center">
            <PersonIcon />
          </Link>
        )}
        {account && desktop && <AccountMenu account={account} onLogout={onLogout} onWithdraw={onWithdraw} />}
        {!account && desktop && (
          <button
            type="button"
            onClick={() => onRequestLogin("login")}
            className="hit-area h-(--c-button-primary-sm-height) rounded-full bg-accent px-4.5 text-title-md text-on-accent"
          >
            로그인
          </button>
        )}
      </div>
    </header>
  );
}

function RegionButton({
  region,
  sidos,
  onChange,
  desktop,
}: {
  region: Region;
  sidos: Sido[];
  onChange: (r: Region) => void;
  desktop: boolean;
}) {
  const [open, setOpen] = useState(false);
  // 준비 전에 누르면 판이 열리지 않고 눌림이 사라지므로, 준비될 때까지 누를 수 없게 둔다
  const hydrated = useHydrated();
  const confirm = (r: Region) => {
    onChange(r);
    setOpen(false);
  };
  const trigger = (
    <button
      type="button"
      aria-expanded={open}
      disabled={!hydrated}
      className={`hit-area flex h-(--c-region-button-phone-height) items-center gap-1 rounded-full border px-(--c-region-button-phone-padding) text-label-xl text-on-surface md:h-(--c-region-button-height) md:gap-1.5 md:px-(--c-region-button-padding) md:text-title-md ${open && desktop ? "border-on-surface" : "border-divider"}`}
    >
      {regionLabel(region, sidos, desktop)}
      {open && desktop ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
    </button>
  );

  if (desktop) {
    return (
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>{trigger}</Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={8}
            // 화면 끝에 붙지 않게 8px 띄운다(768px에서 오른쪽 끝에 딱 붙었다)
            collisionPadding={8}
            className="z-40"
            aria-label="지역 고르기"
          >
            <RegionPicker
              variant="pc"
              value={region}
              sidos={sidos}
              onConfirm={confirm}
              onClose={() => setOpen(false)}
            />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );
  }
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content className="fixed inset-0 z-50" aria-describedby={undefined}>
          <Dialog.Title className="sr-only">지역 고르기</Dialog.Title>
          <RegionPicker
            variant="phone"
            value={region}
            sidos={sidos}
            onConfirm={confirm}
            onClose={() => setOpen(false)}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
