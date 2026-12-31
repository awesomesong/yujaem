"use client";

// 저장함의 클라이언트 부분: 정렬 메뉴, 끝난 항목 '모두 지우기', 로그인 전 로그인 창
import { ConfirmDialog } from "@components/confirm-dialog";
import { CheckIcon, ChevronDown, ChevronUp } from "@components/icons";
import { useSaves } from "@components/saves-provider";
import { useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { useEffect, useState, useTransition } from "react";
import type { SavedSort } from "@/lib/saved";
import { clearSaved } from "./actions";

const SORTS: { value: SavedSort; label: string }[] = [
  { value: "ending", label: "종료 임박순" },
  { value: "recent", label: "최근 저장순" },
];

/** 정렬 버튼 + 아래 오른쪽에 맞춘 메뉴(account-menu와 같은 흰 판, 줄 44px). 고른 줄은 굵게 + 체크 */
export function SortMenu({
  sort,
  open: controlledOpen,
  onSort,
}: {
  sort: SavedSort;
  open?: boolean;
  onSort?: (sort: SavedSort) => void;
}) {
  const router = useRouter();
  const [isOpen, setOpen] = useState(false);
  const open = controlledOpen ?? isOpen;
  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenu.Trigger className="flex h-11 items-center gap-1 text-title-md text-on-surface">
        {SORTS.find((s) => s.value === sort)?.label}
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-40 min-w-40 rounded-lg border border-divider bg-surface p-(--c-account-menu-padding)"
        >
          <DropdownMenu.RadioGroup
            value={sort}
            onValueChange={(v) =>
              onSort
                ? onSort(v === "recent" ? "recent" : "ending")
                : router.replace(v === "recent" ? "/saved?sort=recent" : "/saved", { scroll: false })
            }
          >
            {SORTS.map((s) => (
              <DropdownMenu.RadioItem
                key={s.value}
                value={s.value}
                className="flex h-11 items-center justify-between gap-3 rounded-md px-3 text-body-md text-on-surface outline-none data-highlighted:bg-surface-section"
                // 고른 줄은 같은 크기에서 굵게만(text-body-md 토큰이 굵기를 정하므로 직접 덮음)
                style={s.value === sort ? { fontWeight: 700 } : undefined}
              >
                {s.label}
                <DropdownMenu.ItemIndicator>
                  <CheckIcon size={20} />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** '모두 지우기' → 확인 창 → 끝난 항목을 저장함에서 뺀다. userId는 이 목록(ids)을 불러온 계정 */
export function ClearEnded({ userId, ids }: { userId: string; ids: string[] }) {
  const router = useRouter();
  const saves = useSaves();
  const [pending, start] = useTransition();
  return (
    <ClearEndedButton
      count={ids.length}
      pending={pending}
      onConfirm={() =>
        start(async () => {
          const result = await clearSaved(userId, ids);
          if (result === "login") saves.requestLogin("saved-list");
          router.refresh();
        })
      }
    />
  );
}

export function ClearEndedButton({
  count,
  pending = false,
  defaultOpen = false,
  onConfirm,
}: {
  count: number;
  pending?: boolean;
  defaultOpen?: boolean;
  onConfirm: () => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => setOpen(true)}
        className="h-11 text-title-md text-on-surface-muted"
      >
        모두 지우기
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`기간이 끝난 항목 ${count}개를 지울까요?`}
        onConfirm={onConfirm}
      />
    </>
  );
}

/** 로그인 전에 저장함 주소로 바로 들어오면 로그인 창을 연다(로그인 뒤 저장함으로) */
export function AskLogin() {
  const { askLogin } = useSaves();
  // biome-ignore lint/correctness/useExhaustiveDependencies: 처음 한 번만 연다
  useEffect(() => askLogin(), []);
  return null;
}
