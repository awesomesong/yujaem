-- 취업 두 출처의 같은 사업: 같은 지역 범위에서 이름이 같으면 먼저 받은 것만 visible
begin;
select plan(17);

select is(public.job_title_key('2026년 평택시 청년 면접정장 무료대여 서비스', '경기', '평택시'),
  public.job_title_key('청년 면접정장 무료대여 서비스', '경기', '평택시'), '해·지역 이름·꼬리를 뗀다');
select is(public.job_title_key('경기도 청년 면접수당', '경기', null),
  public.job_title_key('청년 면접수당 지원사업', '경기', null), '시·도 이름도 뗀다');
select isnt(public.job_title_key('청년 면접수당', '경기', null),
  public.job_title_key('청년 면접정장 대여', '경기', null), '다른 사업은 다르다');
select isnt(public.job_title_key('(인천환경공단)청년 체험형 인턴 운영', '인천', null),
  public.job_title_key('(인천교통공사)청년 체험형 인턴 운영', '인천', null), '괄호 안 기관이 다르면 다른 모집이다');
select is(public.job_title_key('(서해구) 청년도전지원사업 안내', '인천', '서해구'),
  public.job_title_key('2026년 청년도전지원사업', '인천', '서해구'), '괄호로 적은 지역 이름과 안내도 뗀다');
select is(public.job_title_key('경기도 평택시 청년 면접정장 대여', '경기', '평택시'),
  public.job_title_key('청년 면접정장 대여', '경기', '평택시'), '시·도와 시·군·구가 이어져도 뗀다');
select is(public.job_title_key('[광주광역시]2026년 청년도전지원사업', '전남광주', null),
  public.job_title_key('청년도전지원사업', '전남광주', null), '짧은 이름과 다른 정식 이름도 뗀다');
select is(public.job_title_key('지원사업 (가)', '경기', null), '지원사업가', '거의 다 떨어지면 전체 이름으로 견준다');

insert into public.items (source_id, source_item_id, category, title, starts_on, ends_on, sigungu_code, sido_code,
  is_nationwide, free_basis, original_url, original_site, listed_on, raw, first_seen_at)
values
  ('gov24', 'jd-a', 'job', '겹침시험 면접수당', null, null, '41220', '41', false, '무료', 'https://a.kr', '정부24', current_date, '{}', now() - interval '1 day'),
  ('youth-policy', 'jd-b', 'job', '2026년 평택시 겹침시험 면접수당 지원사업', current_date - 1, current_date + 5, '41220', '41', false, '무료', 'https://b.kr', '온통청년', current_date, '{}', now()),
  ('youth-policy', 'jd-c', 'job', '겹침시험 면접수당', null, null, null, '41', false, '무료', 'https://c.kr', '온통청년', current_date, '{}', now()),
  ('gov24', 'jd-d', 'job', '겹침시험 면접수당', null, null, null, null, true, '무료', 'https://d.kr', '정부24', current_date, '{}', now() - interval '1 day'),
  ('youth-policy', 'jd-e', 'job', '겹침시험 면접수당 운영', null, null, null, null, true, '무료', 'https://e.kr', '온통청년', current_date, '{}', now()),
  ('lifelong-learning', 'jd-f', 'education', '겹침시험 면접수당', null, null, '41220', '41', false, '무료', 'https://f.kr', '기관', current_date, '{}', now()),
  ('youth-policy', 'jd-g', 'job', '겹침시험 증명사진', null, null, '41220', '41', false, '무료', 'https://g.kr', '온통청년', current_date, '{}', now()),
  ('youth-policy', 'jd-h', 'job', '겹침시험 증명사진 지원', current_date - 1, current_date + 5, '41220', '41', false, '무료', 'https://h.kr', '온통청년', current_date, '{}', now());
update public.items set id = case source_item_id when 'jd-g' then '00000000-0000-4000-8000-000000000001'::uuid
  else '00000000-0000-4000-8000-000000000002'::uuid end where source_item_id in ('jd-g', 'jd-h');

select public.mark_duplicates();
select is((select status::text from public.items where source_item_id = 'jd-a'), 'visible', '먼저 받은 정부24가 남는다');
select is((select status::text from public.items where source_item_id = 'jd-b'), 'duplicate', '같은 구의 온통청년은 숨는다');
select is((select status::text from public.items where source_item_id = 'jd-c'), 'visible', '시·도 전체 사업은 따로 본다');
select is((select status::text from public.items where source_item_id = 'jd-e'), 'duplicate', '전국 사업끼리도 합친다');
select is((select status::text from public.items where source_item_id = 'jd-h'), 'visible', '같이 받았으면 신청 끝날이 적힌 쪽이 남는다');
select is((select status::text from public.items where source_item_id = 'jd-f'), 'visible', '취업이 아닌 분야는 이름만으로 합치지 않는다');

update public.items set status = 'gone' where source_item_id = 'jd-a';
select public.mark_duplicates();
select is((select status::text from public.items where source_item_id = 'jd-b'), 'visible', '남긴 쪽이 사라지면 돌아온다');

set local role anon;
select throws_ok('select public.mark_duplicates()', '42501', null, 'anon은 겹침 정리를 부를 수 없다');
select throws_ok($$select public.job_title_key('a', null, null)$$, '42501', null, 'anon은 이름 정리도 부를 수 없다');

select * from finish();
rollback;
