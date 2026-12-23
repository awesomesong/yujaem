-- 저장(saves): 로그인한 사람은 자기 줄만 읽고 쓰고 지우며, 저장한 끝난 항목은 자기에게만 보인다
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');
-- 저장하려면 약관 동의가 있어야 한다
insert into public.consents (user_id, terms_version) values
  ('00000000-0000-0000-0000-00000000000a', '2026-12-25'),
  ('00000000-0000-0000-0000-00000000000b', '2026-12-25');

insert into public.items (id, source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw, status)
values
  ('10000000-0000-0000-0000-000000000001', 'seoul-culture', 's-visible', 'exhibition', '보이는 전시', 'IS_FREE=무료', 'https://example.org/1', '서울문화포털', '2026-12-01', '{}', 'visible'),
  ('10000000-0000-0000-0000-000000000002', 'seoul-culture', 's-ended', 'exhibition', '끝난 전시', 'IS_FREE=무료', 'https://example.org/2', '서울문화포털', '2026-12-01', '{}', 'ended');

insert into public.saves (user_id, item_id) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000001');

set local role anon;
select throws_ok($$select * from public.saves$$, '42501', null, 'anon은 저장을 읽지 못한다');
select is((select count(*)::int from public.items where source_item_id like 's-%'), 1, 'anon에게 끝난 항목은 안 보인다');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';

select is((select count(*)::int from public.saves), 2, 'A는 자기 저장 2개만 읽는다');
select is((select count(*)::int from public.items where source_item_id like 's-%'), 2, 'A는 저장한 끝난 항목도 읽는다');
select throws_ok(
  $$insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000002')$$,
  '42501', null, 'A는 B 이름으로 저장하지 못한다');
select throws_ok($$update public.saves set created_at = now()$$, '42501', null, '저장은 고치지 못한다');

delete from public.saves where user_id = '00000000-0000-0000-0000-00000000000b';
reset role;
select is((select count(*)::int from public.saves where user_id = '00000000-0000-0000-0000-00000000000b'), 1, 'A가 B의 저장을 지워도 지워지지 않는다');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000b", "role": "authenticated"}';
select is((select count(*)::int from public.items where source_item_id like 's-%'), 1, 'B에게 A가 저장한 끝난 항목은 안 보인다');
select lives_ok(
  $$insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000002')$$,
  'B는 자기 이름으로 저장한다');
select lives_ok(
  $$delete from public.saves where item_id = '10000000-0000-0000-0000-000000000002'$$,
  'B는 자기 저장을 지운다');

select * from finish();
rollback;
