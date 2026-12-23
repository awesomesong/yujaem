"use client";

import Link from "next/link";
import { Checkbox } from "radix-ui";
import { useState } from "react";
import type { FeedItem } from "@/lib/item";
import type { LoginFailure } from "@/lib/login-notices";
import { CheckIcon, ChevronRight } from "./icons";
import { SheetFrame } from "./login-sheet";

type Props = {
  open: boolean;
  /** 닫으면 가입하지 않은 것으로 보고 부모가 계정을 지운다(auth/actions.ts leave) */
  onOpenChange: (open: boolean) => void;
  /** 두 줄을 다 고른 뒤에만 부른다 */
  onJoin: () => void;
  pendingItem?: FeedItem | null;
  /** 창을 연 뒤 약관이 바뀌었거나(terms-changed) 요청이 닿지 않았을 때(failed) */
  failure?: LoginFailure;
  /** 보여 준 약관 판. 바뀌면 동의 판을 새로 그려 체크를 푼다 */
  termsVersion: string;
  /** 가입하는 중에는 버튼이 두 번 눌리지 않게 */
  pending: boolean;
};

/** 소셜 로그인 뒤 가입 전(동의 기록 없음)인 사람에게 한 번만 여는 약관 동의 창. 틀은 로그인 창과 같다(login-sheet.tsx SheetFrame) */
export function ConsentSheet({ open, onOpenChange, onJoin, pendingItem, failure, termsVersion, pending }: Props) {
  return (
    <SheetFrame
      open={open}
      onOpenChange={onOpenChange}
      title="약관에 동의하면 바로 시작해요"
      description="처음 한 번만 확인해요"
      pendingItem={pendingItem}
      pendingNote="동의하면 바로 저장돼요"
      failure={failure}
      note="동의하지 않고 닫으면 가입되지 않고, 받은 정보는 지워져요"
    >
      <ConsentPanel key={termsVersion} onJoin={onJoin} pending={pending} />
    </SheetFrame>
  );
}

/**
 * 동의 판과 시작 버튼. 창을 닫으면 Dialog.Content와 함께 사라지므로 열 때마다 빈 칸으로 시작한다.
 * 두 줄을 다 고르기 전에는 버튼이 흐리고 눌러도 가입하지 않는다(서버 join도 지금 약관 판이 아니면 기록하지 않음)
 */
function ConsentPanel({ onJoin, pending }: { onJoin: () => void; pending: boolean }) {
  const [age, setAge] = useState(false);
  const [terms, setTerms] = useState(false);
  const all = age && terms;
  const ready = all && !pending;
  return (
    <>
      <div className="mb-4 rounded-lg bg-surface-section px-(--c-consent-panel-padding) py-1">
        <ConsentRow
          id="consent-all"
          strong
          checked={all}
          onChange={(v) => {
            setAge(v);
            setTerms(v);
          }}
        >
          모두 동의합니다
        </ConsentRow>
        <div className="my-1 h-px bg-divider" />
        <ConsentRow id="consent-age" checked={age} onChange={setAge}>
          만 14세 이상입니다
        </ConsentRow>
        <ConsentRow
          id="consent-terms"
          checked={terms}
          onChange={setTerms}
          more={
            <Link
              href="/terms"
              target="_blank"
              rel="noopener"
              aria-label="이용약관 보기"
              className="ml-auto flex min-h-11 flex-none items-center text-label-lg text-on-surface-secondary"
            >
              보기
              <ChevronRight size={16} />
            </Link>
          }
        >
          이용약관에 동의합니다
        </ConsentRow>
      </div>
      <button
        type="button"
        aria-disabled={!ready}
        onClick={() => ready && onJoin()}
        className="h-(--c-button-primary-height) w-full rounded-full bg-accent text-title-md text-on-accent aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
      >
        동의하고 시작하기
      </button>
    </>
  );
}

/** 체크 한 줄(44px). '모두 동의'는 체크 원, 아래 줄은 체크 표시만 */
function ConsentRow({
  id,
  checked,
  onChange,
  strong = false,
  more,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  strong?: boolean;
  more?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-11 items-center gap-2.5">
      <Checkbox.Root
        id={id}
        checked={checked}
        onCheckedChange={(v) => onChange(v === true)}
        className={
          strong
            ? "hit-area flex size-(--c-check-circle-size) flex-none items-center justify-center rounded-full border-2 border-on-surface-muted data-[state=checked]:border-selected data-[state=checked]:bg-selected data-[state=checked]:text-on-selected"
            : "hit-area flex size-5 flex-none items-center justify-center text-on-surface-muted data-[state=checked]:text-on-surface"
        }
      >
        {strong ? (
          <Checkbox.Indicator>
            <CheckIcon size={14} strokeWidth={2.4} />
          </Checkbox.Indicator>
        ) : (
          <CheckIcon size={20} />
        )}
      </Checkbox.Root>
      <label
        htmlFor={id}
        className={`flex min-h-11 min-w-0 flex-1 cursor-pointer items-center ${strong ? "text-body-strong" : "text-body-md text-on-surface-secondary"}`}
      >
        {children}
      </label>
      {more}
    </div>
  );
}
