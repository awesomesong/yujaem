-- 회원 탈퇴: 계정을 지우면 그 사람의 저장·동의 기록이 남지 않는다. 동의 기록은 자기 것만 읽고 넣으며(시각은 DB가 정함) 고치거나 지우지 못한다
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'c1@example.test'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@example.test');

insert into public.items (id, source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw, status)
values ('10000000-0000-0000-0000-0000000000c1', 'seoul-culture', 'w-visible', 'exhibition', '보이는 전시', 'IS_FREE=무료', 'https://example.org/w1', '서울문화포털', '2026-12-01', '{}', 'visible');

insert into public.saves (user_id, item_id) values
  ('00000000-0000-0000-0000-0000000000c1', '10000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000c2', '10000000-0000-0000-0000-0000000000c1');
insert into public.consents (user_id, terms_version) values
  ('00000000-0000-0000-0000-0000000000c1', '2026-12-25'),
  ('00000000-0000-0000-0000-0000000000c2', '2026-12-25');

set local role anon;
select throws_ok($$select * from public.consents$$, '42501', null, 'anon은 동의 기록을 읽지 못한다');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated"}';
select is((select count(*)::int from public.consents), 1, '자기 동의 기록만 읽는다');
select throws_ok(
  $$insert into public.consents (user_id, terms_version) values ('00000000-0000-0000-0000-0000000000c2', '2027-01-01')$$,
  '42501', null, '남의 이름으로 동의 기록을 넣지 못한다');
select lives_ok(
  $$insert into public.consents (user_id, terms_version) values ('00000000-0000-0000-0000-0000000000c1', '2027-01-01')$$,
  '자기 동의 기록은 넣는다');
select throws_ok(
  $$insert into public.consents (user_id, terms_version, agreed_at) values ('00000000-0000-0000-0000-0000000000c1', '2027-02-01', '2000-01-01')$$,
  '42501', null, '동의 시각은 직접 넣지 못하고 DB가 정한다');
select throws_ok($$update public.consents set agreed_at = now()$$, '42501', null, '동의 기록은 고치지 못한다');
select throws_ok($$delete from public.consents$$, '42501', null, '동의 기록은 지우지 못한다');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';
select is(
  (select count(*)::int from public.saves where user_id = '00000000-0000-0000-0000-0000000000c1')
    + (select count(*)::int from public.consents where user_id = '00000000-0000-0000-0000-0000000000c1'),
  0, '탈퇴한 사람의 저장·동의 기록 행이 0개다');
select is(
  (select count(*)::int from public.saves where user_id = '00000000-0000-0000-0000-0000000000c2')
    + (select count(*)::int from public.consents where user_id = '00000000-0000-0000-0000-0000000000c2'),
  2, '다른 사람의 기록은 그대로다');

select * from finish();
rollback;
