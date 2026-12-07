"use client";

import { type CategorySlug, category } from "@/lib/categories";
import { CloseIcon } from "./icons";

export type SearchCondition =
  | { kind: "category"; slug: CategorySlug }
  | { kind: "region" | "date" | "keyword"; label: string };

const label = (c: SearchCondition) =>
  c.kind === "category" ? category(c.slug).name : c.kind === "keyword" ? `'${c.label}'` : c.label;

/** 알아들은 조건 딱지. 분야만 분야 파스텔, 나머지는 연회색. X로 뺀다 */
export function SearchConditions({
  conditions,
  onRemove,
}: {
  conditions: SearchCondition[];
  onRemove: (index: number) => void;
}) {
  return (
    <ul aria-label="알아들은 조건" className="flex flex-wrap gap-1.5">
      {conditions.map((c, i) => {
        const tone =
          c.kind === "category"
            ? `${category(c.slug).bg} ${category(c.slug).ink}`
            : "bg-surface-section text-on-surface";
        return (
          <li
            key={`${c.kind}-${label(c)}`}
            className={`flex h-(--c-search-condition-chip-height) items-center gap-0.5 rounded-full pr-1 pl-(--c-search-condition-chip-padding) text-label-lg ${tone}`}
          >
            {label(c)}
            <button
              type="button"
              aria-label={`${label(c)} 조건 빼기`}
              onClick={() => onRemove(i)}
              className="-my-1.5 flex size-11 items-center justify-center"
            >
              <CloseIcon size={16} strokeWidth={2.5} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
