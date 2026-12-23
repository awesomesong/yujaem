"use client";

import Image from "next/image";
import { useState } from "react";
import { CATEGORIES, type CategoryFilterValue, categoryIcon } from "@/lib/categories";
import { useSlidingPill } from "./use-sliding-pill";

const OPTIONS: { slug: CategoryFilterValue; name: string }[] = [
  { slug: "all", name: "전체" },
  ...CATEGORIES.map(({ slug, name }) => ({ slug, name })),
];

/** 전체 + 분야 9개. 피드 위에 떠 있는 유리 막대, 고른 칸 뒤 둥근 네모 표시가 스프링으로 옮겨 간다. 휴대폰은 옆으로 넘김 */
export function CategoryFilter({
  selected,
  onSelect,
}: {
  selected: CategoryFilterValue;
  onSelect: (slug: CategoryFilterValue) => void;
}) {
  // 누르자마자 고른 표시가 움직이게, 주소가 바뀌기 전에 고른 칸을 먼저 보인다
  const [shown, setShown] = useState(selected);
  const [prevSelected, setPrevSelected] = useState(selected);
  if (selected !== prevSelected) {
    setPrevSelected(selected);
    setShown(selected);
  }
  const { rowRef, pillRef } = useSlidingPill<HTMLElement>(shown);

  return (
    <div className="pointer-events-none sticky top-2 z-20 px-3 pt-1.5 pb-2.5 md:mx-auto md:max-w-container md:px-margin md:pt-5 md:pb-1">
      <nav
        ref={rowRef}
        aria-label="분야"
        className="pointer-events-auto relative flex w-fit max-w-full overflow-x-auto rounded-lg border border-glass-edge bg-glass p-(--c-category-bar-padding) shadow-[0_10px_30px_rgb(25_31_40/0.12),inset_0_1px_0_var(--color-glass-edge)] backdrop-blur-[22px] backdrop-saturate-[1.8] [scrollbar-width:none]"
      >
        <span
          ref={pillRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-(--c-category-bar-padding) bottom-(--c-category-bar-padding) left-0 rounded-lg border border-glass-edge bg-glass-pill shadow-[inset_0_1px_1px_var(--color-surface),inset_0_-1px_3px_rgb(25_31_40/0.08)]"
        />
        {OPTIONS.map((o) => {
          const on = o.slug === shown;
          return (
            <button
              key={o.slug}
              type="button"
              data-pill={o.slug}
              aria-pressed={on}
              onClick={() => {
                setShown(o.slug);
                onSelect(o.slug);
              }}
              className="relative flex min-w-(--c-category-tab-width) flex-none flex-col items-center gap-0.5 whitespace-nowrap rounded-lg px-(--c-category-tab-padding) py-1.5"
            >
              <span className="flex size-(--c-category-tab-phone-size) items-center justify-center md:size-(--c-category-tab-size)">
                <Image src={categoryIcon(o.slug)} alt="" width={32} height={32} className="size-full" />
              </span>
              {/* 굵은 이름 폭을 미리 잡아 두어, 고를 때 칸 폭이 흔들리지 않는다 */}
              <span className="grid justify-items-center text-on-surface">
                <span className={`col-start-1 row-start-1 ${on ? "text-tab-selected" : "text-tab"}`}>{o.name}</span>
                <span aria-hidden="true" className="invisible col-start-1 row-start-1 text-tab-selected">
                  {o.name}
                </span>
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
