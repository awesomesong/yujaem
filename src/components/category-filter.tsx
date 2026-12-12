"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { CATEGORIES, type CategoryFilterValue, categoryIcon } from "@/lib/categories";

const OPTIONS: { slug: CategoryFilterValue; name: string }[] = [
  { slug: "all", name: "전체" },
  ...CATEGORIES.map(({ slug, name }) => ({ slug, name })),
];

// DESIGN.md CategoryFilter: 강성 420, 감쇠 26, 빠를 때 가로로 최대 1.3배
const STIFFNESS = 420;
const DAMPING = 26;
const MAX_STRETCH = 0.3;

type Spring = { x: number; w: number; vx: number; vw: number };

/** 전체 + 분야 10개. 피드 위에 떠 있는 유리 막대, 고른 칸 뒤 둥근 네모 표시가 스프링으로 옮겨 간다. 휴대폰은 옆으로 넘김 */
export function CategoryFilter({
  selected,
  onSelect,
}: {
  selected: CategoryFilterValue;
  onSelect: (slug: CategoryFilterValue) => void;
}) {
  const rowRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const spring = useRef<Spring | null>(null);
  const frame = useRef(0);
  // 누르자마자 고른 표시가 움직이게, 주소가 바뀌기 전에 고른 칸을 먼저 보인다
  const [shown, setShown] = useState(selected);
  const [prevSelected, setPrevSelected] = useState(selected);
  if (selected !== prevSelected) {
    setPrevSelected(selected);
    setShown(selected);
  }

  useLayoutEffect(() => {
    const row = rowRef.current;
    const pill = pillRef.current;
    const button = row?.querySelector<HTMLElement>(`[data-slug="${shown}"]`);
    if (!row || !pill || !button) return;

    const target = { x: button.offsetLeft, w: button.offsetWidth };
    const paint = (s: Spring) => {
      const stretch = Math.min(Math.abs(s.vx) / 2600, MAX_STRETCH);
      pill.style.width = `${s.w}px`;
      pill.style.transform = `translateX(${s.x}px) scale(${1 + stretch}, ${1 - stretch * 0.45})`;
    };
    const snap = () => {
      spring.current = { ...target, vx: 0, vw: 0 };
      paint(spring.current);
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({ left: target.x - (row.clientWidth - target.w) / 2, behavior: reduce ? "auto" : "smooth" });

    cancelAnimationFrame(frame.current);
    if (!spring.current || reduce) {
      snap();
    } else {
      let last = performance.now();
      const step = (now: number) => {
        const s = spring.current as Spring;
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;
        s.vx += (STIFFNESS * (target.x - s.x) - DAMPING * s.vx) * dt;
        s.x += s.vx * dt;
        s.vw += (STIFFNESS * (target.w - s.w) - DAMPING * s.vw) * dt;
        s.w += s.vw * dt;
        if (Math.abs(target.x - s.x) < 0.3 && Math.abs(s.vx) < 5 && Math.abs(target.w - s.w) < 0.3) return snap();
        paint(s);
        frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    }

    // 폭이 바뀌면(휴대폰↔PC 칸 폭) 고른 표시를 바로 맞춘다. 처음 붙일 때도 한 번 불리므로 폭이 그대로면 넘긴다
    let width = row.clientWidth;
    const resize = new ResizeObserver(() => {
      if (row.clientWidth === width) return;
      width = row.clientWidth;
      cancelAnimationFrame(frame.current);
      target.x = button.offsetLeft;
      target.w = button.offsetWidth;
      snap();
    });
    resize.observe(row);
    return () => {
      cancelAnimationFrame(frame.current);
      resize.disconnect();
    };
  }, [shown]);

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
              data-slug={o.slug}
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
