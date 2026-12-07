-- 조각 3 출처 다섯 곳과 출처끼리 겹친 행사 정리. 고르기 규칙은 venture/docs/tech/collection.md 3절
insert into public.sources (id, name, credit) values
  ('public-events', '전국공연행사정보표준데이터', '공공데이터포털 전국공연행사정보'),
  ('culture-info', '한눈에보는문화정보', '한국문화정보원 한눈에보는문화정보'),
  ('tour-festival', '한국관광공사 국문 관광정보(축제)', '한국관광공사'),
  ('seoul-booking-culture', '서울 공공서비스예약 문화행사', '서울시 공공서비스예약'),
  ('seoul-booking-sport', '서울 공공서비스예약 체육시설', '서울시 공공서비스예약')
on conflict (id) do nothing;

-- 제목(띄어쓰기 무시)·시작일·시·군·구가 같은 visible·duplicate 항목 중 하나만 visible.
-- 사진 있는 것, 그다음 먼저 받은 것. 사람이 숨긴(hidden)·끝난·사라진 항목은 건드리지 않는다.
-- 남긴 쪽이 끝나거나 사라지면 다음 실행에서 남은 duplicate가 visible로 돌아온다
create or replace function public.mark_duplicates() returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  with live as (
    select
      id,
      status,
      row_number() over (
        partition by case
          when starts_on is null or sigungu_code is null then id::text
          else regexp_replace(lower(title), '\s+', '', 'g') || '|' || starts_on || '|' || sigungu_code
        end
        order by (image_url is not null) desc, first_seen_at, id
      ) as rank
    from public.items
    where status in ('visible', 'duplicate')
      and (ends_on is null or ends_on >= (now() at time zone 'Asia/Seoul')::date)
  )
  update public.items i
  set status = case when live.rank = 1 then 'visible' else 'duplicate' end::public.item_status
  from live
  where i.id = live.id
    and i.status <> case when live.rank = 1 then 'visible' else 'duplicate' end::public.item_status;
end;
$$;

revoke execute on function public.mark_duplicates() from public, anon, authenticated;
grant execute on function public.mark_duplicates() to service_role;
