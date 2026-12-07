-- 출처끼리 겹친 행사: 제목(띄어쓰기 무시)·시작일·시·군·구가 같으면 사진 있는 쪽만 visible
begin;
select plan(6);

insert into public.items (source_id, source_item_id, category, title, starts_on, ends_on, sigungu_code, sido_code,
  free_basis, original_url, original_site, image_url, listed_on, raw, first_seen_at)
values
  ('culture-info', 'dup-a', 'exhibition', '겹침 시험 음악회', current_date + 3, current_date + 5, '11110', '11',
   '무료', 'https://a.kr', '공식 페이지', null, current_date, '{}', now() - interval '1 day'),
  ('seoul-culture', 'dup-b', 'exhibition', '겹침 시험  음악회', current_date + 3, current_date + 5, '11110', '11',
   '무료', 'https://b.kr', '서울문화포털', '/p.webp', current_date, '{}', now()),
  ('public-events', 'dup-c', 'exhibition', '겹침 시험 음악회', current_date + 3, current_date + 5, '11110', '11',
   '무료', 'https://c.kr', '기관', null, current_date, '{}', now());
update public.items set status = 'hidden' where source_item_id = 'dup-c';

select public.mark_duplicates();
select is((select status::text from public.items where source_item_id = 'dup-b'), 'visible', '사진 있는 쪽이 남는다');
select is((select status::text from public.items where source_item_id = 'dup-a'), 'duplicate', '사진 없는 쪽은 duplicate');
select is((select status::text from public.items where source_item_id = 'dup-c'), 'hidden', '사람이 숨긴 항목은 그대로');

update public.items set status = 'gone' where source_item_id = 'dup-b';
select public.mark_duplicates();
select is((select status::text from public.items where source_item_id = 'dup-a'), 'visible', '남긴 쪽이 사라지면 돌아온다');

set local role anon;
select is((select count(*)::int from public.items where title like '겹침 시험%'), 1, 'anon은 visible만 읽는다');
select throws_ok('select public.mark_duplicates()', '42501', null, 'anon은 겹침 정리를 부를 수 없다');

select * from finish();
rollback;
