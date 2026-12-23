-- 여러 지역 소장 줄(book_holdings_by_region)과 검색 함수 고쳐 쓰기(search_items)
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into public.libraries (lib_code, name, sido_code, sigungu_code, homepage, homepage_dead) values
  ('T1', '중앙도서관', '11', '11440', 'https://same.example', false),
  ('T2', '강남도서관', '11', '11680', 'https://t2.example', false),
  ('T3', '중앙도서관', '26', '26350', 'https://same.example', false),
  ('T4', '닫힌도서관', '27', '27110', 'https://dead.example', true),
  ('T5', '제주도서관', '50', '50110', 'https://t5.example', false);
insert into public.items (id, source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw) values
  ('50000000-0000-0000-0000-000000000001', 'library', 'r-1', 'book', '두 지역 책', '무료', 'https://e.example', '예시', '2026-12-01', '{}'),
  ('50000000-0000-0000-0000-000000000002', 'library', 'r-2', 'book', '제주와 부산 책', '무료', 'https://e.example', '예시', '2026-12-01', '{}'),
  ('50000000-0000-0000-0000-000000000003', 'library', 'r-3', 'book', '닫힌 곳뿐인 책', '무료', 'https://e.example', '예시', '2026-12-01', '{}'),
  ('50000000-0000-0000-0000-000000000004', 'library', 'r-4', 'book', 'i.title 안내', '무료', 'https://e.example', '예시', '2026-12-01', '{}');
insert into public.book_holdings (item_id, lib_code, rank) values
  ('50000000-0000-0000-0000-000000000001', 'T1', 3),
  ('50000000-0000-0000-0000-000000000001', 'T2', 1),
  ('50000000-0000-0000-0000-000000000001', 'T3', 2),
  ('50000000-0000-0000-0000-000000000001', 'T4', 1),
  ('50000000-0000-0000-0000-000000000002', 'T5', 1),
  ('50000000-0000-0000-0000-000000000002', 'T3', 2),
  ('50000000-0000-0000-0000-000000000003', 'T4', 1);

-- '지역:도서관/수'를 지역 순으로
create function pg_temp.held(p_book int, p_regions text[]) returns text language sql as $$
  select string_agg(coalesce(x ->> 'region', '전국') || ':' || (x ->> 'name') || '/' || (x ->> 'total'), ' ')
  from public.book_holdings_by_region(array[('50000000-0000-0000-0000-00000000000' || p_book)::uuid], p_regions) b,
    jsonb_array_elements(b.holdings) x
$$;

set local role anon;
select is(pg_temp.held(1, array['11', '26']), '11:강남도서관/2 26:중앙도서관/1', '지역마다 순위가 가장 높은 도서관과 수');
select is(pg_temp.held(1, array['11440', '26']), '11440:중앙도서관/1 26:중앙도서관/1', '시·군·구와 시·도를 섞어도 된다');
select is(pg_temp.held(1, array['27', '26']), '26:중앙도서관/1', '누리집이 죽은 도서관은 세지 않는다');
select is(pg_temp.held(2, array['11', '26']), '26:중앙도서관/1', '서울에 없으면 이름·누리집이 같은 서울 도서관으로 세지 않는다');
select is(pg_temp.held(2, array['11', '27']), '전국:제주도서관/2', '어느 지역에도 없으면 전국 기준');
select is(pg_temp.held(2, '{}'), '전국:제주도서관/2', '지역이 비어도 전국 기준');
select is(pg_temp.held(3, array['27']), null, '열리는 도서관이 없으면 줄이 없다');
select is(pg_temp.held(1, array['26', '26', '99999']), '26:중앙도서관/1', '겹치거나 모르는 지역은 한 번만·무시');
select is((select count(*)::int from public.book_holdings_by_region(null, null)), 0, 'null이면 빈 결과');
select is(
  (select count(*)::int from public.book_holdings_by_region(
    array['50000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000002']::uuid[],
    array['11', '26', '50'])),
  2, '책마다 한 줄(API가 1,000줄에서 자른다)');
select is(
  (select jsonb_array_length(holdings) from public.book_holdings_by_region(
    array['50000000-0000-0000-0000-000000000001'::uuid], array[array['11', '26'], array['11440', '11680']])),
  4, '두 겹 배열도 펼쳐서 본다');
select is(
  (select holdings -> 0 ->> 'homepage' from public.book_holdings_by_region(array['50000000-0000-0000-0000-000000000001'::uuid], array['11'])),
  'https://t2.example', '첫 도서관의 누리집을 준다');

create function pg_temp.found(p_in_title boolean) returns int language sql as $$
  select count(*)::int from public.search_items(array['i.title'], p_in_title) where source_item_id = 'r-4'
$$;
select is(pg_temp.found(true), 1, '검색어 i.title은 제목에 있는 항목으로 찾는다');
select is(pg_temp.found(false), 0, '제목에 있으면 나머지 단계에는 나오지 않는다');
select is(pg_temp.found(null), 1, '단계를 나누지 않아도 한 번 나온다');
select is(
  (select prosecdef from pg_proc where oid = 'public.book_holdings_by_region(uuid[], text[])'::regprocedure),
  false, '부르는 사람 권한으로 돌아 RLS가 그대로 걸린다');

select * from finish();
rollback;
