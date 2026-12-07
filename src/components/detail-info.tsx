import { AudienceIcon, CalendarIcon, ClockIcon, PinIcon } from "./icons";

export type DetailRow = {
  kind: "date" | "time" | "place" | "audience";
  value: string;
};

const ROW = {
  date: { name: "날짜", Icon: CalendarIcon },
  time: { name: "시간", Icon: ClockIcon },
  place: { name: "장소", Icon: PinIcon },
  audience: { name: "대상", Icon: AudienceIcon },
} as const;

/** 상세 정보 줄. 출처에 없는 칸은 부모가 줄째 뺀다 */
export function DetailInfo({ rows }: { rows: DetailRow[] }) {
  return (
    <dl className="flex flex-col gap-3.5 md:gap-4.5">
      {rows.map(({ kind, value }) => {
        const { name, Icon } = ROW[kind];
        return (
          <div key={kind} className="flex items-start gap-3">
            <Icon size={20} className="flex-none text-on-surface-muted" />
            <dt className="w-11 flex-none text-label-xl leading-5 text-on-surface-muted">{name}</dt>
            <dd className="text-body-md leading-5">{value}</dd>
          </div>
        );
      })}
    </dl>
  );
}
