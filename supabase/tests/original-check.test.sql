-- 원문 점검에 걸린 항목(flagged)은 피드에 안 보이고 저장함에는 남는다. 누리집이 죽은 도서관은 소장 줄에서 빠진다
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'd@example.test');
-- 저장하려면 약관 동의가 있어야 한다
insert into public.consents (user_id, terms_version) values
  ('00000000-0000-0000-0000-0000000000d1', '2026-12-25');
insert into public.items (id, source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw, status)
values
  ('40000000-0000-0000-0000-000000000001', 'seoul-culture', 'oc-saved', 'exhibition', '저장한 뒤 걸린 항목', 'IS_FREE=무료', 'https://example.org/1', '서울문화포털', '2026-12-01', '{}', 'visible'),
  ('40000000-0000-0000-0000-000000000002', 'seoul-culture', 'oc-flagged', 'exhibition', '걸린 항목', 'IS_FREE=무료', 'https://example.org/2', '서울문화포털', '2026-12-01', '{}', 'flagged'),
  ('40000000-0000-0000-0000-000000000003', 'library', 'oc-book', 'book', '책', '공공도서관 소장', 'https://lib.example/1', '가 도서관', '2026-12-01', '{}', 'visible');
insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000d1', '40000000-0000-0000-0000-000000000001');
update public.items set status = 'flagged' where source_item_id = 'oc-saved';

insert into public.libraries (lib_code, name, sido_code, sigungu_code, homepage) values
  ('OC1', '가 도서관', '11', '11440', 'https://lib.example/1'),
  ('OC2', '나 도서관', '11', '11680', 'https://lib.example/2');
insert into public.book_holdings (item_id, lib_code, rank) values
  ('40000000-0000-0000-0000-000000000003', 'OC1', 1), ('40000000-0000-0000-0000-000000000003', 'OC2', 2);

update public.libraries set homepage_dead = true where lib_code = 'OC1';
select is(public.refresh_book_links(), 0, '열리는 도서관이 남으면 책을 숨기지 않는다');
select is((select name || '/' || total from public.book_holding_summary(array['40000000-0000-0000-0000-000000000003'::uuid])),
  '나 도서관/1', '죽은 도서관을 빼고 다른 도서관으로 연결한다');

update public.libraries set homepage_dead = true where lib_code = 'OC2';
select is(public.refresh_book_links(), 1, '연결할 도서관이 없으면 책을 숨긴다');
select is((select status::text from public.items where source_item_id = 'oc-book'), 'flagged', '책은 flagged');
update public.libraries set homepage_dead = false where lib_code = 'OC1';
select is(public.refresh_book_links(), 0, '새로 숨긴 책은 없다');
select is((select status::text from public.items where source_item_id = 'oc-book'), 'visible', '도서관이 돌아오면 책도 보인다');

update public.items set status = 'hidden' where source_item_id = 'oc-book';
select public.refresh_book_links();
select is((select status::text from public.items where source_item_id = 'oc-book'), 'hidden', '사람이 숨긴 책은 건드리지 않는다');

set local role anon;
select is((select count(*)::int from public.items where source_item_id like 'oc-%'), 0, '걸린 항목은 피드에서 안 보인다');
select throws_ok($$select public.refresh_book_links()$$, '42501', null, 'anon은 책 상태를 바꾸지 못한다');
select throws_ok($$update public.libraries set homepage_dead = true$$, '42501', null, 'anon은 도서관을 고치지 못한다');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated"}';
select is((select count(*)::int from public.items where source_item_id = 'oc-saved'), 1, '저장한 사람은 저장함에서 계속 본다');
select is((select count(*)::int from public.items where source_item_id = 'oc-flagged'), 0, '저장하지 않은 걸린 항목은 안 보인다');
select throws_ok(
  $$insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000d1', '40000000-0000-0000-0000-000000000002')$$,
  '42501', null, '걸린 항목은 새로 저장하지 못한다');

select * from finish();
rollback;
