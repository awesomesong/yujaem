-- 도서관 목록: 바퀴 중간에는 지우지 않고, 바퀴가 끝나면 그 바퀴에 안 나온 도서관을 소장 줄과 함께 지운다
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- 개발 DB에 이미 받은 도서관이 있어도 같은 결과가 나오게 비우고 시작한다(끝에서 되돌린다)
delete from public.libraries;
delete from public.source_cursors where source_id = 'library';

insert into public.items (source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw)
values ('library', 't-book-a', 'book', '책 A', '공공도서관 소장', 'https://lib.example/a', '가 도서관', '2026-12-01', '{}');

-- 첫 바퀴 1쪽: L1·L2, 다음은 2쪽
select is(public.sync_library_list('library', 1,
  '[{"lib_code":"L1","name":"가 도서관","sido_code":"11","sigungu_code":"11440","homepage":"https://lib.example/1"},
    {"lib_code":"L2","name":"나 도서관","sido_code":"11","sigungu_code":"11680","homepage":"https://lib.example/2"}]', 2),
  array['L1', 'L2'], '1쪽 도서관을 넣는다');
select is((select list_page from public.source_cursors where source_id = 'library'), 2, '다음 쪽을 남긴다');
select lives_ok($$select public.sync_book_holdings('library', array['L1', 'L2'], array['L1', 'L2'], '[]',
  '[{"isbn":"t-book-a","lib_code":"L2","rank":1}]', null)$$, '소장 줄');

-- 2쪽에서 바퀴가 끝난다(L3). 이 바퀴에 L1·L2가 나왔으므로 지우지 않는다
select is(public.sync_library_list('library', 2,
  '[{"lib_code":"L3","name":"다 도서관","sido_code":"11","sigungu_code":"11440","homepage":"https://lib.example/3"}]', null),
  array['L1', 'L2', 'L3'], '바퀴 끝: 이 바퀴에 나온 도서관은 남는다');
select is((select list_page from public.source_cursors where source_id = 'library'), null, '다음은 1쪽부터');

-- 둘째 바퀴(여러 날에 걸침). 같은 트랜잭션이라 now()가 같아, 바퀴 시작·본 때를 옮겨 날짜를 흉내 낸다
select lives_ok($$select public.sync_library_list('library', 1,
  '[{"lib_code":"L1","name":"가 도서관","sido_code":"11","sigungu_code":"11440","homepage":"https://lib.example/1"}]', 2)$$,
  '둘째 바퀴 1쪽');
update public.source_cursors
set list_prev_lap_started_at = now() + interval '1 minute', list_lap_started_at = now() + interval '3 minutes'
where source_id = 'library';
update public.libraries set last_seen_at = now() + interval '2 minutes' where lib_code = 'L2';
update public.libraries set last_seen_at = now() + interval '4 minutes' where lib_code = 'L1';
-- 셋째 쪽에서 바퀴 끝: L2는 이번 바퀴에 안 나왔지만 지난 바퀴에는 나왔다 → 남긴다. L3은 두 바퀴 연속 안 나왔다 → 지운다
select is(public.sync_library_list('library', 3, '[]', null), array['L1', 'L2'], '두 바퀴 연속 안 나온 도서관만 지운다');

-- 한 실행에 받은 바퀴는 그 바퀴에 안 나온 도서관을 지운다(L2는 이번 바퀴에 없다)
update public.libraries set last_seen_at = now() - interval '1 minute' where lib_code = 'L2';
select is(public.sync_library_list('library', 1,
  '[{"lib_code":"L1","name":"가 도서관","sido_code":"11","sigungu_code":"11440","homepage":"https://lib.example/1"}]', null),
  array['L1'], '한 실행 바퀴: 안 나온 도서관을 지운다');
select is((select count(*)::int from public.book_holdings where lib_code = 'L2'), 0, '그 도서관의 소장 줄도 지운다');

set local role anon;
select throws_ok($$select public.sync_library_list('library', 1, '[]', null)$$, '42501', null, 'anon은 목록을 바꾸지 못한다');
reset role;
select is((select count(*)::int from public.libraries), 1, 'anon 호출 뒤에도 그대로');

select * from finish();
rollback;
