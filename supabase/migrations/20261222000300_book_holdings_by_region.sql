-- 여러 지역 검색의 책 소장 줄을 한 번에 읽는다. 지금은 지역마다 두 번씩 부른다(Codex 검토 P2)
-- p_regions: 시·도 2자리 또는 시·군·구 5자리 코드. 책은 100권, 지역은 50곳까지만 본다(겹치면 한 번. 바깥에서 부를 수 있어 상한을 둔다)
-- 책마다 한 줄(API가 1,000줄에서 자르므로 지역을 배열로 묶는다): holdings = [{region, name, homepage, total}], 지역 코드 순
-- 어느 지역에도 없는 책은 region이 null인 전국 기준 하나. 누리집이 죽은 도서관을 빼는 것과 순서는 book_holding_summary와 같다
create or replace function public.book_holdings_by_region(p_item_ids uuid[], p_regions text[])
returns table (item_id uuid, holdings jsonb)
language sql
stable
security invoker
set search_path = ''
as $$
  with ids as (select distinct i.id from unnest(p_item_ids) as i(id) limit 100),
  regions as (select distinct r.code from unnest(p_regions) as r(code) limit 50),
  h as (
    select b.item_id, b.rank, l.name, l.homepage, l.sido_code::text as sido, l.sigungu_code::text as sigungu
    from ids
    join public.book_holdings b on b.item_id = ids.id
    join public.libraries l on l.lib_code = b.lib_code and not l.homepage_dead
  ),
  here as (
    select h.item_id, r.code as region, h.name, h.homepage, h.rank
    from h join regions r on r.code in (h.sido, h.sigungu)
  ),
  scoped as (
    select * from here
    union all
    select h.item_id, null, h.name, h.homepage, h.rank
    from h
    where not exists (select 1 from here where here.item_id = h.item_id)
  ),
  firsts as (
    select distinct on (s.item_id, s.region)
      s.item_id, s.region, s.name, s.homepage, count(*) over (partition by s.item_id, s.region) as total
    from scoped s
    order by s.item_id, s.region, s.rank, s.name
  )
  select f.item_id,
    jsonb_agg(jsonb_build_object('region', f.region, 'name', f.name, 'homepage', f.homepage, 'total', f.total) order by f.region)
  from firsts f
  group by f.item_id;
$$;

grant execute on function public.book_holdings_by_region(uuid[], text[]) to anon, authenticated;
