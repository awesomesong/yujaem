-- 여러 출처에 같은 행사가 있을 때 하나만 보이고 나머지가 갖는 상태. 피드·RLS는 visible만 읽어 자동으로 빠진다
-- 새 enum 값은 만든 트랜잭션 안에서 쓸 수 없어 따로 둔다: https://www.postgresql.org/docs/current/sql-altertype.html
alter type public.item_status add value if not exists 'duplicate';
