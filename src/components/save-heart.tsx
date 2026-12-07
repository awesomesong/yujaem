// 하트 그림 하나. off는 속 빈 on-surface 선, on은 accent로 속까지 채움. 바탕에 따라 색을 바꾸지 않는다
export function SaveHeart({ on, size = 24 }: { on: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={on ? "fill-accent stroke-accent" : "fill-none stroke-on-surface"}
      strokeWidth={2}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}
