-- 가입 전 계정(unjoined_users): 동의도 저장도 없고 마지막 로그인이 idle보다 오래된 계정만 나온다. 서버(service role)만 부른다
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email, created_at, last_sign_in_at) values
  -- 동의도 저장도 없음, 이틀 전 로그인
  ('00000000-0000-0000-0000-0000000000d1', 'd1@example.test', now() - interval '3 days', now() - interval '2 days'),
  -- 옛 판에 동의
  ('00000000-0000-0000-0000-0000000000d2', 'd2@example.test', now() - interval '3 days', now() - interval '2 days'),
  -- 저장이 있음
  ('00000000-0000-0000-0000-0000000000d3', 'd3@example.test', now() - interval '3 days', now() - interval '2 days'),
  -- 동의도 저장도 없지만 방금 로그인
  ('00000000-0000-0000-0000-0000000000d4', 'd4@example.test', now() - interval '3 days', now());

insert into public.items (id, source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw, status)
values ('10000000-0000-0000-0000-0000000000d3', 'seoul-culture', 'u-visible', 'exhibition', '보이는 전시', 'IS_FREE=무료', 'https://example.org/u1', '서울문화포털', '2026-12-01', '{}', 'visible');
insert into public.consents (user_id, terms_version) values ('00000000-0000-0000-0000-0000000000d2', '2000-01-01');
insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000d3', '10000000-0000-0000-0000-0000000000d3');

select results_eq(
  $$select user_id from public.unjoined_users('24 hours') where user_id::text like '00000000-0000-0000-0000-0000000000d%'$$,
  $$values ('00000000-0000-0000-0000-0000000000d1'::uuid)$$,
  '24시간 조건: 동의도 저장도 없는 오래된 계정만 나온다');
select ok(
  not exists (select 1 from public.unjoined_users('0 seconds')
    where user_id in ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000d3')),
  '동의한 사람(옛 판 포함)과 저장이 있는 사람은 나오지 않는다');
select ok(
  not exists (select 1 from public.unjoined_users('24 hours') where user_id = '00000000-0000-0000-0000-0000000000d4'),
  '방금 로그인한 사람은 24시간 조건에서 나오지 않는다');
select ok(
  exists (select 1 from public.unjoined_users('0 seconds') where user_id = '00000000-0000-0000-0000-0000000000d4'),
  '방금 로그인한 사람도 0초 조건(동의 창 닫기)에서는 나온다');

set local role anon;
select throws_ok($$select * from public.unjoined_users('0 seconds')$$, '42501', null, 'anon은 부를 수 없다');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated"}';
select throws_ok($$select * from public.unjoined_users('0 seconds')$$, '42501', null, 'authenticated는 부를 수 없다');

select * from finish();
rollback;
