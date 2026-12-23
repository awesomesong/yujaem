import { useLayoutEffect, useRef } from "react";

// DESIGN.md CategoryFilter: 강성 420, 감쇠 26, 빠를 때 가로로 최대 1.3배
const STIFFNESS = 420;
const DAMPING = 26;
const MAX_STRETCH = 0.3;

type Spring = { x: number; w: number; vx: number; vw: number };

/**
 * 유리 막대(CategoryFilter·LibraryList)의 고른 칸 표시가 스프링으로 옮겨 가고, 고른 칸이 막대 가운데로 넘어온다.
 * 칸마다 data-pill에 값을 적고, 막대에 rowRef, 표시에 pillRef를 단다
 */
export function useSlidingPill<Row extends HTMLElement>(shown: string) {
  const rowRef = useRef<Row>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const spring = useRef<Spring | null>(null);
  const frame = useRef(0);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const pill = pillRef.current;
    const button = row?.querySelector<HTMLElement>(`[data-pill="${shown}"]`);
    if (!row || !pill || !button) return;

    const target = { x: button.offsetLeft, w: button.offsetWidth };
    const paint = (s: Spring) => {
      const stretch = Math.min(Math.abs(s.vx) / 2600, MAX_STRETCH);
      pill.style.width = `${s.w}px`;
      pill.style.transform = `translateX(${s.x}px) scale(${1 + stretch}, ${1 - stretch * 0.45})`;
    };
    const snap = () => {
      spring.current = { ...target, vx: 0, vw: 0 };
      paint(spring.current);
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({ left: target.x - (row.clientWidth - target.w) / 2, behavior: reduce ? "auto" : "smooth" });

    cancelAnimationFrame(frame.current);
    if (!spring.current || reduce) {
      snap();
    } else {
      let last = performance.now();
      const step = (now: number) => {
        const s = spring.current as Spring;
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;
        s.vx += (STIFFNESS * (target.x - s.x) - DAMPING * s.vx) * dt;
        s.x += s.vx * dt;
        s.vw += (STIFFNESS * (target.w - s.w) - DAMPING * s.vw) * dt;
        s.w += s.vw * dt;
        if (Math.abs(target.x - s.x) < 0.3 && Math.abs(s.vx) < 5 && Math.abs(target.w - s.w) < 0.3) return snap();
        paint(s);
        frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    }

    // 폭이 바뀌면(휴대폰↔PC 칸 폭) 고른 표시를 바로 맞춘다. 처음 붙일 때도 한 번 불리므로 폭이 그대로면 넘긴다
    let width = row.clientWidth;
    const resize = new ResizeObserver(() => {
      if (row.clientWidth === width) return;
      width = row.clientWidth;
      cancelAnimationFrame(frame.current);
      target.x = button.offsetLeft;
      target.w = button.offsetWidth;
      snap();
    });
    resize.observe(row);
    return () => {
      cancelAnimationFrame(frame.current);
      resize.disconnect();
    };
  }, [shown]);

  return { rowRef, pillRef };
}
