import Link from "next/link";
import { notFound } from "next/navigation";
import { screens } from "./screens";

export const metadata = { title: "디자인 보드", robots: { index: false } };

export default function Board() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="min-h-screen bg-surface-section px-margin-phone py-8 md:px-margin">
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-headline-md">디자인 보드 · {screens.length}</h1>
          <Link className="text-title-md underline" href="/dev/components">
            컴포넌트 견본
          </Link>
        </header>
        {screens.map(({ label, width, height }, i) => {
          const title = `${i + 1}. ${label} · ${width === 390 ? "휴대폰" : "PC"}`;
          const src = `/dev/board/${i + 1}`;
          return (
            <section key={src} id={`screen-${i + 1}`} className="mb-12">
              <h2 className="mb-3 text-title-md">
                <a href={src} target="_blank" rel="noreferrer">
                  {title}{" "}
                  <span className="text-label-lg text-on-surface-muted">
                    {width} × {height}
                  </span>
                </a>
              </h2>
              {/* 기기 안의 CSS 픽셀은 그대로 두고, 기기 바깥에서만 축소한다. */}
              <div
                className="min-h-0 overflow-clip [container-type:inline-size]"
                style={{ maxWidth: width, aspectRatio: `${width} / var(--board-height, ${height})` }}
              >
                <iframe
                  src={src}
                  title={title}
                  loading="lazy"
                  width={width}
                  height={height}
                  className="block max-w-none origin-top-left bg-surface"
                  style={{ transform: `scale(calc(100cqw / ${width}px))` }}
                />
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
