// 사진 없는 표지의 위글그램(docs/design/DESIGN.md FeedCardTextCover, docs/decisions/0002-wiggle-cover-art.md).
// 원본은 docs/design/assets/wiggle/, 생성 스크립트가 manifest.json에 분야별 스프라이트 이름을 적는다
import generated from "../../docs/design/assets/wiggle/manifest.json";
import type { CategorySlug } from "./categories";

type WiggleEntry = { file: string; width: number; height: number };
type WiggleManifest = Partial<Record<CategorySlug, WiggleEntry>>;

/** 가로로 붙은 프레임 수 */
export const WIGGLE_FRAMES = 4;

/** 표지가 화면에 이만큼 보이면 흔든다 */
export const WIGGLE_VISIBLE_RATIO = 0.3;

/** 분야 위글그램 스프라이트. 아직 없으면 null → 클레이 표지 */
export function wiggleArt(slug: CategorySlug, manifest: WiggleManifest = generated) {
  const entry = manifest[slug];
  if (!entry) return null;
  return { src: `/design/wiggle/${entry.file}`, width: entry.width, height: entry.height };
}

/** 밖에 있다가 들어왔을 때만 흔든다. 보이는 동안 다시 흔들지 않는다 */
export function shouldStartWiggle({ wasVisible, ratio }: { wasVisible: boolean; ratio: number }) {
  return !wasVisible && ratio >= WIGGLE_VISIBLE_RATIO;
}

/** 1-2-3-4-3-2 왕복. 프레임 사이는 섞지 않고 끊어서 바꾼다 */
export function wiggleKeyframes(): Keyframe[] {
  const forward = Array.from({ length: WIGGLE_FRAMES }, (_, i) => i);
  const order = [...forward, ...forward.slice(1, -1).reverse(), 0];
  const last = order.length - 1;
  return order.map((frame, i) => ({
    transform: `translateX(${frame === 0 ? 0 : -(100 / WIGGLE_FRAMES) * frame}%)`,
    offset: i / last,
    ...(i < last && { easing: "step-end" }),
  }));
}

/** 한 왕복 660ms × 3번 ≈ 2초. 5초를 넘지 않아 멈춤 버튼이 필요 없다(WCAG 2.2.2) */
export const wiggleTiming = { duration: 660, iterations: 3, fill: "none" } satisfies KeyframeAnimationOptions;
