"use client";

import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { REGION_COOKIE, type Region, regionValue, regionValues, type SearchRegion, singleRegion } from "@/lib/regions";
import type { Droppable } from "@/lib/search/resolve";

// 검색 결과만 Suspense 안에서 늦게 도착한다. 검색 칸을 다시 만들지 않고 같은 결과를 머리줄과 공유한다.
const Current = createContext<SearchRegion | null>(null);
const Publish = createContext<(regions: Region[]) => void>(() => {});

export function SearchRegionProvider({ initial, children }: { initial: SearchRegion; children: ReactNode }) {
  const [regions, setRegions] = useState<SearchRegion>(initial);
  const [previous, setPrevious] = useState(initial);
  if (previous !== initial) {
    setPrevious(initial);
    setRegions(initial);
  }
  return (
    <Publish value={setRegions}>
      <Current value={regions}>{children}</Current>
    </Publish>
  );
}

export const useSearchRegion = (fallback: SearchRegion) => useContext(Current) ?? fallback;

export function RememberRegion({ region }: { region: Region }) {
  const value = regionValue(region);
  useEffect(() => {
    // biome-ignore lint/suspicious/noDocumentCookie: 서버가 읽는 단순한 쿠키 하나라 Cookie Store API 대신 씀
    document.cookie = `${REGION_COOKIE}=${value}; max-age=31536000; path=/; samesite=lax`;
  }, [value]);
  return null;
}

export function SyncSearchRegion({ regions, drop }: { regions: Region[]; drop: Droppable[] }) {
  const publish = useContext(Publish);
  useEffect(() => {
    publish(regions);
    const url = new URL(window.location.href);
    const value = regionValues(regions);
    // 현재 기록만 바로잡는다. 검색을 한 번 더 실행하거나 뒤로 가기 단계를 늘리지 않는다.
    if (url.searchParams.get("region") !== value || url.searchParams.getAll("region").length !== 1) {
      url.searchParams.set("region", value);
      if (drop.length) url.searchParams.set("drop", drop.join(","));
      else url.searchParams.delete("drop");
      window.history.replaceState(null, "", url);
    }
  }, [publish, regions, drop]);
  return <RememberRegion region={singleRegion(regions)} />;
}
