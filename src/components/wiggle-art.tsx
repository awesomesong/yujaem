"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { shouldStartWiggle, WIGGLE_FRAMES, WIGGLE_VISIBLE_RATIO, wiggleKeyframes, wiggleTiming } from "@/lib/wiggle";

/**
 * 위글그램 스프라이트(프레임을 가로로 붙인 한 장). 평소에는 첫 프레임만 보이고,
 * 표지가 화면에 30% 이상 들어오면 약 2초 흔든 뒤 첫 프레임에 멈춘다. 나갔다 다시 들어오면 또 흔든다.
 * 동작 줄이기 설정에서는 흔들지 않는다. 부모가 크기(2:3)를 정한다
 */
export function WiggleArt({ src, width, height }: { src: string; width: number; height: number }) {
  const frameBox = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const box = frameBox.current;
    if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let wasVisible = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
        if (shouldStartWiggle({ wasVisible, ratio })) {
          strip.current?.getAnimations().forEach((a) => {
            a.cancel();
          });
          strip.current?.animate(wiggleKeyframes(), wiggleTiming);
        }
        wasVisible = ratio >= WIGGLE_VISIBLE_RATIO;
      },
      { threshold: [0, WIGGLE_VISIBLE_RATIO] },
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={frameBox} className="absolute inset-0 overflow-hidden">
      <Image
        ref={strip}
        src={src}
        alt=""
        width={width}
        height={height}
        unoptimized
        className="absolute inset-y-0 left-0 h-full max-w-none"
        style={{ width: `${WIGGLE_FRAMES * 100}%` }}
      />
    </div>
  );
}
