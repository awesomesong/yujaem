"use client";

import Image from "next/image";
import { useState } from "react";
import type { LibraryGroup } from "@/lib/book-libraries";
import { categoryIcon } from "@/lib/categories";
import { useSlidingPill } from "./use-sliding-pill";

/** 처음에 보이는 도서관 수. 나머지는 '더 보기' */
const FIRST = 10;
const ALL = "all";

/** 책 상세의 소장 도서관: 몇 곳인지 → 지역 고르기(유리 막대, 옆으로 넘김) → 도서관 이름과 시·군·구 */
export function LibraryList({ groups }: { groups: LibraryGroup[] }) {
  const [shown, setShown] = useState(ALL);
  const [open, setOpen] = useState(false);
  const { rowRef, pillRef } = useSlidingPill<HTMLElement>(shown);

  const everything = groups.flatMap((g) => g.libraries);
  const tabs = [{ code: ALL, name: "전체", libraries: everything }, ...groups];
  const libraries = tabs.find((t) => t.code === shown)?.libraries ?? everything;
  const visible = open ? libraries : libraries.slice(0, FIRST);
  const hidden = libraries.length - visible.length;

  return (
    <section aria-labelledby="library-list-title" className="flex flex-col">
      <div className="flex items-center gap-2">
        <Image src={categoryIcon("book")} alt="" width={32} height={32} />
        <h2 id="library-list-title" className="text-headline-md">
          소장 도서관 <span className="text-accent">{everything.length}곳</span>
        </h2>
      </div>
      {/* 지역이 하나면 고를 것이 없다 */}
      {groups.length > 1 && (
        <nav
          ref={rowRef}
          aria-label="지역"
          className="relative mt-3.5 flex w-fit max-w-full min-w-0 overflow-x-auto rounded-lg border border-glass-edge bg-glass p-(--c-category-bar-padding) shadow-[0_10px_30px_rgb(25_31_40/0.12),inset_0_1px_0_var(--color-glass-edge)] backdrop-blur-[22px] backdrop-saturate-[1.8] [scrollbar-width:none]"
        >
          <span
            ref={pillRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-(--c-category-bar-padding) bottom-(--c-category-bar-padding) left-0 rounded-lg border border-surface bg-glass-pill-pink shadow-[inset_0_1px_1px_var(--color-surface),0_2px_8px_rgb(214_51_122/0.18)]"
          />
          {tabs.map((t) => {
            const on = t.code === shown;
            return (
              <button
                key={t.code}
                type="button"
                data-pill={t.code}
                aria-pressed={on}
                onClick={() => {
                  setShown(t.code);
                  setOpen(false);
                }}
                className={`relative h-touch flex-none rounded-lg px-md whitespace-nowrap text-on-surface ${on ? "text-title-md" : "text-body-md"}`}
              >
                {/* 고른 칸은 연분홍 위라 진분홍 숫자의 대비가 모자라 글자색을 그대로 쓴다 */}
                {t.name} <span className={on ? "" : "text-title-md text-accent"}>{t.libraries.length}</span>
              </button>
            );
          })}
        </nav>
      )}
      <ul className="mt-3">
        {visible.map((l) => (
          <li key={l.code} className="flex min-h-11.5 items-center justify-between gap-3 py-2">
            <span className="text-title-lg">{l.name}</span>
            <span className="max-w-1/2 flex-none text-right text-label-xl text-on-surface-secondary">{l.area}</span>
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-2 h-11 rounded-full bg-glass-pill-pink text-title-md text-on-surface"
        >
          더 보기 {hidden}곳
        </button>
      )}
    </section>
  );
}
