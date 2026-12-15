import { describe, expect, it } from "vitest";
import { coverScrim, wiggleKeyframes, wiggleSprite, wiggleTimingFor } from "./wiggle";

// 규칙: docs/design/DESIGN.md FeedCardTextCover. 분야마다 프레임 수와 재생 방향(왕복·한 방향)이 다르다
describe("wiggleSprite", () => {
  const manifest = {
    cooking: {
      file: "cooking.aaaa1111.webp",
      width: 3240,
      height: 810,
      frames: 6,
      sequence: "forward" as const,
      large: { file: "cooking.bbbb2222.webp", width: 4800, height: 1200 },
    },
    book: { file: "book.cccc3333.webp", width: 2160, height: 810 },
  };

  it("프레임 수·재생 방향·큰 그림을 함께 준다", () => {
    expect(wiggleSprite("cooking", manifest)).toEqual({
      src: "/design/wiggle/cooking.aaaa1111.webp",
      width: 3240,
      height: 810,
      frames: 6,
      sequence: "forward",
      srcLarge: "/design/wiggle/cooking.bbbb2222.webp",
      largeWidth: 4800,
    });
  });
  it("적지 않았으면 4프레임 왕복, 큰 그림 없음", () => {
    expect(wiggleSprite("book", manifest)).toMatchObject({ frames: 4, sequence: "pingpong", srcLarge: null });
  });
  it("없는 분야는 null", () => {
    expect(wiggleSprite("travel", manifest)).toBeNull();
  });
});

describe("wiggleKeyframes 한 방향", () => {
  it("6프레임을 1→6으로 넘기고, 끝나면 첫 프레임으로 돌아간다", () => {
    const frames = wiggleKeyframes(6, "forward");
    expect(frames.map((f) => f.transform)).toEqual([
      "translateX(0%)",
      "translateX(-16.6667%)",
      "translateX(-33.3333%)",
      "translateX(-50%)",
      "translateX(-66.6667%)",
      "translateX(-83.3333%)",
      "translateX(-83.3333%)",
    ]);
    expect(frames.at(-1)?.offset).toBe(1);
    expect(frames.slice(0, -1).every((f) => f.easing === "step-end")).toBe(true);
  });
  it("6프레임 왕복은 1-2-3-4-5-6-5-4-3-2", () => {
    expect(wiggleKeyframes(6, "pingpong")).toHaveLength(11);
  });
});

describe("wiggleTimingFor", () => {
  it("왕복은 한 장면 110ms로 3번, 끝나면 첫 프레임", () => {
    expect(wiggleTimingFor(4, "pingpong")).toEqual({ duration: 660, iterations: 3, fill: "none" });
  });
  it("한 방향은 1.5배 느리게(한 장면 165ms) 한 번만, 마지막 프레임에 멈춘다", () => {
    expect(wiggleTimingFor(6, "forward")).toEqual({ duration: 990, iterations: 1, fill: "forwards" });
  });
  it("어느 쪽도 5초를 넘지 않는다(WCAG 2.2.2)", () => {
    for (const [frames, sequence] of [
      [4, "pingpong"],
      [6, "forward"],
      [8, "pingpong"],
      [8, "forward"],
    ] as const) {
      const t = wiggleTimingFor(frames, sequence);
      expect(t.duration * t.iterations).toBeLessThan(5000);
    }
  });
});

describe("coverScrim", () => {
  it("분야 색으로 위 80% → 표지 34% 높이에서 70% → 50%에서 투명", () => {
    expect(coverScrim("travel")).toBe(
      "linear-gradient(to bottom, color-mix(in srgb, var(--color-cat-travel) 80%, transparent) 0%, color-mix(in srgb, var(--color-cat-travel) 70%, transparent) 68%, transparent 100%)",
    );
  });
});
