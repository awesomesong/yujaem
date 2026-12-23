-- 저장은 약관에 동의한 회원만 넣는다: 앱을 거치지 않고 DB API로 직접 저장하는 길도 막는다(판은 보지 않는다)
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'e1@example.test'),
  ('00000000-0000-0000-0000-0000000000e2', 'e2@example.test');
insert into public.items (id, source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw, status)
values ('50000000-0000-0000-0000-000000000001', 'seoul-culture', 'nc-visible', 'exhibition', '보이는 전시', 'IS_FREE=무료', 'https://example.org/1', '서울문화포털', '2026-12-01', '{}', 'visible');
-- e2만 옛 판에 동의했다
insert into public.consents (user_id, terms_version) values ('00000000-0000-0000-0000-0000000000e2', '2000-01-01');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated"}';
select throws_ok(
  $$insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000e1', '50000000-0000-0000-0000-000000000001')$$,
  '42501', null, '남이 동의했어도 자기가 동의하지 않았으면 저장하지 못한다');
select lives_ok(
  $$insert into public.consents (user_id, terms_version) values ('00000000-0000-0000-0000-0000000000e1', '2026-12-25');
    insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000e1', '50000000-0000-0000-0000-000000000001')$$,
  '동의하면 이어서 바로 저장한다(가입 순서)');

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated"}';
select lives_ok(
  $$insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000e2', '50000000-0000-0000-0000-000000000001')$$,
  '옛 판에 동의한 회원도 저장한다');

select * from finish();
rollback;
