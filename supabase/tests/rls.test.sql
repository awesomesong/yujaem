-- 사용자(anon·authenticated)는 수집 테이블에 쓰지 못하고, 보이는 항목만 읽는다
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into public.items (source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw, status)
values
  ('seoul-culture', 't-visible', 'exhibition', '보이는 전시', 'IS_FREE=무료', 'https://example.org/1', '서울문화포털', '2026-12-01', '{}', 'visible'),
  ('seoul-culture', 't-hidden', 'exhibition', '숨긴 전시', 'IS_FREE=무료', 'https://example.org/2', '서울문화포털', '2026-12-01', '{}', 'hidden');
insert into public.collect_runs (source_id, started_at) values ('seoul-culture', now());

set local role anon;

select is((select count(*)::int from public.items where source_item_id like 't-%'), 1, 'anon은 보이는 항목만 읽는다');
select throws_ok($$select * from public.collect_runs$$, '42501', null, 'anon은 수집 기록을 읽지 못한다');
select throws_ok(
  $$insert into public.items (source_id, source_item_id, category, title, free_basis, original_url, original_site, listed_on, raw)
    values ('seoul-culture', 'x', 'exhibition', 'x', 'x', 'x', 'x', '2026-12-01', '{}')$$,
  '42501', null, 'anon은 항목을 넣지 못한다');
select throws_ok($$update public.items set title = 'x'$$, '42501', null, 'anon은 항목을 고치지 못한다');
select throws_ok($$delete from public.items$$, '42501', null, 'anon은 항목을 지우지 못한다');

reset role;
set local role authenticated;

select is((select count(*)::int from public.items where source_item_id like 't-%'), 1, '로그인한 사람도 보이는 항목만 읽는다');
select throws_ok($$update public.items set title = 'x'$$, '42501', null, '로그인한 사람도 항목을 고치지 못한다');
select throws_ok($$insert into public.sources (id, name, credit) values ('x', 'x', 'x')$$, '42501', null, '출처를 더하지 못한다');

select * from finish();
rollback;
