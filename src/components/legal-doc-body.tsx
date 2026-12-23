// 이용약관·개인정보 처리방침 본문(design/account-screens.md LegalPage). 블록은 src/lib/legal-doc.ts가 만든다
import Link from "next/link";
import type { Block, Inline, ListItem } from "@/lib/legal-doc";

function Text({ parts }: { parts: Inline[] }) {
  return parts.map((p, i) => {
    const key = `${i}-${p.text}`;
    if (p.kind === "bold")
      return (
        <strong key={key} className="font-bold">
          {p.text}
        </strong>
      );
    if (p.kind === "link") {
      const cls = "font-semibold text-on-surface underline underline-offset-2 break-all";
      return p.href.startsWith("/") ? (
        <Link key={key} href={p.href} className={cls}>
          {p.text}
        </Link>
      ) : (
        <a
          key={key}
          href={p.href}
          className={cls}
          {...(p.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}
        >
          {p.text}
        </a>
      );
    }
    return <span key={key}>{p.text}</span>;
  });
}

function Items({
  items,
  ordered,
  start = 1,
  nested = false,
}: {
  items: ListItem[];
  ordered: boolean;
  start?: number;
  nested?: boolean;
}) {
  const Tag = ordered ? "ol" : "ul";
  const marker = ordered ? "list-decimal" : nested ? "list-[circle]" : "list-disc";
  return (
    <Tag
      start={ordered && start !== 1 ? start : undefined}
      className={`${marker} flex flex-col gap-1.5 pl-5 ${nested ? "mt-1.5" : "mb-4"}`}
    >
      {items.map((it, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 고정된 문서 글이라 순서가 바뀌지 않는다
        <li key={`${i}-${it.text[0]?.text ?? ""}`}>
          <Text parts={it.text} />
          {it.children.length > 0 && <Items items={it.children} ordered={false} nested />}
          {it.after.map((p) => (
            <p key={p.map((t) => t.text).join("")} className="mt-1.5">
              <Text parts={p} />
            </p>
          ))}
        </li>
      ))}
    </Tag>
  );
}

const CELL = "border-t border-divider px-2.5 py-2 align-top text-on-surface-secondary";

export function LegalDocBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="text-body-md text-on-surface">
      {blocks.map((b, i) => {
        const key = `${b.kind}-${i}`;
        switch (b.kind) {
          case "section":
            return (
              <h2 key={key} id={b.id} className="mt-10 mb-3 scroll-mt-6 text-title-lg first:mt-0">
                {b.title}
              </h2>
            );
          case "heading":
            return (
              <h3 key={key} className="mt-6 mb-2 text-title-md">
                <Text parts={b.text} />
              </h3>
            );
          case "paragraph":
            return (
              <p key={key} className="mb-3">
                <Text parts={b.text} />
              </p>
            );
          case "list":
            return <Items key={key} items={b.items} ordered={b.ordered} start={b.start} />;
          case "table":
            return (
              <div key={key} className="mb-4">
                {/* 옆으로 넘기는 표는 키보드로도 넘길 수 있게 초점을 받고 이름을 가진다(WCAG 2.1.1, axe scrollable-region-focusable) */}
                <section
                  className="overflow-x-auto rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
                  // biome-ignore lint/a11y/noNoninteractiveTabindex: 넘기는 영역은 키보드 초점이 있어야 화살표로 넘길 수 있다
                  tabIndex={0}
                  aria-label={`표: ${b.head.map((c) => c.map((part) => part.text).join("")).join(", ")}`}
                >
                  <table className="min-w-(--c-legal-table-width) border-collapse text-left text-body-sm md:min-w-0">
                    <thead>
                      <tr>
                        {b.head.map((c, n) => (
                          // biome-ignore lint/suspicious/noArrayIndexKey: 고정된 문서 글이라 순서가 바뀌지 않는다
                          <th key={`h${n}`} scope="col" className="bg-surface-section px-2.5 py-2 font-semibold">
                            <Text parts={c} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {b.rows.map((row, r) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: 고정된 문서 글이라 순서가 바뀌지 않는다
                        <tr key={`r${r}`}>
                          {row.map((c, n) => (
                            // biome-ignore lint/suspicious/noArrayIndexKey: 고정된 문서 글이라 순서가 바뀌지 않는다
                            <td key={`c${n}`} className={CELL}>
                              <Text parts={c} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
                <p className="mt-1.5 text-label-sm text-on-surface-muted md:hidden">표는 옆으로 넘겨 볼 수 있어요</p>
              </div>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
