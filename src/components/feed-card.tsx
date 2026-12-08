import Image from "next/image";
import Link from "next/link";
import { category } from "@/lib/categories";
import { dateLine, ddayLabel } from "@/lib/format";
import { type FeedItem, imageFitClass } from "@/lib/item";
import { FeedCardTextCover } from "./feed-card-text-cover";

type Props = {
  item: FeedItem;
  href: string;
  /** 한국 시간 오늘 'YYYY-MM-DD'. D-day 딱지와 '기간 종료'를 가른다 */
  today: string;
  /** 포스터 오른쪽 위에 놓을 SaveButton */
  saveButton?: React.ReactNode;
  /** 저장함에서만: 7일 안에 끝나면 D-숫자 딱지 */
  showDday?: boolean;
  /** 저장함에서만: 출처에서 끝났거나 사라진 항목도 '기간 종료'로 */
  ended?: boolean;
};

/** 카드 전체가 상세로 가는 링크. 글은 card-copy.md 규칙대로 출처 칸의 사실만 */
export function FeedCard({ item, href, today, saveButton, showDday = false, ended: endedProp }: Props) {
  const c = category(item.category);
  const ended = endedProp || (item.endsOn !== null && item.endsOn < today);
  const dday = showDday && !ended ? ddayLabel(item.endsOn, today) : null;
  const isBook = item.category === "book";

  return (
    <article className="relative flex flex-col gap-1">
      <div className={`relative mb-1.5 aspect-[2/3] overflow-hidden rounded-md ${ended ? "grayscale" : ""}`}>
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            unoptimized
            alt=""
            fill
            sizes="(min-width: 768px) 260px, 50vw"
            className={imageFitClass(item)}
          />
        ) : (
          <FeedCardTextCover slug={item.category} title={item.title} />
        )}
      </div>
      <span className={`text-label-md ${ended ? "text-on-surface-muted" : c.ink}`}>{c.name}</span>
      <h3 className={`line-clamp-2 text-title-md ${ended ? "text-on-surface-muted" : "text-on-surface"}`}>
        <Link href={href} className="after:absolute after:inset-0">
          {item.title}
        </Link>
      </h3>
      {!isBook && <span className="text-label-sm text-on-surface-muted">{dateLine(item)}</span>}
      <span className="text-label-sm text-on-surface-muted">{item.place}</span>
      {ended ? (
        <Tags>
          <Tag className="bg-surface-section text-on-surface-secondary">기간 종료</Tag>
        </Tags>
      ) : (
        (dday || item.tags.length > 0) && (
          <Tags>
            {dday && <Tag className="bg-selected text-on-selected">{dday}</Tag>}
            {item.tags.map((tag) => (
              <Tag key={tag} className={`${c.bg} ${c.ink}`}>
                {tag}
              </Tag>
            ))}
          </Tags>
        )
      )}
      {saveButton && <div className="absolute top-1 right-1 z-10">{saveButton}</div>}
    </article>
  );
}

function Tags({ children }: { children: React.ReactNode }) {
  return <div className="mt-0.5 flex flex-wrap gap-1">{children}</div>;
}

function Tag({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={`rounded-full px-2 py-0.75 text-label-md ${className}`}>{children}</span>;
}
