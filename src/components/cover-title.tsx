"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { fitWords } from "@/lib/fit-words";

/**
 * 표지 제목. 단어 단위로 3줄까지 보이고, 넘으면 마지막으로 들어가는 단어 뒤에 "…".
 * 서버 렌더와 JS가 없을 때는 line-clamp-3이 글자 단위로 자른다. 전체 제목은 카드 h3·상세 제목에 있다
 */
export function CoverTitle({ title, fontSize }: { title: string; fontSize: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [text, setText] = useState(title);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el?.parentElement) return;
    const parent = el.parentElement;
    const fit = () => {
      const probe = el.cloneNode() as HTMLParagraphElement;
      probe.classList.remove("line-clamp-3");
      probe.style.cssText += `;position:absolute;visibility:hidden;width:${el.clientWidth}px`;
      parent.appendChild(probe);
      probe.textContent = "가";
      const maxHeight = probe.getBoundingClientRect().height * 3 + 1;
      const fits = (candidate: string) => {
        probe.textContent = candidate;
        return probe.getBoundingClientRect().height <= maxHeight;
      };
      setText(fitWords(title, fits));
      probe.remove();
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [title]);

  return (
    <p ref={ref} className="mt-[3.3cqw] line-clamp-3 break-keep text-text-cover-title" style={{ fontSize }}>
      {text}
    </p>
  );
}
