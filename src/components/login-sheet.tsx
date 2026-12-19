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

/** 휴대폰은 아래에서 올라오는 판, PC는 가운데 창. 버튼 색과 문구는 회사 가이드 그대로 */
export function LoginSheet({ open, onOpenChange, onLogin, pendingItem, reason = "save", failure }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 overscroll-contain rounded-t-lg bg-surface px-5 pt-2 pb-8 md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-(--c-login-sheet-width) md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-lg md:px-7 md:pt-3">
          <div className="-mr-3 flex justify-end md:-mr-4.5">
            <Dialog.Close aria-label="닫기" className="flex size-11 items-center justify-center">
              <CloseIcon />
            </Dialog.Close>
          </div>
          <Dialog.Title className="text-headline-md">{TITLE[reason]}</Dialog.Title>
          <Dialog.Description className="mt-2 mb-6 text-body-md text-on-surface-secondary">
            저장한 항목은 휴대폰에서도 PC에서도 볼 수 있어요
          </Dialog.Description>
          {pendingItem && <PendingItem item={pendingItem} />}
          {failure && (
            <p role="alert" className="mb-3 text-title-md text-on-surface">
              {FAILURE[failure]}
            </p>
          )}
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
          <p className="mt-3.5 text-center text-label-sm text-on-surface-muted">
            계속하면{" "}
            <Link href="/terms" className="text-label-md text-on-surface-secondary underline-offset-2 hover:underline">
              이용약관
            </Link>
            과{" "}
            <Link
              href="/privacy"
              className="text-label-md text-on-surface-secondary underline-offset-2 hover:underline"
            >
              개인정보처리방침
            </Link>
            에 동의하게 돼요
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PendingItem({ item }: { item: FeedItem }) {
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
        <span className="text-label-sm text-on-surface-secondary">로그인하면 바로 저장돼요</span>
      </div>
    </div>
  );
}
