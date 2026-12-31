"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { REGION_COOKIE, type Region, regionValue, type SearchRegion } from "@/lib/regions";

// 검색 결과만 Suspense 안에서 늦게 도착한다. 검색 칸을 다시 만들지 않고 같은 결과를 머리줄과 공유한다.
const Current = createContext<SearchRegion | null>(null);
const Publish = createContext<(regions: Region[]) => void>(() => {});

export function SearchRegionProvider({ initial, children }: { initial: SearchRegion; children: ReactNode }) {
  // 이전 검색의 늦은 응답이 새 화면의 지역을 바꾸지 않도록 해당 렌더의 초기값과 함께 보관한다.
  const [result, setResult] = useState<{ initial: SearchRegion; regions: Region[] } | null>(null);
  const publish = useCallback((regions: Region[]) => setResult({ initial, regions }), [initial]);
  const regions = result?.initial === initial ? result.regions : initial;
  return (
    <Publish value={publish}>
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

/** 늦게 해석된 지역은 머리줄에만 반영한다. 주소와 쿠키는 직접 고른 지역을 유지한다. */
export function SyncSearchRegion({ regions }: { regions: Region[] }) {
  const publish = useContext(Publish);
  useEffect(() => publish(regions), [publish, regions]);
  return null;
}
