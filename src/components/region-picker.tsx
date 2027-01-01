"use client";

import { useState } from "react";
import type { Region, SearchRegion, Sido } from "@/lib/regions";
import { CheckIcon, CloseIcon, SearchIcon } from "./icons";

type Props = {
  value: SearchRegion;
  /** 전국을 맨 앞에 둔 시·도 목록(DB regions) */
  sidos: Sido[];
  onConfirm: (region: Region) => void;
  onClose: () => void;
  /** phone: 화면을 덮는 판, pc: 지역 버튼 아래 펼친 판(부모가 Popover로 감싼다) */
  variant: "phone" | "pc";
};

/** 한 화면에서 시·도(전국 포함) → 시·군·구를 고르고, 구·군 이름으로 찾는다 */
export function RegionPicker({ value, sidos, onConfirm, onClose, variant }: Props) {
  const [draft, setDraft] = useState<Region | null>(null);
  const selected = draft ? [draft] : Array.isArray(value) ? value : [value];
  const confirm = () => (selected.length === 1 ? onConfirm(selected[0]) : onClose());
  const [query, setQuery] = useState("");
  const sido = sidos.find((s) => s.code === selected[0].sido) ?? sidos[0];
  const q = query.trim();
  const matches = q
    ? sidos.flatMap((s) => s.sigungu.filter((g) => g.name.includes(q)).map((g) => ({ sido: s, sigungu: g })))
    : null;

  const rows: { key: string; label: string; region: Region }[] = matches
    ? matches.map((m) => ({
        key: m.sigungu.code,
        label: `${m.sido.short} ${m.sigungu.name}`,
        region: { sido: m.sido.code, sigungu: m.sigungu.code },
      }))
    : [
        {
          key: sido.code,
          label: sido.code === "all" ? "전국" : `${sido.short} 전체`,
          region: { sido: sido.code, sigungu: null },
        },
        ...sido.sigungu.map((g) => ({
          key: g.code,
          label: g.name,
          region: { sido: sido.code, sigungu: g.code },
        })),
      ];
  const isOn = (r: Region) => selected.some((s) => r.sido === s.sido && r.sigungu === s.sigungu);
  const hasSido = (code: string) => selected.some((s) => s.sido === code);

  const search = (
    <label className="flex h-(--c-region-search-field-height) items-center gap-2 rounded-full bg-surface-section has-[input:focus]:outline-2 has-[input:focus]:outline-on-surface px-(--c-region-search-field-padding)">
      <SearchIcon size={20} className="text-on-surface-muted" />
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="구·군 이름으로 찾기"
        aria-label="구·군 이름으로 찾기"
        name="region-query"
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent text-body-lg text-on-surface outline-none placeholder:text-on-surface-muted"
      />
    </label>
  );

  if (variant === "pc") {
    return (
      <div className="w-(--c-region-panel-width) rounded-lg border border-divider bg-surface p-(--c-region-panel-padding)">
        {search}
        <div className="mt-4 flex gap-4">
          {!matches && (
            <div className="flex max-h-113 w-33 flex-none flex-col gap-0.5 overflow-y-auto border-r border-divider pr-4">
              {sidos.map((s) => {
                const on = hasSido(s.code);
                return (
                  <button
                    key={s.code}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setDraft({ sido: s.code, sigungu: null })}
                    className={`hit-area h-(--c-region-sigungu-cell-height) w-full rounded-md px-3.5 text-left ${on ? "bg-selected text-title-md text-on-selected" : "text-body-md text-on-surface"}`}
                  >
                    {s.short}
                  </button>
                );
              })}
            </div>
          )}
          <div className="grid flex-1 grid-cols-4 content-start gap-2">
            {rows.map((r) => (
              <button
                key={r.key}
                type="button"
                aria-pressed={isOn(r.region)}
                onClick={() => setDraft(r.region)}
                className={`hit-area h-(--c-region-sigungu-cell-height) rounded-md text-body-md ${isOn(r.region) ? "bg-selected text-on-selected" : "bg-surface-section text-on-surface"}`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2 border-t border-divider pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-full border border-divider px-5 text-title-md"
          >
            닫기
          </button>
          <button
            type="button"
            onClick={confirm}
            className="h-11 rounded-full bg-accent px-6 text-title-md text-on-accent"
          >
            확인
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col bg-surface">
      <header className="flex h-(--c-app-header-phone-height) flex-none items-center pr-1.5 pl-4">
        <h2 className="flex-1 text-title-lg">지역 고르기</h2>
        <button type="button" aria-label="닫기" onClick={onClose} className="flex size-11 items-center justify-center">
          <CloseIcon />
        </button>
      </header>
      <div className="flex-none px-4 pt-1 pb-3">{search}</div>
      {!matches && (
        <div className="flex flex-none gap-2 overflow-x-auto border-b border-divider px-4 pb-3 [scrollbar-width:none]">
          {sidos.map((s) => {
            const on = hasSido(s.code);
            return (
              <button
                key={s.code}
                type="button"
                aria-pressed={on}
                onClick={() => setDraft({ sido: s.code, sigungu: null })}
                className={`hit-area h-(--c-region-sido-chip-height) flex-none rounded-full px-(--c-region-sido-chip-padding) ${on ? "bg-selected text-title-md text-on-selected" : "border border-divider text-body-md text-on-surface"}`}
              >
                {s.short}
              </button>
            );
          })}
        </div>
      )}
      <div className="flex-1 overflow-y-auto overscroll-contain pt-1">
        {rows.map((r) => {
          const on = isOn(r.region);
          return (
            <button
              key={r.key}
              type="button"
              aria-pressed={on}
              onClick={() => setDraft(r.region)}
              className={`flex h-(--c-region-sigungu-row-height) w-full items-center justify-between px-(--c-region-sigungu-row-padding) text-left ${on ? "text-body-lg-strong text-on-surface" : "text-body-lg text-on-surface-secondary"}`}
            >
              {r.label}
              {on && <CheckIcon size={20} />}
            </button>
          );
        })}
      </div>
      <div className="flex-none p-4">
        <button
          type="button"
          onClick={confirm}
          className="h-(--c-button-primary-height) w-full rounded-full bg-accent text-title-md text-on-accent"
        >
          확인
        </button>
      </div>
    </div>
  );
}
