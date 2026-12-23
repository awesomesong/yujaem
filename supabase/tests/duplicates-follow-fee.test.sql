-- 같은 행사는 가장 조심스러운 요금 판정을 따른다: 유료로 확인된 행사의 사본은 숨고, 유료 체험 딱지가 있는 쪽이 보인다
begin;
select plan(12);

insert into public.items (source_id, source_item_id, category, title, starts_on, ends_on, sigungu_code, sido_code,
  free_basis, original_url, original_site, image_url, listed_on, raw, conditions, first_seen_at)
values
  ('tour-festival', 'fee-a1', 'travel', '요금 시험 축제', current_date + 1, current_date + 5, '11110', '11',
   '무료', 'https://a.kr', 'x', null, current_date, '{}', '{입장 무료,유료 체험}', now()),
  ('seoul-culture', 'fee-a2', 'travel', '요금 시험축제', current_date + 1, current_date + 5, '11110', '11',
   '무료', 'https://b.kr', 'x', '/p.webp', current_date, '{}', '{}', now() - interval '1 day'),
  ('tour-festival', 'fee-b1', 'travel', '요금 시험 마켓', current_date + 1, current_date + 5, '11110', '11',
   '무료', 'https://c.kr', 'x', '/p.webp', current_date, '{}', '{}', now()),
  ('seoul-culture', 'fee-b2', 'travel', '요금 시험마켓', current_date + 1, current_date + 5, '11110', '11',
   '무료', 'https://d.kr', 'x', null, current_date, '{}', '{}', now()),
  ('seoul-culture', 'fee-c', 'travel', '요금 시험 마켓', current_date + 1, current_date + 5, '11140', '11',
   '무료', 'https://e.kr', 'x', null, current_date, '{}', '{}', now());

create function pg_temp.st(p_id text) returns text language sql as
  $$ select status::text from public.items where source_item_id = p_id $$;

select public.mark_duplicates();
select is(pg_temp.st('fee-a1'), 'visible', '사진이 없어도 유료 체험 딱지가 있는 쪽이 보인다');
select is(pg_temp.st('fee-a2'), 'duplicate', '딱지 없는 쪽은 숨는다');
select is(pg_temp.st('fee-b1'), 'visible', '요금 판정이 같으면 사진 있는 쪽');

update public.items set status = 'flagged', check_reason = '유료 문구' where source_item_id = 'fee-b1';
select public.mark_duplicates();
select is(pg_temp.st('fee-b1'), 'flagged', '점검이 숨긴 것은 그대로 둔다');
select is(pg_temp.st('fee-b2'), 'duplicate', '유료로 확인된 행사는 사본도 보이지 않는다');
select is(pg_temp.st('fee-c'), 'visible', '다른 지역의 같은 이름 행사는 상관없다');

update public.items set status = 'visible', check_reason = null where source_item_id = 'fee-b1';
select public.mark_duplicates();
select is(pg_temp.st('fee-b1'), 'visible', '요금이 사라져 돌아오면 다시 하나만 보인다');

update public.items set status = 'flagged', check_reason = '링크 죽음' where source_item_id = 'fee-b1';
select public.mark_duplicates();
select is(pg_temp.st('fee-b2'), 'visible', '링크만 죽었으면 사본이 대신 보인다');

update public.items set status = 'visible', check_reason = '유료 체험' where source_item_id = 'fee-a2';
update public.items set conditions = '{}' where source_item_id = 'fee-a1';
select public.mark_duplicates();
select is(pg_temp.st('fee-a2'), 'visible', '원문 점검이 찾은 유료 체험도 같은 기준');

-- 유료로 숨긴 행사가 출처에서 사라졌다 돌아오면 수집이 visible로 되살린다. 판정은 check_reason에 남아 있다
update public.items set status = 'visible', check_reason = '유료 문구' where source_item_id = 'fee-b1';
update public.items set status = 'visible', check_reason = null where source_item_id = 'fee-b2';
update public.items set status = 'visible', check_reason = '유료 문구' where source_item_id = 'fee-c';
select public.mark_duplicates();
select is(pg_temp.st('fee-b1'), 'flagged', '유료로 확인된 행사가 되살아나면 다시 숨겨 날마다 점검받는다');
select is(pg_temp.st('fee-b2'), 'duplicate', '그 사본도 보이지 않는다');
select is(pg_temp.st('fee-c'), 'flagged', '사본이 없어도 같다');

select * from finish();
rollback;
