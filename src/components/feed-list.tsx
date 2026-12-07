/** 포스터 격자. 휴대폰 2열, 넓으면 220px 이상 칸으로 4~5열. 더 불러오기는 조각 1에서 끝에 붙인다 */
export function FeedList({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-x-gutter-phone gap-y-lg md:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] md:gap-x-gutter md:gap-y-xl">
        {children}
      </div>
      {footer}
    </div>
  );
}
