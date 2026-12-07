"use client";

import { useSyncExternalStore } from "react";

/** PC 배치(md, 768px 이상)인지. 서버와 첫 그림은 휴대폰으로 본다 */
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
