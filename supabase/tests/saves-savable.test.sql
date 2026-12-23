-- 저장은 한때 피드에 보였던 항목(visible·ended·gone)만 받는다. 숨긴(hidden)·중복(duplicate) 항목을
-- 앱을 거치지 않고 DB API로 직접 저장해 그 내용을 읽는 길을 막는다
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'c@example.test');
-- 저장하려면 약관 동의가 있어야 한다
insert into public.consents (user_id, terms_version) values
  ('00000000-0000-0000-0000-0000000000c1', '2026-12-25');
insert into public.items (id, source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw, status)
values
  ('30000000-0000-0000-0000-000000000001', 'seoul-culture', 'sv-hidden', 'exhibition', '숨긴 항목', 'IS_FREE=무료', 'https://example.org/1', '서울문화포털', '2026-12-01', '{}', 'hidden'),
  ('30000000-0000-0000-0000-000000000002', 'seoul-culture', 'sv-dup', 'exhibition', '중복 항목', 'IS_FREE=무료', 'https://example.org/2', '서울문화포털', '2026-12-01', '{}', 'duplicate'),
  ('30000000-0000-0000-0000-000000000003', 'seoul-culture', 'sv-visible', 'exhibition', '보이는 항목', 'IS_FREE=무료', 'https://example.org/3', '서울문화포털', '2026-12-01', '{}', 'visible'),
  ('30000000-0000-0000-0000-000000000004', 'seoul-culture', 'sv-gone', 'exhibition', '사라진 항목', 'IS_FREE=무료', 'https://example.org/4', '서울문화포털', '2026-12-01', '{}', 'gone');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated"}';

select throws_ok(
  $$insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000c1', '30000000-0000-0000-0000-000000000001')$$,
  '42501', null, '숨긴 항목은 저장하지 못한다');
select is((select count(*)::int from public.items where id = '30000000-0000-0000-0000-000000000001'), 0, '숨긴 항목은 여전히 안 보인다');
select throws_ok(
  $$insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000c1', '30000000-0000-0000-0000-000000000002')$$,
  '42501', null, '중복 항목은 저장하지 못한다');
select lives_ok(
  $$insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000c1', '30000000-0000-0000-0000-000000000003')$$,
  '보이는 항목은 저장한다');
select lives_ok(
  $$insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000c1', '30000000-0000-0000-0000-000000000004')$$,
  '사라진 항목도 저장한다(한때 피드에 보였던 항목)');
select is((select count(*)::int from public.saves), 2, '저장은 두 개');

select * from finish();
rollback;
