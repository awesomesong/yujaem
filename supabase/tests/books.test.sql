-- 책 소장 정보: 사용자는 읽기만, sync_book_holdings는 지역 목록과 gone·visible을 맞춘다
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into public.items (source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw)
values
  ('library', 't-book-a', 'book', '책 A', '공공도서관 소장', 'https://lib.example/a', '가 도서관', '2026-12-01', '{}'),
  ('library', 't-book-b', 'book', '책 B', '공공도서관 소장', 'https://lib.example/b', '가 도서관', '2026-12-01', '{}');

select lives_ok($$select public.sync_book_holdings('library', array['L1', 'L2'], array['L1', 'L2'],
  '[{"lib_code":"L1","name":"가 도서관","sido_code":"11","sigungu_code":"11440","homepage":"https://lib.example/1"},
    {"lib_code":"L2","name":"나 도서관","sido_code":"11","sigungu_code":"11680","homepage":"https://lib.example/2"}]',
  '[{"isbn":"t-book-a","lib_code":"L1","rank":1},{"isbn":"t-book-a","lib_code":"L2","rank":3},{"isbn":"t-book-b","lib_code":"L2","rank":2}]',
  'L2')$$, '소장 정보를 넣는다');

select is((select holding_sigungu_codes from public.items where source_item_id = 't-book-a'), array['11440', '11680'], '책 A는 마포·강남');
select is((select holding_sido_codes from public.items where source_item_id = 't-book-b'), array['11'], '책 B는 서울');
select is((select next_page from public.source_cursors where source_id = 'library'), 'L2', '다음 도서관을 남긴다');

select is(
  (select name || '/' || total from public.book_holding_summary(
    array[(select id from public.items where source_item_id = 't-book-a')], '11', '11440')),
  '가 도서관/1', '마포구: 마포 도서관 한 곳');
select is(
  (select name || '/' || total from public.book_holding_summary(
    array[(select id from public.items where source_item_id = 't-book-a')])),
  '가 도서관/2', '전국: 순위 1위 도서관 외 1곳');
select is(
  (select name || '/' || total from public.book_holding_summary(
    array[(select id from public.items where source_item_id = 't-book-b')], '11', '11440')),
  '나 도서관/1', '마포구에 없으면 전국 기준');

-- L2를 다시 불렀더니 책 B가 빠졌다 → 책 B는 소장 0곳이라 gone
select is(public.sync_book_holdings('library', array['L2'], array['L1', 'L2'], '[]',
  '[{"isbn":"t-book-a","lib_code":"L2","rank":1}]', null), 1, '소장 0곳이 된 책 하나를 내린다');
select is((select status::text from public.items where source_item_id = 't-book-b'), 'gone', '책 B는 gone');

-- L2가 목록에서 빠지면 그 소장 줄도 사라진다. 책 B가 L1에 나오면 돌아온다
select lives_ok($$select public.sync_book_holdings('library', array['L1'], array['L1'], '[]',
  '[{"isbn":"t-book-a","lib_code":"L1","rank":1},{"isbn":"t-book-b","lib_code":"L1","rank":2}]', null)$$, '도서관이 빠진다');
select is((select holding_sigungu_codes from public.items where source_item_id = 't-book-a'), array['11440'], '빠진 도서관의 지역은 지운다');
select is((select status::text from public.items where source_item_id = 't-book-b'), 'visible', '다시 소장되면 visible');

set local role anon;
select throws_ok($$insert into public.libraries (lib_code, name, sido_code, sigungu_code, homepage)
  values ('x', 'x', '11', '11440', 'x')$$, '42501', null, 'anon은 도서관을 넣지 못한다');
select throws_ok($$select public.sync_book_holdings('library', '{}', '{}', '[]', '[]', null)$$,
  '42501', null, 'anon은 소장 정보를 바꾸지 못한다');

select * from finish();
rollback;
