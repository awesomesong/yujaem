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

-- 30일 보관(decisions/0011)을 이 두 함수가 정한다. 서버(service role)만 부른다
-- 읽기: 30일 안에 쓴 것만 돌려주고 마지막으로 쓴 때를 지금으로. 30일 넘은 것은 읽지도, 다시 살리지도 않는다
create function public.search_cache_recall(p_key text)
returns jsonb
language sql
set search_path = ''
as $$
  update public.search_cache
  set last_used_at = now()
  where key = p_key and last_used_at > now() - interval '30 days'
  returning result;
$$;

-- 지우기: 30일 넘게 안 쓴 것
create function public.search_cache_prune()
returns void
language sql
set search_path = ''
as $$
  delete from public.search_cache where last_used_at <= now() - interval '30 days';
$$;

revoke all on function public.search_cache_recall(text) from public, anon, authenticated;
revoke all on function public.search_cache_prune() from public, anon, authenticated;
grant execute on function public.search_cache_recall(text) to service_role;
grant execute on function public.search_cache_prune() to service_role;
