-- 조각 7: 같은 문장 캐시. AI가 바꾼 조건·추천(행사 목록은 아님)을 정규화한 검색어 키로 모두가 같이 쓴다(docs/tech/stack.md '자연어 검색')
-- 누가 검색했는지는 남기지 않는다. 서버(service role)만 읽고 쓴다: RLS를 켜고 anon·authenticated 규칙을 두지 않는다
create table public.search_cache (
  key text primary key,
  normalized text not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz not null default now()
);

alter table public.search_cache enable row level security;

-- 30일 동안 다시 쓰이지 않은 행을 지울 때 쓴다
create index search_cache_last_used on public.search_cache (last_used_at);

-- Supabase는 public 표에 anon·authenticated 권한을 기본으로 준다. 규칙이 없으면 0줄이 보이지만, 권한도 빼 둔다
revoke all on public.search_cache from anon, authenticated;
