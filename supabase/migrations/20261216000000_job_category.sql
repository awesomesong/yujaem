-- 조각 12 취업 분야와 정부24. 고르기 규칙은 docs/tech/collection.md 3절
-- 더한 enum 값은 같은 트랜잭션에서 쓸 수 없어 여기서는 쓰지 않는다
-- https://www.postgresql.org/docs/current/sql-altertype.html
alter type public.category add value if not exists 'job' after 'education';

alter table public.items
  -- 사는 곳과 상관없이 신청하는 나라 사업. 시·도 전체 사업은 sido_code만 있고 sigungu_code가 비어 있다
  add column is_nationwide boolean not null default false,
  -- 신청 기간이 날짜도 상시도 아님: 화면에 '기간은 원문 확인'
  add column period_unclear boolean not null default false;

insert into public.sources (id, name, credit) values ('gov24', '정부24 공공서비스', '정부24')
on conflict (id) do nothing;
