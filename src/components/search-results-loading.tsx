// 검색 결과를 기다리는 동안 결과 자리에 보이는 회색 카드(DESIGN.md SearchResultsLoading, spec.md 수용 조건 7)
// 모양은 피드 카드와 같은 치수라 결과가 와도 밀리지 않는다. 회색은 divider(surface-section은 흰 바탕에서 거의 안 보여 빈 화면처럼 읽힌다)
import { FeedList } from "./feed-list";

// 카드마다 제목 줄 길이를 조금씩 다르게(두 줄인 카드도 섞임)
const TITLE_LINES = [["w-11/12", "w-7/12"], ["w-9/12"], ["w-10/12", "w-5/12"], ["w-8/12"], ["w-11/12"]];
const CARDS = Array.from({ length: 8 }, (_, i) => ({ id: i, title: TITLE_LINES[i % TITLE_LINES.length] }));

export function SearchResultsLoading() {
  return (
    <div className="px-margin-phone pt-3 pb-16 md:mx-auto md:max-w-container md:px-margin md:pt-7">
      <p role="status" className="sr-only">
        불러오는 중이에요
      </p>
      <div aria-hidden="true">
        <Line className="mb-3 text-label-xl" bone="h-3.5 w-24" />
        <FeedList>
          {CARDS.map((card) => (
            <div key={card.id} data-testid="search-skeleton-card" className="flex flex-col gap-1">
              <div className="skeleton mb-1.5 aspect-[2/3] rounded-md" />
              <Line className="text-label-md" bone="h-3 w-4/12" />
              {card.title.map((width) => (
                <Line key={width} className="text-title-sm" bone={`h-3.5 ${width}`} />
              ))}
              <Line className="text-label-sm" bone="h-3 w-7/12" />
              <Line className="text-label-sm" bone="h-3 w-5/12" />
            </div>
          ))}
        </FeedList>
      </div>
    </div>
  );
}

/** 글 한 줄 자리: 글자 토큰의 줄 높이(1lh)를 그대로 차지하고 그 가운데에 막대를 둔다 */
function Line({ className = "", bone }: { className?: string; bone: string }) {
  return (
    <div className={`flex h-[1lh] items-center ${className}`}>
      <div className={`skeleton rounded-md ${bone}`} />
    </div>
  );
}
