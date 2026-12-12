-- 도서관 목록을 DB에 두고 실행마다 몇 쪽씩만 새로 받는다(docs/tech/collection.md 2절).
-- 정보나루 libSrch는 처음 부르는 쪽을 1분쯤 늦게 줘서 한 번 실행에 전국 목록을 다 받지 못한다(2026-12-13)
-- libraries.last_seen_at은 이제 '목록에서 마지막으로 본 때'다. 인기 대출을 불렀다고 바꾸지 않는다

alter table public.source_cursors
  -- 책만: 다음 실행이 이어 받을 도서관 목록 쪽(null이면 1쪽부터)
  add column list_page integer,
  -- 책만: 지금 목록 바퀴를 1쪽부터 받기 시작한 때와 그 앞 바퀴를 시작한 때
  add column list_lap_started_at timestamptz,
  add column list_prev_lap_started_at timestamptz;

-- 이번에 받은 목록 쪽의 도서관을 넣거나 고치고, 바퀴가 끝났으면(p_next가 null) 안 나온 도서관을 지운다:
-- 한 실행에 받은 바퀴(p_from = 1)는 그 바퀴에 안 나온 도서관을, 여러 날에 걸친 바퀴는 두 바퀴 연속 안 나온 도서관을.
-- 바퀴 도중 앞 순서 도서관이 빠지면 쪽이 당겨져 한 곳을 못 볼 수 있어서다.
-- 지운 도서관의 소장 줄은 함께 지워진다(on delete cascade). 남은 도서관 코드를 돌려준다(sync_book_holdings의 p_active)
-- p_from: 이번에 부르기 시작한 쪽(1이면 새 바퀴), p_libraries: [{lib_code, name, sido_code, sigungu_code, homepage}]
create or replace function public.sync_library_list(
  p_source_id text,
  p_from integer,
  p_libraries jsonb,
  p_next integer default null
) returns text[]
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.source_cursors (source_id) values (p_source_id) on conflict (source_id) do nothing;
  if p_from = 1 then
    update public.source_cursors
    set list_prev_lap_started_at = list_lap_started_at, list_lap_started_at = now()
    where source_id = p_source_id;
  end if;

  insert into public.libraries (lib_code, name, sido_code, sigungu_code, homepage, last_seen_at)
  select x.lib_code, x.name, x.sido_code, x.sigungu_code, x.homepage, now()
  from jsonb_to_recordset(p_libraries) as x(lib_code text, name text, sido_code text, sigungu_code text, homepage text)
  on conflict (lib_code) do update set
    name = excluded.name,
    sido_code = excluded.sido_code,
    sigungu_code = excluded.sigungu_code,
    homepage = excluded.homepage,
    last_seen_at = excluded.last_seen_at;

  if p_next is null then
    delete from public.libraries
    where last_seen_at < (
      select case when p_from = 1 then list_lap_started_at else list_prev_lap_started_at end
      from public.source_cursors where source_id = p_source_id
    );
  end if;

  update public.source_cursors set list_page = p_next where source_id = p_source_id;
  return array(select lib_code from public.libraries order by lib_code);
end;
$$;

revoke execute on function public.sync_library_list(text, integer, jsonb, integer) from public, anon, authenticated;
grant execute on function public.sync_library_list(text, integer, jsonb, integer) to service_role;
