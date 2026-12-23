// 불러오는 동안 보이는 회색 카드 격자(DESIGN.md SearchResultsLoading·FeedLoading). 검색 결과와 첫 화면이 같이 쓴다
// 모양은 피드 카드와 같은 치수라 본문이 와도 밀리지 않는다. 회색은 divider(surface-section은 흰 바탕에서 거의 안 보여 빈 화면처럼 읽힌다)
import { FeedList } from "./feed-list";

// 카드마다 제목 줄 길이를 조금씩 다르게(두 줄인 카드도 섞임)
const TITLE_LINES = [["w-11/12", "w-7/12"], ["w-9/12"], ["w-10/12", "w-5/12"], ["w-8/12"], ["w-11/12"]];
const CARDS = Array.from({ length: 8 }, (_, i) => ({ id: i, title: TITLE_LINES[i % TITLE_LINES.length] }));

export function SkeletonCards() {
  return (
    <FeedList>
      {CARDS.map((card) => (
        <div key={card.id} className="flex flex-col gap-1">
          <div data-testid="skeleton-poster" className="skeleton mb-1.5 aspect-[2/3] rounded-md" />
          <SkeletonLine className="text-label-md" bone="h-3 w-4/12" />
          {card.title.map((width) => (
            <SkeletonLine key={width} className="text-title-sm" bone={`h-3.5 ${width}`} />
          ))}
          <SkeletonLine className="text-label-sm" bone="h-3 w-7/12" />
          <SkeletonLine className="text-label-sm" bone="h-3 w-5/12" />
        </div>
      ))}
    </FeedList>
  );
}

/** 글 한 줄 자리: 글자 토큰의 줄 높이(1lh)를 그대로 차지하고 그 가운데에 막대를 둔다 */
export function SkeletonLine({ className = "", bone }: { className?: string; bone: string }) {
  return (
    <div className={`flex h-[1lh] items-center ${className}`}>
      <div className={`skeleton rounded-md ${bone}`} />
    </div>
  );
}
