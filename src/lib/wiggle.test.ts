import { describe, expect, it } from "vitest";
import { shouldStartWiggle, WIGGLE_FRAMES, wiggleArt, wiggleKeyframes, wiggleTiming } from "./wiggle";

// 규칙: docs/design/DESIGN.md FeedCardTextCover, docs/decisions/0004-motion-photo-cover-art.md
describe("wiggleArt", () => {
  const manifest = { study: { file: "study.3f9a1c.webp", width: 2048, height: 768 } };

  it("manifest에 있는 분야는 해시 붙은 스프라이트 경로와 크기", () => {
    expect(wiggleArt("study", manifest)).toEqual({ src: "/design/wiggle/study.3f9a1c.webp", width: 2048, height: 768 });
  });
  it("아직 만들지 않은 분야는 null(기존 클레이 표지를 쓴다)", () => {
    expect(wiggleArt("travel", manifest)).toBeNull();
  });
});

describe("shouldStartWiggle", () => {
  it("밖에 있다가 30% 이상 보이면 흔든다", () => {
    expect(shouldStartWiggle({ wasVisible: false, ratio: 0.3 })).toBe(true);
    expect(shouldStartWiggle({ wasVisible: false, ratio: 0.8 })).toBe(true);
  });
  it("30%보다 적게 보이면 흔들지 않는다", () => {
    expect(shouldStartWiggle({ wasVisible: false, ratio: 0.29 })).toBe(false);
  });
  it("이미 보이는 동안에는 다시 흔들지 않는다(나갔다 다시 들어올 때만)", () => {
    expect(shouldStartWiggle({ wasVisible: true, ratio: 1 })).toBe(false);
  });
});

describe("wiggleKeyframes", () => {
  it("4프레임을 1-2-3-4-3-2 왕복으로 넘기고 프레임 사이는 끊어서 바꾼다", () => {
    const frames = wiggleKeyframes();
    expect(frames.map((f) => f.transform)).toEqual([
      "translateX(0%)",
      "translateX(-25%)",
      "translateX(-50%)",
      "translateX(-75%)",
      "translateX(-50%)",
      "translateX(-25%)",
      "translateX(0%)",
    ]);
    expect(frames.slice(0, -1).every((f) => f.easing === "step-end")).toBe(true);
    expect(frames[0].offset).toBe(0);
    expect(frames.at(-1)?.offset).toBe(1);
  });
  it("프레임 수와 왕복 길이가 맞다", () => {
    expect(WIGGLE_FRAMES).toBe(4);
    expect(wiggleKeyframes()).toHaveLength(2 * (WIGGLE_FRAMES - 1) + 1);
  });
});

describe("wiggleTiming", () => {
  it("약 2초 흔들고 멈춘다: WCAG 2.2.2 때문에 5초를 넘지 않는다", () => {
    const { duration, iterations } = wiggleTiming;
    const total = duration * iterations;
    expect(total).toBeGreaterThanOrEqual(1500);
    expect(total).toBeLessThanOrEqual(2500);
    expect(total).toBeLessThan(5000);
  });
  it("끝나면 첫 프레임으로 돌아간다(채움 없음)", () => {
    expect(wiggleTiming.fill).toBe("none");
  });
});
