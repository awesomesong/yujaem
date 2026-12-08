-- 조각 5: 책(도서관 정보나루 인기 대출 + '○○도서관 소장'). 규칙은 venture/docs/tech/collection.md 2·3·5절
-- 책 하나 = items 한 줄(source_item_id = ISBN13). 어느 도서관이 가졌는지는 book_holdings, 도서관은 libraries
insert into public.sources (id, name, credit) values
  ('library', '도서관 정보나루', '도서관 정보나루')
on conflict (id) do nothing;

create table public.libraries (
  lib_code text primary key,
  name text not null,
  sido_code char(2) not null,
  sigungu_code char(5) not null references public.regions (sigungu_code),
  homepage text not null,
  last_seen_at timestamptz not null default now()
);

create table public.book_holdings (
  item_id uuid not null references public.items (id) on delete cascade,
  lib_code text not null references public.libraries (lib_code) on delete cascade,
  -- 그 도서관 인기 대출 순위(1이 가장 많이 빌림). 소장 줄의 첫 도서관을 고른다
  rank smallint not null,
  primary key (item_id, lib_code)
);
create index book_holdings_lib_idx on public.book_holdings (lib_code);

-- 책은 한 줄이 여러 지역에 걸친다. 지역 거르기는 소장 도서관의 시·도·시·군·구 목록으로(sync_book_holdings가 채움)
alter table public.items
  add column holding_sido_codes text[] not null default '{}',
  add column holding_sigungu_codes text[] not null default '{}';
create index items_holding_sido_idx on public.items using gin (holding_sido_codes);
create index items_holding_sigungu_idx on public.items using gin (holding_sigungu_codes);

alter table public.libraries enable row level security;
alter table public.book_holdings enable row level security;
create policy "누구나 도서관을 읽는다" on public.libraries for select to anon, authenticated using (true);
create policy "누구나 소장 정보를 읽는다" on public.book_holdings for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.libraries, public.book_holdings from anon, authenticated;

-- 한 번 실행에서 받은 소장 정보를 한 트랜잭션으로 반영하고, 소장 도서관이 0곳인 책은 gone(돌아오면 visible).
-- p_visited: 이번에 인기 대출을 부른 도서관(그 도서관의 지난 소장 줄을 바꾼다)
-- p_active: 이번 목록에서 쓸 수 있는 도서관 전체(빠진 도서관은 소장 줄과 함께 지운다)
-- p_libraries: [{lib_code, name, sido_code, sigungu_code, homepage}], p_holdings: [{isbn, lib_code, rank}]
-- p_next: 다음 실행이 이어 부를 도서관 코드(한 바퀴를 다 돌았으면 null)
create or replace function public.sync_book_holdings(
  p_source_id text,
  p_visited text[],
  p_active text[],
  p_libraries jsonb,
  p_holdings jsonb,
  p_next text default null
) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  gone integer;
begin
  insert into public.libraries (lib_code, name, sido_code, sigungu_code, homepage, last_seen_at)
  select x.lib_code, x.name, x.sido_code, x.sigungu_code, x.homepage, now()
  from jsonb_to_recordset(p_libraries) as x(lib_code text, name text, sido_code text, sigungu_code text, homepage text)
  on conflict (lib_code) do update set
    name = excluded.name,
    sido_code = excluded.sido_code,
    sigungu_code = excluded.sigungu_code,
    homepage = excluded.homepage,
    last_seen_at = excluded.last_seen_at;

  delete from public.libraries where not (lib_code = any (p_active));
  delete from public.book_holdings where lib_code = any (p_visited);

  insert into public.book_holdings (item_id, lib_code, rank)
  select i.id, h.lib_code, min(h.rank)
  from jsonb_to_recordset(p_holdings) as h(isbn text, lib_code text, rank integer)
  join public.items i on i.source_id = p_source_id and i.source_item_id = h.isbn
  join public.libraries l on l.lib_code = h.lib_code
  group by i.id, h.lib_code
  on conflict (item_id, lib_code) do update set rank = excluded.rank;

  with agg as (
    select
      i.id,
      coalesce(array_agg(distinct l.sido_code::text) filter (where l.lib_code is not null), '{}') as sidos,
      coalesce(array_agg(distinct l.sigungu_code::text) filter (where l.lib_code is not null), '{}') as gus
    from public.items i
    left join public.book_holdings b on b.item_id = i.id
    left join public.libraries l on l.lib_code = b.lib_code
    where i.source_id = p_source_id
    group by i.id
  )
  update public.items i
  set holding_sido_codes = agg.sidos, holding_sigungu_codes = agg.gus
  from agg
  where i.id = agg.id
    and (i.holding_sido_codes <> agg.sidos or i.holding_sigungu_codes <> agg.gus);

  update public.items
  set status = 'gone'
  where source_id = p_source_id and status in ('visible', 'duplicate') and cardinality(holding_sigungu_codes) = 0;
  get diagnostics gone = row_count;

  update public.items
  set status = 'visible'
  where source_id = p_source_id and status = 'gone' and cardinality(holding_sigungu_codes) > 0;

  insert into public.source_cursors (source_id, next_page) values (p_source_id, p_next)
  on conflict (source_id) do update set next_page = excluded.next_page;

  return gone;
end;
$$;

revoke execute on function public.sync_book_holdings(text, text[], text[], jsonb, jsonb, text) from public, anon, authenticated;
grant execute on function public.sync_book_holdings(text, text[], text[], jsonb, jsonb, text) to service_role;

-- 카드·상세의 소장 줄: 책마다 고른 지역에서 순위가 가장 높은 도서관(같으면 이름순)과 그 지역 소장 도서관 수.
-- 고른 지역에 한 곳도 없으면 전국 기준. p_sido가 null이면 전국. 행 수 제한(1000)에 걸리지 않게 DB에서 모은다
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
    join public.libraries l on l.lib_code = b.lib_code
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

grant execute on function public.book_holding_summary(uuid[], text, text) to anon, authenticated;
