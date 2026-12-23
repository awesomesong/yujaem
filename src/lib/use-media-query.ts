"use client";

import { useSyncExternalStore } from "react";

/**
 * PC 화면(md, 768px 이상)인지. 서버와 첫 그림은 휴대폰으로 본다.
 * 배치를 나누는 데 쓰지 않는다(하이드레이션 뒤 배치가 바뀐다). 배치는 CSS md:로, 이것은 누른 뒤 열 판 고르기처럼
 * 화면 준비 뒤에만 의미 있는 곳에만(app-header.tsx RegionButton)
 */
export function useIsDesktop() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia("(min-width: 768px)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 768px)").matches,
    () => false,
  );
}

const noSubscribe = () => () => {};

/** 화면이 동작할 준비(hydration)를 마쳤는지. 서버와 첫 그림은 false */
export function useHydrated() {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
}
