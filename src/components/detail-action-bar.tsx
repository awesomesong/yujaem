import { endLine } from "@/lib/format";

/** 상세의 '무료·기간 / 저장 / 원문' 줄. 휴대폰은 화면 아래 고정, PC는 정보 줄 아래 본문 안. 고르는 것이 유료면 '입장 무료' */
export function DetailActionBar({
  price = "무료",
  endsOn,
  periodUnclear,
  saveButton,
  sourceLink,
}: {
  price?: string;
  endsOn: string | null;
  periodUnclear?: boolean;
  saveButton: React.ReactNode;
  sourceLink: React.ReactNode;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex h-(--c-detail-action-bar-height) items-center gap-2.5 border-t border-divider bg-surface px-(--c-detail-action-bar-padding) pb-2 md:static md:mt-7 md:h-auto md:border-0 md:p-0">
      <div className="flex min-w-19 flex-none flex-col gap-0.5 md:mr-3">
        <b className="text-body-strong">{price}</b>
        <span className="text-label-sm text-on-surface-muted">{endLine(endsOn, periodUnclear)}</span>
      </div>
      {saveButton}
      {sourceLink}
    </div>
  );
}
