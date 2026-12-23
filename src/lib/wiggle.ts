// 사진 없는 표지의 움직이는 그림(docs/design/DESIGN.md FeedCardTextCover, docs/decisions/0004-motion-photo-cover-art.md).
// 원본은 docs/design/assets/wiggle/, 생성 스크립트(scripts/gen_wiggle.py)가 manifest.json에 분야별 스프라이트를 적는다
import generated from "../../docs/design/assets/wiggle/manifest.json";
import type { CategorySlug } from "./categories";

type Sequence = "pingpong" | "forward";
type SpriteFile = { file: string; width: number; height: number };
type WiggleEntry = SpriteFile & { frames?: number; sequence?: Sequence; large?: SpriteFile };
type WiggleManifest = Partial<Record<CategorySlug, WiggleEntry>>;

// JSON을 import하면 sequence가 string으로 잡혀서, 생성 스크립트가 쓰는 모양으로 읽는다
const fromScript = generated as WiggleManifest;

/** 프레임 수를 적지 않은 스프라이트의 프레임 수 */
export const WIGGLE_FRAMES = 4;

/** 표지가 화면에 이만큼 보이면 움직인다 */
export const WIGGLE_VISIBLE_RATIO = 0.3;

/**
 * 한 장면을 보여 주는 시간과 반복 횟수. 왕복(위글그램)은 빠르게 3번 흔들고 첫 프레임으로,
 * 한 방향(동작)은 1.5배 느리게 한 번 보여 주고 끝 장면(예: 뒤집힌 달걀)에 멈춘다
 */
const PLAY = {
  pingpong: { stepMs: 110, iterations: 3, fill: "none" },
  forward: { stepMs: 165, iterations: 1, fill: "forwards" },
} as const;

const path = (file: string) => `/design/wiggle/${file}`;

/** 분야 스프라이트(작은 그림 경로·크기). 아직 없으면 null → 클레이 표지 */
export function wiggleArt(slug: CategorySlug, manifest: WiggleManifest = fromScript) {
  const entry = manifest[slug];
  if (!entry) return null;
  return { src: path(entry.file), width: entry.width, height: entry.height };
}

/** 분야 스프라이트 전체: 프레임 수, 재생 방향(왕복·한 방향), 큰 화면용 그림 */
export function wiggleSprite(slug: CategorySlug, manifest: WiggleManifest = fromScript) {
  const entry = manifest[slug];
  if (!entry) return null;
  return {
    src: path(entry.file),
    width: entry.width,
    height: entry.height,
    frames: entry.frames ?? WIGGLE_FRAMES,
    sequence: entry.sequence ?? "pingpong",
    srcLarge: entry.large ? path(entry.large.file) : null,
    largeWidth: entry.large?.width ?? null,
  };
}

/** 밖에 있다가 들어왔을 때만 움직인다. 보이는 동안 다시 움직이지 않는다 */
export function shouldStartWiggle({ wasVisible, ratio }: { wasVisible: boolean; ratio: number }) {
  return !wasVisible && ratio >= WIGGLE_VISIBLE_RATIO;
}

function frameOrder(frames: number, sequence: Sequence) {
  const forward = Array.from({ length: frames }, (_, i) => i);
  if (sequence === "forward") return [...forward, frames - 1];
  return [...forward, ...forward.slice(1, -1).reverse(), 0];
}

const shift = (frame: number, frames: number) => {
  const x = Number(((-100 / frames) * frame).toFixed(4));
  return `translateX(${x === 0 ? 0 : x}%)`;
};

/**
 * 왕복(1-2-3-4-3-2)이나 한 방향(1→6). 프레임 사이는 섞지 않고 끊어서 바꾼다.
 * 마지막 키프레임은 끝 시각을 정한다. 끝난 뒤 어느 프레임에 서는지는 wiggleTimingFor의 fill
 */
export function wiggleKeyframes(frames = WIGGLE_FRAMES, sequence: Sequence = "pingpong"): Keyframe[] {
  const order = frameOrder(frames, sequence);
  const last = order.length - 1;
  return order.map((frame, i) => ({
    transform: shift(frame, frames),
    offset: i / last,
    ...(i < last && { easing: "step-end" }),
  }));
}

/** 장면 수 × 한 장면 시간. 어느 쪽도 5초를 넘지 않아 멈춤 버튼이 필요 없다(WCAG 2.2.2) */
export function wiggleTimingFor(frames = WIGGLE_FRAMES, sequence: Sequence = "pingpong") {
  const { stepMs, iterations, fill } = PLAY[sequence];
  const steps = frameOrder(frames, sequence).length - 1;
  return { duration: stepMs * steps, iterations, fill } satisfies KeyframeAnimationOptions;
}

/** 4프레임 왕복의 타이밍(한 왕복 660ms × 3번 ≈ 2초) */
export const wiggleTiming = wiggleTimingFor();

/**
 * 동작 사진 위 가림막(표지 위쪽 절반). 그림이 제목 자리로 올라와도 분야 이름·제목 대비가 4.5:1을 넘는다.
 * 9개 분야 모든 프레임의 실제 화소로 잰 값: 제목 최저 5.3:1, 분야 이름 최저 5.2:1(40자 제목 3줄, 폭 175px)
 */
export function coverScrim(slug: CategorySlug) {
  const color = (percent: number) => `color-mix(in srgb, var(--color-cat-${slug}) ${percent}%, transparent)`;
  return `linear-gradient(to bottom, ${color(80)} 0%, ${color(70)} 68%, transparent 100%)`;
}
