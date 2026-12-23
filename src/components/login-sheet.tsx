"use client";

import Image from "next/image";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { category } from "@/lib/categories";
import { type FeedItem, PHOTO_FIT } from "@/lib/item";
import type { LoginFailure } from "@/lib/login-notices";
import { FeedCardTextCover } from "./feed-card-text-cover";
import { CloseIcon } from "./icons";
import { type Provider, SocialSymbol } from "./social-symbol";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLogin: (provider: Provider) => void;
  /** 저장 하트로 열었을 때 저장하려던 항목. 로그인이 끝나면 부모가 저장한다 */
  pendingItem?: FeedItem | null;
  /** 무엇을 눌러 열었나: 저장 하트, 머리줄 저장함 하트, PC 로그인 버튼 */
  reason?: LoginReason;
  /** 로그인하지 못하고 다시 열렸을 때 그 이유 */
  failure?: LoginFailure;
};

export type LoginReason = "save" | "saved-list" | "login";

const TITLE: Record<LoginReason, string> = {
  save: "로그인하고 저장해요",
  "saved-list": "로그인하고 저장함 보기",
  login: "로그인",
};

const FAILURE: Record<LoginFailure, string> = {
  cancelled: "로그인을 취소했어요",
  failed: "로그인하지 못했어요. 다시 시도해 주세요",
  "terms-changed": "약관이 바뀌었어요. 다시 확인해 주세요",
};

const BUTTONS: { provider: Provider; label: string; className: string }[] = [
  {
    provider: "kakao",
    label: "카카오 로그인",
    className: "bg-[#FEE500] text-black/85",
  },
  {
    provider: "google",
    label: "Google 계정으로 로그인",
    className: "border border-[#747775] bg-surface text-[#1F1F1F]",
  },
];

/** 휴대폰은 아래에서 올라오는 판, PC는 가운데 창. 버튼 색과 문구는 회사 가이드 그대로(design/account-screens.md LoginSheet) */
export function LoginSheet({ open, onOpenChange, onLogin, pendingItem, reason = "save", failure }: Props) {
  return (
    <SheetFrame
      open={open}
      onOpenChange={onOpenChange}
      title={TITLE[reason]}
      description="저장한 항목은 휴대폰에서도 PC에서도 볼 수 있어요"
      pendingItem={pendingItem}
      pendingNote="로그인하면 바로 저장돼요"
      failure={failure}
      note="만 14세 이상만 로그인할 수 있어요"
    >
      <div className="flex flex-col gap-2.5">
        {BUTTONS.map((b) => (
          <button
            key={b.provider}
            type="button"
            onClick={() => onLogin(b.provider)}
            className={`relative flex h-(--c-login-social-button-height) w-full items-center justify-center rounded-social text-title-md ${b.className}`}
          >
            <span className="absolute left-4.5 flex">
              <SocialSymbol provider={b.provider} size={20} />
            </span>
            {b.label}
          </button>
        ))}
      </div>
    </SheetFrame>
  );
}

/** 로그인 창과 동의 창(consent-sheet.tsx)이 함께 쓰는 틀: 닫기·제목·설명·저장하려던 항목·이유 줄·아래 안내 두 줄 */
export function SheetFrame({
  open,
  onOpenChange,
  title,
  description,
  pendingItem,
  pendingNote,
  failure,
  note,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  pendingItem?: FeedItem | null;
  /** 저장하려던 항목 아래 셋째 줄 */
  pendingNote: string;
  failure?: LoginFailure;
  /** 아래 안내 첫 줄. 둘째 줄은 개인정보 처리방침 안내 */
  note: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim" />
        {/* 낮은 화면은 창 안에서 세로로 스크롤된다. 안의 요소는 모두 창 폭 안에 들어가게 둔다(음수 여백·고정 폭 없음, 긴 글은 줄바꿈) */}
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-dvh overflow-y-auto overscroll-contain rounded-t-lg bg-surface px-5 pt-2 pb-8 wrap-break-word md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:max-h-[calc(100dvh-var(--spacing-xxl))] md:w-(--c-login-sheet-width) md:max-w-[calc(100vw-var(--spacing-xl))] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-lg md:px-7 md:pt-3">
          {/* 닫기는 자리(44px 줄)만 두고 버튼은 창 모서리에 붙인다. 음수 여백으로 밀어내면 스크롤 창에서 가로로 넘칠 수 있다 */}
          <div className="h-11">
            <Dialog.Close
              aria-label="닫기"
              className="absolute top-2 right-2 flex size-11 items-center justify-center md:top-3 md:right-2.5"
            >
              <CloseIcon />
            </Dialog.Close>
          </div>
          <Dialog.Title className="text-headline-md">{title}</Dialog.Title>
          <Dialog.Description className="mt-2 mb-6 text-body-md text-on-surface-secondary">
            {description}
          </Dialog.Description>
          {pendingItem && <PendingItem item={pendingItem} note={pendingNote} />}
          {failure && (
            <p role="alert" className="mb-3 text-title-md text-on-surface">
              {FAILURE[failure]}
            </p>
          )}
          {children}
          <div className="mt-3.5 flex flex-col gap-1 text-center text-label-sm text-on-surface-muted">
            <p>{note}</p>
            <p>
              개인정보 처리 방법은{" "}
              <Link
                href="/privacy"
                target="_blank"
                rel="noopener"
                className="text-label-md text-on-surface-secondary underline underline-offset-2"
              >
                개인정보 처리방침
              </Link>
              에서 확인할 수 있어요
            </p>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PendingItem({ item, note }: { item: FeedItem; note: string }) {
  const c = category(item.category);
  return (
    <div className="-mt-2 mb-5 flex items-center gap-3 rounded-lg bg-surface-section p-2.5">
      <div className="relative aspect-[2/3] w-10 flex-none overflow-hidden rounded-md">
        {item.imageUrl ? (
          <Image src={item.imageUrl} unoptimized alt="" fill sizes="40px" className={PHOTO_FIT} />
        ) : (
          <FeedCardTextCover slug={item.category} title={item.title} />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className={`text-label-md ${c.ink}`}>{c.name}</span>
        <span className="truncate text-label-xl">{item.title}</span>
        <span className="text-label-sm text-on-surface-secondary">{note}</span>
      </div>
    </div>
  );
}
