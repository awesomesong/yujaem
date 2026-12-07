-- 전국 지역 표: 시·도 16개(2026-07-01 광주·전남 통합 뒤), 시·군·구 코드 모양, 누구나 읽기
begin;
select plan(6);

select is((select count(distinct sido_code)::int from public.regions), 16, '시·도 16개');
select is((select count(*)::int from public.regions where sido_code = '11'), 25, '서울 25개 구');
select is((select count(*)::int from public.regions where sido_code = '12'), 27, '전남광주 27개 시·군·구');
select is(
  (select count(*)::int from public.regions where sigungu_code !~ '^\d{5}$' or left(sigungu_code, 2) <> sido_code),
  0,
  '시·군·구 코드는 5자리이고 앞 2자리가 시·도 코드'
);
select is(
  (select count(*)::int from public.regions where sido_code in ('29', '46')),
  0,
  '옛 광주(29)·전남(46) 코드는 없다'
);

set local role anon;
select is((select count(*)::int from public.regions), 230, 'anon도 전국 지역을 읽는다');

select * from finish();
rollback;
