"use client";

import { SearchIcon } from "./icons";

/** 문장으로 더 찾기: 추천 문장 알약 가로 줄(줄바꿈 없이 옆으로 넘김) */
export function SearchSuggestions({ suggestions, onPick }: { suggestions: string[]; onPick: (text: string) => void }) {
  if (suggestions.length === 0) return null;
  return (
    <section aria-labelledby="search-suggestions" className="-mx-4 flex flex-col gap-2 pl-4 md:mx-0 md:pl-0">
      <h2 id="search-suggestions" className="text-label-lg text-on-surface-muted">
        문장으로 더 찾기
      </h2>
      <div className="flex gap-1.5 overflow-x-auto pr-4 [scrollbar-width:none]">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className="hit-area flex h-(--c-search-suggestion-height) flex-none items-center gap-1.5 rounded-full border border-divider bg-surface pr-3.5 pl-3 text-label-lg whitespace-nowrap text-on-surface"
          >
            <SearchIcon size={16} className="text-on-surface-muted" />
            {s}
          </button>
        ))}
      </div>
    </section>
  );
}
