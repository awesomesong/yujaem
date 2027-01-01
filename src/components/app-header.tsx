"use client";

import Link from "next/link";
import { Dialog, Popover } from "radix-ui";
import { useState } from "react";
import type { AccountInfo } from "@/lib/account-info";
import { placeName, type Region, regionLabel, regionValues, type SearchRegion, type Sido } from "@/lib/regions";
import { useHydrated, useIsDesktop } from "@/lib/use-media-query";
import { AccountMenu } from "./account-menu";
import { ChevronDown, ChevronUp, PersonIcon } from "./icons";
import { Logo } from "./logo";
import { RegionPicker } from "./region-picker";
import { SaveHeart } from "./save-heart";

type Props = {
  region: SearchRegion;
  /** 전국을 맨 앞에 둔 시·도 목록(DB regions) */
  sidos: Sido[];
  onRegionChange: (region: Region) => void;
  /** 로그인한 사람의 이름·이메일. null이면 로그인 전 */
  account: AccountInfo | null;
  /** 로그인 전에 저장함 하트나 로그인 버튼을 누르면 */
  onRequestLogin: (reason: "saved-list" | "login") => void;
  onLogout: () => void;
  /** 회원 탈퇴를 만들 때 넘긴다. 없으면 계정 메뉴에 로그아웃만 */
  onWithdraw?: () => void;
  openPanel?: "region" | "account";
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
  openPanel,
  savedHref = "/saved",
  accountHref = "/account",
}: Props) {
  // 배치는 JS로 기기를 가리지 않고 CSS(md:)로만 나눈다. 서버가 그린 HTML이 휴대폰·PC 모두 처음부터 맞아
  // 하이드레이션 뒤에 버튼이 끼어들거나 '저장함'이 밀리지 않는다(예전 useIsDesktop은 서버·첫 그림이 휴대폰이라
  // PC에서 다시 그려지며 첫 클릭을 놓쳤다). 근거: https://react.dev/reference/react-dom/client/hydrateRoot
  // "the React tree you pass to hydrateRoot needs to produce the same output as it did on the server"
  // 로그인 전 버튼은 준비 전에 누르면 눌림이 사라지므로 지역 버튼처럼 준비될 때까지 누를 수 없게 둔다
  const hydrated = useHydrated();
  return (
    <header className="border-divider md:border-b">
      <div className="flex h-(--c-app-header-phone-height) items-center gap-1 pr-1.5 pl-4 md:mx-auto md:h-(--c-app-header-height) md:max-w-container md:gap-5 md:px-margin">
        <Link href="/" aria-label="유잼 홈" className="hit-area flex shrink-0">
          <Logo className="h-5.5 w-auto md:h-7.5" />
        </Link>
        <RegionButton
          key={regionValues(region)}
          region={region}
          sidos={sidos}
          onChange={onRegionChange}
          hydrated={hydrated}
          open={openPanel && openPanel === "region"}
        />
        <span className="flex-1" />
        {/* 휴대폰 아이콘 버튼은 40px로 그리고 누르는 영역은 44px(DESIGN.md AppHeader). 320px 폭에서도 넘치지 않게 */}
        {account ? (
          <Link
            href={savedHref}
            aria-label="저장함"
            className="hit-area flex size-10 shrink-0 items-center justify-center md:size-11"
          >
            <SaveHeart on />
          </Link>
        ) : (
          <button
            type="button"
            aria-label="저장함"
            disabled={!hydrated}
            onClick={() => onRequestLogin("saved-list")}
            className="hit-area flex size-10 shrink-0 items-center justify-center md:size-11"
          >
            <SaveHeart on />
          </button>
        )}
        {account ? (
          <>
            {/* 둘 다 그리고 CSS로 하나만 보인다. display:none은 접근성 트리에서도 빠진다 */}
            <Link
              href={accountHref}
              aria-label="내 계정"
              className="hit-area flex size-10 shrink-0 items-center justify-center md:hidden"
            >
              <PersonIcon />
            </Link>
            <div className="hidden md:block">
              <AccountMenu
                open={openPanel && openPanel === "account"}
                account={account}
                onLogout={onLogout}
                onWithdraw={onWithdraw}
              />
            </div>
          </>
        ) : (
          // 버튼 하나를 그리고 크기·글자만 CSS로: 휴대폰은 지역 버튼과 같은 34px 알약 label-xl, PC는 button-primary-sm
          <button
            type="button"
            disabled={!hydrated}
            onClick={() => onRequestLogin("login")}
            className="hit-area h-(--c-region-button-phone-height) shrink-0 rounded-full bg-accent px-(--c-region-button-phone-padding) text-label-xl whitespace-nowrap text-on-accent md:h-(--c-button-primary-sm-height) md:px-4.5 md:text-title-md"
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
  hydrated,
  open: controlledOpen,
}: {
  open?: boolean;
  region: SearchRegion;
  sidos: Sido[];
  onChange: (r: Region) => void;
  /** 준비 전에 누르면 판이 열리지 않고 눌림이 사라지므로, 준비될 때까지 누를 수 없게 둔다 */
  hydrated: boolean;
}) {
  const [isOpen, setOpen] = useState(false);
  const open = controlledOpen ?? isOpen;
  // 판(PC Popover·휴대폰 Dialog)만 JS로 고른다. 버튼의 모양·글은 아래처럼 CSS로 나눠 어느 쪽이든 같은 HTML이라
  // 배치에 영향이 없다. 누를 때 matchMedia로 고르는 대신 useIsDesktop을 남긴 까닭: 이 컴포넌트는 hydrated가
  // 바뀔 때 어차피 한 번 다시 그려지고(useSyncExternalStore는 서버 값과 다르면 하이드레이션 직후 한 번 더 그린다,
  // https://react.dev/reference/react/useSyncExternalStore#adding-support-for-server-rendering) desktop도 그때 같이
  // 바뀌어 다시 그리기가 늘지 않는다. Trigger를 그대로 쓰니 aria-haspopup·닫을 때 버튼으로 초점 돌려주기도 Radix가 맡는다
  const desktop = useIsDesktop();
  const confirm = (r: Region) => {
    onChange(r);
    setOpen(false);
  };
  const first = Array.isArray(region) ? region[0] : region;
  const summary =
    Array.isArray(region) && region.length > 1 ? `${placeName(first, sidos)} 외 ${region.length - 1}곳` : null;
  const trigger = (
    <button
      type="button"
      aria-expanded={open}
      disabled={!hydrated}
      className={`hit-area flex h-(--c-region-button-phone-height) min-w-0 items-center gap-1 rounded-full border px-(--c-region-button-phone-padding) text-label-xl text-on-surface md:h-(--c-region-button-height) md:gap-1.5 md:px-(--c-region-button-padding) md:text-title-md ${open && desktop ? "border-on-surface" : "border-divider"}`}
    >
      {/* 휴대폰 '마포구'·PC '서울 마포구'(DESIGN.md AppHeader). 둘 다 그리고 하나만 보인다(숨긴 쪽은 이름에서 빠짐).
          아주 좁은 화면에서 긴 이름이면 줄이지 않고 '…'로 자른다 */}
      <span className="truncate md:hidden">{summary ?? regionLabel(first, sidos, false)}</span>
      <span className="hidden truncate md:inline">{summary ?? regionLabel(first, sidos, true)}</span>
      <span className="flex shrink-0">{open && desktop ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</span>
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
