"use client";

import { AlertDialog } from "radix-ui";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** 되돌릴 수 없을 때만 */
  description?: string;
  onConfirm: () => void;
};

/** 되돌리기 어려운 일 앞의 확인 창. 버튼 글은 늘 '취소'·'확인' */
export function ConfirmDialog({ open, onOpenChange, title, description, onConfirm }: Props) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-scrim" />
        <AlertDialog.Content className="fixed top-1/2 left-6 right-6 z-50 mx-auto max-w-100 -translate-y-1/2 rounded-lg bg-surface px-(--c-confirm-dialog-padding) pt-7 pb-(--c-confirm-dialog-padding)">
          <AlertDialog.Title className={`text-title-lg ${description ? "mb-2" : "mb-6"}`}>{title}</AlertDialog.Title>
          {description ? (
            <AlertDialog.Description className="mb-6 text-body-md text-on-surface-secondary">
              {description}
            </AlertDialog.Description>
          ) : (
            <AlertDialog.Description className="sr-only">{title}</AlertDialog.Description>
          )}
          <div className="flex gap-2">
            <AlertDialog.Cancel className="h-(--c-button-secondary-height) flex-1 rounded-full bg-surface-section text-title-md text-on-surface">
              취소
            </AlertDialog.Cancel>
            <AlertDialog.Action
              onClick={onConfirm}
              className="h-(--c-button-primary-height) flex-1 rounded-full bg-accent text-title-md text-on-accent"
            >
              확인
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
