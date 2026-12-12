import Image from "next/image";
import { type CategorySlug, category, coverArt } from "@/lib/categories";
import { coverTitle, coverTitleSize } from "@/lib/format";
import { coverScrim, wiggleSprite } from "@/lib/wiggle";
import { WiggleArt } from "./wiggle-art";

/**
 * 사진 없는 항목의 표지. 모든 분야가 같은 판: 왼쪽 위 분야 이름, 그 아래 큰 제목(표지 폭에 비례).
 * 그림은 분야 동작 사진이 판 전체를 채우고(왼쪽 위는 분야 색으로 비어 있음), 아직 없는 분야는
 * 아래쪽 흰 반원 위에 클레이 3D 그림. 부모가 크기(2:3)를 정한다
 */
export function FeedCardTextCover({ slug, title }: { slug: CategorySlug; title: string }) {
  const c = category(slug);
  const wiggle = wiggleSprite(slug);
  return (
    <div className={`@container absolute inset-0 overflow-hidden ${c.bg} ${c.ink}`}>
      {wiggle ? (
        <>
          <WiggleArt {...wiggle} />
          {/* 가림막: 그림이 제목 자리로 올라와도 분야 이름·제목 대비가 4.5:1을 넘게 위쪽 절반을 분야 색으로 덮는다 */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-1/2"
            style={{ background: coverScrim(slug) }}
          />
        </>
      ) : (
        <>
          <span className="absolute -right-[30%] -bottom-[34%] aspect-square w-[118%] rounded-full bg-surface/55" />
          <Image
            src={coverArt(slug)}
            alt=""
            width={512}
            height={512}
            className="absolute -right-[5%] -bottom-[2%] h-auto w-[84%]"
          />
        </>
      )}
      <div className="relative flex flex-col p-[max(14px,7.3cqw)] pr-[max(18px,16cqw)]">
        <span className="text-tab-selected opacity-80">{c.name}</span>
        <p
          className="mt-[3.3cqw] line-clamp-5 break-keep text-text-cover-title"
          style={{ fontSize: coverTitleSize(title) }}
        >
          {coverTitle(title)}
        </p>
      </div>
    </div>
  );
}
