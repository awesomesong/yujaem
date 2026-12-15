-- 분야 목록(src/lib/categories.ts)에 없는 trend·space 값을 없앤다
-- enum 값은 지울 수 없어 타입을 새로 만들어 바꾼다: https://www.postgresql.org/docs/current/sql-altertype.html
-- 두 분야의 항목이 남아 있으면 변환이 실패하고 아무것도 바뀌지 않는다
begin;

alter type public.category rename to category_old;

create type public.category as enum (
  'study', 'book', 'movie', 'exhibition', 'education', 'job', 'cooking', 'sports', 'travel'
);

alter table public.items
  alter column category type public.category using category::text::public.category;

drop type public.category_old;

commit;
