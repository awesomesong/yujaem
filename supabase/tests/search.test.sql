-- 조각 7 단어 검색(search_items)과 저장 수(save_count). 규칙은 docs/tech/stack.md '검색'
-- https://supabase.com/docs/guides/database/testing
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'c1@example.test'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@example.test'),
  ('00000000-0000-0000-0000-0000000000c3', 'c3@example.test');

insert into public.items (id, source_id, source_item_id, category, title, place_name, free_basis, original_url, original_site, listed_on, raw, status)
values
  ('20000000-0000-0000-0000-000000000001', 'seoul-culture', 'q-1', 'exhibition', '서울 사진 전시회', '시립미술관', '무료', 'https://example.org/q1', '서울문화포털', '2026-12-01', '{}', 'visible'),
  ('20000000-0000-0000-0000-000000000002', 'seoul-culture', 'q-2', 'book', '청년 독서 모임', '마포중앙도서관', '무료', 'https://example.org/q2', '서울문화포털', '2026-12-02', '{}', 'visible'),
  ('20000000-0000-0000-0000-000000000003', 'seoul-culture', 'q-3', 'book', '독서모임 함께해요', '강남도서관', '무료', 'https://example.org/q3', '서울문화포털', '2026-12-03', '{}', 'visible'),
  ('20000000-0000-0000-0000-000000000004', 'seoul-culture', 'q-4', 'exhibition', '사진 전시', '홍대 문화공간', '무료', 'https://example.org/q4', '서울문화포털', '2026-12-04', '{}', 'visible'),
  ('20000000-0000-0000-0000-000000000005', 'seoul-culture', 'q-5', 'exhibition', '홍대 거리 공연', '홍대 걷고싶은거리', '무료', 'https://example.org/q5', '서울문화포털', '2026-12-05', '{}', 'visible'),
  ('20000000-0000-0000-0000-000000000006', 'seoul-culture', 'q-6', 'exhibition', '겨울 공예 체험', '전시관', '무료', 'https://example.org/q6', '서울문화포털', '2026-12-06', '{}', 'visible'),
  ('20000000-0000-0000-0000-000000000007', 'seoul-culture', 'q-7', 'exhibition', '숨긴 사진 전시', '시립미술관', '무료', 'https://example.org/q7', '서울문화포털', '2026-12-07', '{}', 'hidden');

create function pg_temp.found(p_terms text[], p_in_title boolean default null) returns text language sql as $$
  select coalesce(string_agg(source_item_id, ',' order by source_item_id), '')
  from public.search_items(p_terms, p_in_title) where source_item_id like 'q-%'
$$;

set local role anon;
select is(pg_temp.found(array['독서모임']), 'q-2,q-3', '붙여 쓴 독서모임으로 띄어 쓴 제목도 찾는다');
select is(pg_temp.found(array['독서', '모임']), 'q-2,q-3', '독서 모임(두 낱말 모두)으로 붙여 쓴 제목도 찾는다');
select is(pg_temp.found(array['전시회를']), '', '조사가 붙은 낱말 그대로는 못 찾는다');
select is(pg_temp.found(array['전시회를|전시회']), 'q-1', '조사를 뗀 꼴과 OR로 묶으면 찾는다');
select is(pg_temp.found(array['홍대', '전시']), 'q-4', '낱말이 제목과 장소에 나뉘어 있어도 찾고, 한 낱말이라도 없으면 뺀다');
select is(pg_temp.found(array['전시'], true), 'q-1,q-4', 'p_in_title=true는 제목에 있는 항목만');
select is(pg_temp.found(array['전시'], false), 'q-6', 'p_in_title=false는 장소에만 있는 항목만');
select is(pg_temp.found(array['사진']), 'q-1,q-4', 'anon에게 숨긴 항목은 나오지 않는다');
select lives_ok($$select * from public.search_items(array['(전시 OR -'])$$, '검색 문법 글자가 있어도 오류가 나지 않는다');
select is(pg_temp.found(array['']), '', '빈 낱말만 있으면 아무것도 찾지 않는다');

-- 행이 많을 때처럼 색인을 쓰는 실행 계획에서도 같아야 한다(첫 낱말은 색인, 다음 낱말은 행마다 거르는 조건이 된다)
set local enable_seqscan = off;
select is(pg_temp.found(array['독서', '모임']), 'q-2,q-3', '색인을 쓸 때도 두 낱말 모두로 찾는다');
select is(pg_temp.found(array['홍대', '전시']), 'q-4', '색인을 쓸 때도 제목·장소에 나뉜 낱말을 찾는다');
select is(pg_temp.found(array['전시'], true), 'q-1,q-4', '색인을 쓸 때도 제목 단계를 나눈다');
set local enable_seqscan = on;

reset role;
insert into public.saves (user_id, item_id) values
  ('00000000-0000-0000-0000-0000000000c1', '20000000-0000-0000-0000-000000000004'),
  ('00000000-0000-0000-0000-0000000000c2', '20000000-0000-0000-0000-000000000004'),
  ('00000000-0000-0000-0000-0000000000c3', '20000000-0000-0000-0000-000000000004'),
  ('00000000-0000-0000-0000-0000000000c1', '20000000-0000-0000-0000-000000000001');
