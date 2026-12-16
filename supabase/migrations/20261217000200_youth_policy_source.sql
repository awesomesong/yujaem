-- 조각 12 온통청년 출처와, 취업 두 출처의 같은 사업을 카드 한 장으로. 규칙은 docs/tech/collection.md 3절
insert into public.sources (id, name, credit) values ('youth-policy', '온통청년 청년정책', '온통청년')
on conflict (id) do nothing;

-- 취업 사업 이름에서 출처마다 다르게 붙는 것(해, 앞의 지역 이름, '지원사업'·'운영' 같은 꼬리)을 뗀다
-- 괄호 안은 남긴다: '(인천환경공단)청년 인턴'과 '(인천교통공사)청년 인턴'은 다른 모집이다
-- '(평택시) 2026년 청년 면접정장 무료대여 서비스' = '평택시 청년 면접정장 대여' → '청년면접정장대여'
create function public.job_title_key(title text, sido_name text, sigungu_name text) returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  whole text := regexp_replace(lower(title), '[^가-힣a-z0-9]', '', 'g');
  key text := regexp_replace(lower(title), '20[0-9]{2}년?|무료', '', 'g');
begin
  key := regexp_replace(key, '[^가-힣a-z0-9]', '', 'g');
  -- 시·도는 정식 이름이 짧은 이름으로 시작하지 않는 곳(충청북도)과 합쳐지기 전 이름(광주광역시)도 뗀다
  if sido_name is not null then
    key := regexp_replace(key, '^(충청[남북]도|경상[남북]도|전라[남북]도|(' || sido_name
      || '|광주|전남)(통합특별시|특별자치도|특별자치시|특별시|광역시|도|시)?)', '');
  end if;
  if sigungu_name is not null then
    key := regexp_replace(key, '^' || sigungu_name, '');
  end if;
  key := regexp_replace(key, '(참여자모집|안내|지원|사업|서비스|운영|프로그램)+$', '');
  -- 거의 다 떨어져 나간 짧은 이름끼리 엉뚱하게 합쳐지지 않게 한다
  return case when length(key) < 4 then whole else key end;
end;
$$;

-- 취업은 상시가 많고 시·도 전체·전국 사업이 있어 시작일·시·군·구 대신 같은 지역 범위의 이름으로 견준다
create or replace function public.mark_duplicates() returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  with live as (
    select
      i.id,
      row_number() over (
        partition by case
          when i.category = 'job' then 'job|' || coalesce(i.sigungu_code, i.sido_code, '전국') || '|'
            || public.job_title_key(i.title, s.sido_name, r.sigungu_name)
          when i.starts_on is null or i.sigungu_code is null then i.id::text
          else regexp_replace(lower(i.title), '\s+', '', 'g') || '|' || i.starts_on || '|' || i.sigungu_code
        end
        order by (i.image_url is not null) desc, i.first_seen_at,
          (i.category = 'job' and i.ends_on is null), i.id
      ) as rank
    from public.items i
    left join public.regions r on r.sigungu_code = i.sigungu_code
    left join (select distinct sido_code, sido_name from public.regions) s on s.sido_code = i.sido_code
    where i.status in ('visible', 'duplicate')
      and (i.ends_on is null or i.ends_on >= (now() at time zone 'Asia/Seoul')::date)
  )
  update public.items i
  set status = case when live.rank = 1 then 'visible' else 'duplicate' end::public.item_status
  from live
  where i.id = live.id
    and i.status <> case when live.rank = 1 then 'visible' else 'duplicate' end::public.item_status;
end;
$$;

revoke execute on function public.job_title_key(text, text, text) from public, anon, authenticated;
grant execute on function public.job_title_key(text, text, text) to service_role;
revoke execute on function public.mark_duplicates() from public, anon, authenticated;
grant execute on function public.mark_duplicates() to service_role;
