-- 무료 판정 규칙이 바뀌어, 저장된 축제·문화정보도 새 규칙으로 한 번 다시 고른다(docs/tech/collection.md 3절).
-- 수집은 원본(raw)이 달라진 항목만 고치므로 원본에 표시를 남긴다. 다음 수집이 다시 쓰면 표시는 사라지고,
-- 저장해 둔 상세를 그대로 써서 출처를 더 부르지 않는다
update public.items
set raw = raw || '{"refresh": true}'
where source_id in ('culture-info', 'tour-festival')
  and (ends_on is null or ends_on >= (now() at time zone 'Asia/Seoul')::date);

-- 요금 글이 애매해 거른 행사. 저장하지 않는 행사라 잘못 거른 것을 여기서 찾는다
alter table public.collect_runs
  add column unclear_fees text[] not null default '{}';
comment on column public.collect_runs.rejected is '거른 이유별 수. 예: {"유료": 12, "끝남": 3}';
comment on column public.collect_runs.unclear_fees is '요금 글에 무료가 있는데도 거른 행사. ''제목 | 요금 글'' 한 줄씩';
