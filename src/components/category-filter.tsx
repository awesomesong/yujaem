"use client";

import Image from "next/image";
import { CATEGORIES, type CategoryFilterValue, categoryIcon } from "@/lib/categories";

const OPTIONS: { slug: CategoryFilterValue; name: string }[] = [
  { slug: "all", name: "전체" },
  ...CATEGORIES.map(({ slug, name }) => ({ slug, name })),
];

/** 전체 + 분야 10개. 연회색 칸 안 3D 아이콘 + 이름, 고른 것은 굵게 + 밑 막대. 휴대폰은 옆으로 넘김 */
export function CategoryFilter({
  selected,
  onSelect,
}: {
  selected: CategoryFilterValue;
  onSelect: (slug: CategoryFilterValue) => void;
}) {
  return (
    <nav
      aria-label="분야"
      className="flex gap-0.5 overflow-x-auto px-3 pt-1.5 pb-2.5 [scrollbar-width:none] md:mx-auto md:max-w-container md:gap-2 md:px-margin md:pt-5 md:pb-1"
    >
      {OPTIONS.map((o) => {
        const on = o.slug === selected;
        return (
          <button
            key={o.slug}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(o.slug)}
            className="flex w-16 flex-none flex-col items-center gap-1.5 md:w-19"
          >
            <span className="flex size-13 items-center justify-center rounded-lg bg-surface-section md:size-16">
              <Image src={categoryIcon(o.slug)} alt="" width={48} height={48} className="size-9 md:size-12" />
            </span>
            <span className={on ? "text-tab-selected text-on-surface" : "text-tab text-on-surface-muted"}>
              {o.name}
            </span>
            <span className={`h-0.5 w-4.5 rounded-full ${on ? "bg-on-surface" : ""}`} />
          </button>
        );
      })}
    </nav>
  );
}
