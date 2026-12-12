"use client";

import { Toast as RadixToast } from "radix-ui";
import { ChevronRight } from "./icons";

/** 앱 맨 바깥에 한 번 둔다 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <RadixToast.Provider duration={4000} swipeDirection="down" label="알림">
      {children}
      <RadixToast.Viewport
        label="알림 ({hotkey})"
        className="fixed inset-x-4 bottom-6 z-50 mx-auto flex max-w-100 flex-col gap-2 outline-none"
      />
    </RadixToast.Provider>
  );
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message: string;
  /** 오른쪽 글 버튼 하나: '저장함 보기'(꺾쇠)·'되돌리기' */
  action?: { label: string; onClick: () => void; chevron?: boolean };
  /** 보이는 시간(ms). 없으면 Provider의 4초 */
  duration?: number;
};

/** 화면 아래 잠깐 뜨는 한 줄 알림: 로그인, 저장, 저장함에서 빼기, 저장 실패 */
export function Toast({ open, onOpenChange, message, action, duration }: Props) {
  return (
    <RadixToast.Root
      open={open}
      onOpenChange={onOpenChange}
      duration={duration}
      className="flex min-h-(--c-toast-height) items-center gap-2 rounded-full bg-selected pr-2 pl-4.5 text-on-selected"
    >
      <RadixToast.Title className="flex-1 text-title-md">{message}</RadixToast.Title>
      {action && (
        <RadixToast.Action
          altText={action.label}
          onClick={action.onClick}
          className="flex h-11 items-center gap-0.5 px-2.5 text-title-md"
        >
          {action.label}
          {action.chevron && <ChevronRight size={16} strokeWidth={2.5} />}
        </RadixToast.Action>
      )}
    </RadixToast.Root>
  );
}
