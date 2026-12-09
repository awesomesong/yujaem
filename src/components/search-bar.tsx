"use client";

import { useRef } from "react";
import { CloseIcon, SearchIcon } from "./icons";

/** 단어·문장 검색 칸. 피드 맨 위와 검색 결과 맨 위. onClear는 X를 눌렀을 때(칸을 비운 뒤) 할 일 */
export function SearchBar({
  value,
  onChange,
  onSubmit,
  onClear,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onClear?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <search>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(value);
        }}
        className="flex h-(--c-search-field-height) items-center gap-2 rounded-full bg-surface-section has-[input:focus]:outline-2 has-[input:focus]:outline-on-surface pr-1.5 pl-(--c-search-field-padding)"
      >
        <SearchIcon className="flex-none text-on-surface-muted" />
        <input
          ref={input}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="단어도, 문장도 돼요"
          aria-label="검색"
          name="q"
          autoComplete="off"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent text-body-lg text-on-surface outline-none placeholder:text-on-surface-muted [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            aria-label="검색어 지우기"
            onClick={() => {
              onChange("");
              onClear?.();
              // 누른 X가 사라지므로 포커스를 검색 칸으로 옮긴다(키보드로 쓰던 사람이 페이지 처음으로 튕기지 않게)
              input.current?.focus();
            }}
            className="flex size-11 flex-none items-center justify-center text-on-surface-muted"
          >
            <CloseIcon size={20} />
          </button>
        )}
      </form>
    </search>
  );
}
