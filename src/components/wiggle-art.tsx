"use client";

import { useEffect, useRef } from "react";
import { shouldStartWiggle, WIGGLE_VISIBLE_RATIO, wiggleKeyframes, wiggleTimingFor } from "@/lib/wiggle";

type Props = {
  src: string;
  width: number;
  height: number;
  frames: number;
  sequence: "pingpong" | "forward";
  srcLarge: string | null;
  largeWidth: number | null;
};

/**
 * 움직이는 표지 그림(프레임을 가로로 붙인 스프라이트 한 장). 평소에는 첫 프레임만 보이고,
 * 표지가 화면에 30% 이상 들어오면 왕복은 3번(약 2초) 흔들고 첫 프레임에, 한 방향은 한 번(약 1초) 보여 주고 끝 장면에 멈춘다.
 * 나갔다 다시 들어오면 또 움직인다. 동작 줄이기 설정에서는 움직이지 않는다. 부모가 크기(2:3)를 정한다
 */
export function WiggleArt({ src, width, height, frames, sequence, srcLarge, largeWidth }: Props) {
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
          strip.current?.animate(wiggleKeyframes(frames, sequence), wiggleTimingFor(frames, sequence));
        }
        wasVisible = ratio >= WIGGLE_VISIBLE_RATIO;
      },
      { threshold: [0, WIGGLE_VISIBLE_RATIO] },
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, [frames, sequence]);

  // 스프라이트 폭 = 표지 폭 × 프레임 수. 표지는 휴대폰 피드 약 50vw, PC는 상세 포스터 최대 380px
  const srcSet = srcLarge && largeWidth ? `${src} ${width}w, ${srcLarge} ${largeWidth}w` : undefined;
  const sizes = srcSet ? `(min-width: 768px) ${frames * 380}px, ${frames * 50}vw` : undefined;

  return (
    // 양옆으로 1px씩 넓힌다: 표지 폭이 소수점이면 옆 프레임이 가장자리에 1px 비치는데, 부모의 overflow-hidden이 그 줄을 잘라 낸다
    <div ref={frameBox} className="absolute inset-y-0 -inset-x-px overflow-hidden">
      {/* srcset으로 화면에 맞는 크기만 받는다. next/image는 직접 만든 srcset을 받지 않는다 */}
      {/* biome-ignore lint/performance/noImgElement: 미리 만든 두 크기를 srcset으로 고르게 한다 */}
      <img
        ref={strip}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt=""
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        className="absolute inset-y-0 left-0 h-full max-w-none"
        style={{ width: `${frames * 100}%` }}
      />
    </div>
  );
}
