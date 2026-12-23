-- 실패했거나 오래 걸린 출처 호출을 실행마다 남긴다(나중에 원인을 찾는 데 쓴다, docs/tech/collection.md 5절).
-- 한 칸 = {target, kind, detail, tries, ms, at}. 읽기는 다른 칸과 같이 service role만(표 권한 그대로)
alter table public.collect_runs add column call_issues jsonb not null default '[]';
