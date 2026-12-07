"use client";

import { SaveHeart } from "./save-heart";

type Props = {
  saved: boolean;
  onToggle: () => void;
  /** card: 포스터 오른쪽 위 44px, detail: 테두리 둥근 52px */
  variant?: "card" | "detail";
};

/** 저장 하트. 로그인 전이면 부모가 onToggle에서 LoginSheet를 연다 */
export function SaveButton({ saved, onToggle, variant = "card" }: Props) {
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "저장 취소" : "저장"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      className={
        variant === "card"
          ? "flex size-(--c-save-button-size) items-center justify-center"
          : "flex size-13 flex-none items-center justify-center rounded-full border border-divider bg-surface"
      }
    >
      <SaveHeart on={saved} />
    </button>
  );
}
