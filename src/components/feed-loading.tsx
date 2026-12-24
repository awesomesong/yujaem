import { Logo } from "./logo";
import { SkeletonCards, SkeletonLine } from "./skeleton-cards";

/** 첫 화면을 불러오는 동안 보이는 자리 화면(DESIGN.md FeedLoading). 본문이 오면 카드 자리가 밀리지 않게 실제 치수를 따른다 */
export function FeedLoading({ variant = "feed" }: { variant?: "feed" | "saved" }) {
  return (
    <>
      <p role="status" className="sr-only">
        불러오는 중이에요
      </p>
      <div aria-hidden="true">
        <div className="border-divider md:border-b">
          <div className="flex h-(--c-app-header-phone-height) items-center gap-1 pr-1.5 pl-4 md:mx-auto md:h-(--c-app-header-height) md:max-w-container md:gap-5 md:px-margin">
            <Logo className="h-5.5 w-auto md:h-7.5" />
            <Bone className="h-(--c-region-button-phone-height) w-20 rounded-full md:h-(--c-region-button-height) md:w-30" />
            <span className="flex-1" />
            <div className="flex size-10 items-center justify-center md:size-11">
              <Bone className="size-6 rounded-full" />
            </div>
            <Bone className="h-(--c-region-button-phone-height) w-16 rounded-full md:h-(--c-button-primary-sm-height) md:w-20" />
          </div>
        </div>
        {variant === "feed" ? <FeedTop /> : <SavedTop />}
        <div className="px-margin-phone pb-16 md:mx-auto md:max-w-container md:px-margin">
          <SkeletonCards />
        </div>
      </div>
    </>
  );
}

/** 화면 제목, 검색 칸, 분야 막대, (PC) 목록 제목 */
function FeedTop() {
  return (
    <>
      <div className="px-margin-phone pt-3 md:mx-auto md:max-w-container md:px-margin md:pt-8">
        <div className="mb-4 text-headline-md md:mb-6 md:text-headline-display">
          <SkeletonLine bone="h-4.5 w-36 md:h-6 md:w-80" />
          <SkeletonLine className="md:hidden" bone="h-4.5 w-32" />
        </div>
        <Bone className="h-(--c-search-field-height) rounded-full" />
      </div>
      {/* 높이는 CategoryFilter 막대(아이콘 + 이름 + 안쪽 여백)와 같다 */}
      <div className="px-3 pt-1.5 pb-2.5 md:mx-auto md:max-w-container md:px-margin md:pt-5 md:pb-1">
        <Bone className="h-[69px] rounded-lg md:h-[73px] md:w-[640px]" />
      </div>
      <div className="px-margin-phone pt-3 md:mx-auto md:max-w-container md:px-margin md:pt-7">
        <SkeletonLine className="mb-3.5 hidden text-title-lg md:flex" bone="h-4 w-24" />
      </div>
    </>
  );
}

/** '저장함' 제목 + 개수, 오른쪽 정렬 버튼 */
function SavedTop() {
  return (
    <div className="px-margin-phone pt-4 md:mx-auto md:max-w-container md:px-margin md:pt-8">
      <div className="mb-4 flex h-touch items-center justify-between md:mb-6">
        <Bone className="h-4.5 w-24 rounded-md md:h-6 md:w-30" />
        <Bone className="h-4 w-22 rounded-md" />
      </div>
    </div>
  );
}

/** 회색 자리 하나 */
function Bone({ className }: { className: string }) {
  return <div className={`skeleton ${className}`} />;
}
