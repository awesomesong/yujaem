-- 같은 행사는 가장 조심스러운 요금 판정을 따른다(docs/tech/collection.md 3절).
-- 전에는 사진과 먼저 받은 순서만 봐서, 원문에서 유료로 확인해 숨긴 행사가 다른 출처의 사본으로 다시 '무료'로 보이고 '유료 체험' 딱지도 빠졌다.
-- 묶는 기준(제목·시작일·시·군·구, 취업은 job_title_key)과 사진·먼저 받은 순서는 20261217000200_youth_policy_source.sql과 같다
create or replace function public.mark_duplicates() returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  with event as (
    select
      i.id, i.status, i.check_reason, i.conditions, i.image_url, i.first_seen_at, i.category, i.ends_on,
      case
        when i.category = 'job' then 'job|' || coalesce(i.sigungu_code, i.sido_code, '전국') || '|'
          || public.job_title_key(i.title, s.sido_name, r.sigungu_name)
        when i.starts_on is null or i.sigungu_code is null then i.id::text
        else regexp_replace(lower(i.title), '\s+', '', 'g') || '|' || i.starts_on || '|' || i.sigungu_code
      end as same_event
    from public.items i
    left join public.regions r on r.sigungu_code = i.sigungu_code
    left join (select distinct sido_code, sido_name from public.regions) s on s.sido_code = i.sido_code
    where i.status in ('visible', 'duplicate', 'flagged')
      and (i.ends_on is null or i.ends_on >= (now() at time zone 'Asia/Seoul')::date)
  ),
  ranked as (
    select
      id,
      status,
      check_reason is not distinct from '유료 문구' as paid,
      -- 하나라도 원문에서 유료로 확인됐으면 사본도 보이지 않는다. 죽은 링크는 그 출처만의 문제라 세지 않는다
      bool_or(check_reason is not distinct from '유료 문구') over (partition by same_event) as event_paid,
      row_number() over (
        partition by same_event
        order by
          status = 'flagged',
          (conditions @> '{유료 체험}' or check_reason is not distinct from '유료 체험') desc,
          (image_url is not null) desc, first_seen_at,
          (category = 'job' and ends_on is null), id
      ) as rank
    from event
  ),
  decided as (
    select
      id,
      case
        -- 유료로 확인된 것은 숨긴 채 날마다 다시 점검받는다(사라졌다 돌아와 수집이 되살려도)
        when paid or status = 'flagged' then 'flagged'
        when rank = 1 and not event_paid then 'visible'
        else 'duplicate'
      end::public.item_status as status
    from ranked
  )
  update public.items i
  set status = decided.status
  from decided
  where i.id = decided.id and i.status <> decided.status;
end;
$$;