delete from public.saves where user_id = '00000000-0000-0000-0000-0000000000c1' and item_id = '20000000-0000-0000-0000-000000000001';

set local role anon;
select is((select save_count from public.items where source_item_id = 'q-4'), 3, '세 사람이 저장하면 저장 수 3(로그인하지 않아도 보인다)');
select is((select save_count from public.items where source_item_id = 'q-1'), 0, '저장했다 지우면 저장 수가 돌아온다');
select throws_ok($$update public.items set save_count = 99 where source_item_id = 'q-4'$$, '42501', null, 'anon은 저장 수를 바꾸지 못한다');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c2", "role": "authenticated"}';
select lives_ok($$insert into public.saves (user_id, item_id) values ('00000000-0000-0000-0000-0000000000c2', '20000000-0000-0000-0000-000000000001')$$, '로그인한 사람이 저장하면 오류 없이 들어간다(저장 수 트리거 포함)');
select is((select save_count from public.items where source_item_id = 'q-1'), 1, '로그인한 사람의 저장도 저장 수를 올린다');

reset role;
set local role anon;
select throws_ok($$select * from public.search_cache$$, '42501', null, 'anon은 검색 캐시를 읽지 못한다');
reset role;
set local role authenticated;
select throws_ok($$insert into public.search_cache (key, normalized, result) values ('k', 'n', '{}')$$, '42501', null, '로그인한 사람도 검색 캐시에 쓰지 못한다');

-- 검색 기억 30일 보관(decisions/0011): 30일 넘게 안 쓴 행은 읽히지도, 다시 살아나지도 않고 지울 때 빠진다
reset role;
insert into public.search_cache (key, normalized, result, last_used_at) values
  ('fresh', 'f', '{"v": 1}', now() - interval '29 days'),
  ('stale', 's', '{"v": 2}', now() - interval '31 days');
select is(public.search_cache_recall('fresh'), '{"v": 1}'::jsonb, '30일 안에 쓴 기억은 읽힌다');
select ok((select last_used_at > now() - interval '1 minute' from public.search_cache where key = 'fresh'), '읽으면 마지막으로 쓴 때가 지금으로 바뀐다');
select is(public.search_cache_recall('stale'), null, '30일 넘게 안 쓴 기억은 읽히지 않는다');
select ok((select last_used_at < now() - interval '30 days' from public.search_cache where key = 'stale'), '30일 넘은 기억은 읽으려 해도 다시 살아나지 않는다');
select public.search_cache_prune();
select is((select count(*)::int from public.search_cache where key in ('fresh', 'stale')), 1, '지우기는 30일 넘은 기억만 지운다');

-- 넣기: 30일 넘은 기억이 아직 지워지지 않았으면 새 답으로 바꾸고, 30일 안의 기억은 덮어쓰지 않는다
insert into public.search_cache (key, normalized, result, last_used_at) values
  ('old', 'o', '{"v": "옛 답"}', now() - interval '31 days'),
  ('kept', 'k', '{"v": "지금 답"}', now() - interval '1 day');
select public.search_cache_remember('old', 'o', '{"v": "새 답"}');
select public.search_cache_remember('kept', 'k', '{"v": "새 답"}');
select is(public.search_cache_recall('old'), '{"v": "새 답"}'::jsonb, '30일 넘은 기억은 새 답으로 바뀐다');
select is(public.search_cache_recall('kept'), '{"v": "지금 답"}'::jsonb, '30일 안의 기억은 덮어쓰지 않는다');

-- 추천 받기용(조건 없음) 기억은 조건이 있는 새 기억으로 바꾸고, 조건이 있는 기억은 추천 받기용으로 덮지 않는다
insert into public.search_cache (key, normalized, result) values
  ('word', 'w', '{"useConditions": false, "v": "추천용"}'),
  ('cond', 'c', '{"useConditions": true, "v": "조건"}');
select public.search_cache_remember('word', 'w', '{"useConditions": true, "v": "새 조건"}');
select public.search_cache_remember('cond', 'c', '{"useConditions": false, "v": "추천용"}');
select is(public.search_cache_recall('word') ->> 'v', '새 조건', '추천 받기용 기억은 조건이 있는 기억으로 바뀐다');
select is(public.search_cache_recall('cond') ->> 'v', '조건', '조건이 있는 기억은 추천 받기용으로 덮이지 않는다');

-- 서버(service role) 권한으로 넣고 읽을 수 있다, anon은 부르지 못한다
set local role service_role;
select lives_ok($$select public.search_cache_remember('svc', 's', '{}'); select public.search_cache_recall('svc'); select public.search_cache_prune()$$, '서버 권한으로 기억을 넣고 읽고 지운다');
reset role;
set local role anon;
select throws_ok($$select public.search_cache_recall('svc')$$, '42501', null, 'anon은 기억을 읽지 못한다');
reset role;

select * from finish();
rollback;
