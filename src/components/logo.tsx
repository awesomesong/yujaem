// YUJAEM 워드마크(venture/design/mockups/logo.html이 그리는 모양). 글자 #111, U 위 분홍 공 두 개는 로고 안에서만 쓰는 색
const STROKE = {
  fill: "none",
  stroke: "#111111",
  strokeWidth: 31.535,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function Logo({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="-25.768 -90.639 808.941 216.406"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <g transform="skewX(-10) translate(10 0)">
        <path {...STROKE} d="M0 0L43.243 50V100M86.486 0L43.243 50" />
        <path {...STROKE} d="M130.184 0V56.757A43.243 43.243 0 0 0 216.67 56.757V0" />
        <path {...STROKE} d="M346.854 0V56.757A43.243 43.243 0 0 1 260.368 56.757" />
        <path {...STROKE} d="M390.551 100V43.243A43.243 43.243 0 0 1 477.038 43.243V100M390.551 62H477.038" />
        <path {...STROKE} d="M607.222 0H520.735V100H607.222M520.735 50H589.924" />
        <path {...STROKE} d="M650.919 100V0L694.162 62L737.405 0V100" />
        <circle cx="150.875" cy="-43.319" r="19.552" fill="#F2559B" />
        <circle cx="195.979" cy="-43.319" r="19.552" fill="#F2559B" />
      </g>
    </svg>
  );
}
