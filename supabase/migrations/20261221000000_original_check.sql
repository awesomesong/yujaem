-- 조각 13: 원문 점검. 규칙은 docs/tech/collection.md 1절
-- flagged는 피드·검색·새 저장에서 빠진다(RLS와 private.item_savable이 받지 않음). 저장한 사람의 저장함에는 남는다
-- 새 enum 값은 만든 트랜잭션 안에서 쓸 수 없어 아래 함수 본문(실행할 때 읽음)에서만 쓴다: https://www.postgresql.org/docs/current/sql-altertype.html
alter type public.item_status add value if not exists 'flagged';

alter table public.items
  add column checked_on date,
  -- '링크 죽음' 또는 '유료 문구'. flagged일 때만
  add column check_reason text,
  add column check_has_title boolean not null default false,
  -- 판정하지 못한 점검이 이어진 수
  add column check_failures integer not null default 0;

alter table public.libraries
  add column checked_on date,
  add column homepage_dead boolean not null default false,
  add column check_failures integer not null default 0;

-- collect_runs에 점검 기록을 남기기 위한 줄. 항목을 주는 출처가 아니라 꺼 둔다
insert into public.sources (id, name, credit, enabled) values
  ('original-check', '원문 점검', '', false)
on conflict (id) do nothing;

-- 누리집이 죽은 도서관을 빼고 고른다. 나머지는 20261212000000_books.sql과 같다
create or replace function public.book_holding_summary(
  p_item_ids uuid[],
  p_sido text default null,
  p_sigungu text default null
) returns table (item_id uuid, name text, homepage text, total integer)
language sql
stable
set search_path = ''
as $$
  with h as (
    select
      b.item_id,
      l.name,
      l.homepage,
      b.rank,
      p_sido is null
        or (case when p_sigungu is not null then l.sigungu_code::text = p_sigungu else l.sido_code::text = p_sido end) as here
    from public.book_holdings b
    join public.libraries l on l.lib_code = b.lib_code and not l.homepage_dead
    where b.item_id = any (p_item_ids)
  ),
  scoped as (
    select h.* from h
    where h.here or not exists (select 1 from h h2 where h2.item_id = h.item_id and h2.here)
  )
  select distinct on (s.item_id) s.item_id, s.name, s.homepage, (count(*) over (partition by s.item_id))::integer
  from scoped s
  order by s.item_id, s.rank, s.name;
$$;

-- 소장 도서관의 누리집이 모두 죽은 책을 숨기고, 하나라도 열리면 되돌린다. 새로 숨긴 책 수를 돌려준다
create function public.refresh_book_links() returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  hidden integer;
begin
  update public.items i
  set status = 'visible', check_reason = null
  where i.source_id = 'library' and i.status = 'flagged'
    and exists (
      select 1 from public.book_holdings b join public.libraries l on l.lib_code = b.lib_code
      where b.item_id = i.id and not l.homepage_dead
    );

  update public.items i
  set status = 'flagged', check_reason = '링크 죽음'
  where i.source_id = 'library' and i.status = 'visible'
    and exists (select 1 from public.book_holdings b where b.item_id = i.id)
    and not exists (
      select 1 from public.book_holdings b join public.libraries l on l.lib_code = b.lib_code
      where b.item_id = i.id and not l.homepage_dead
    );
  get diagnostics hidden = row_count;
  return hidden;
end;
$$;

revoke execute on function public.refresh_book_links() from public, anon, authenticated;
grant execute on function public.refresh_book_links() to service_role;
