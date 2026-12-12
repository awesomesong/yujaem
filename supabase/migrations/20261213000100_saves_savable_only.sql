-- 저장은 한때 피드에 보였던 항목(visible·ended·gone)만 받는다. 숨긴(hidden)·중복(duplicate) 항목을
-- 앱을 거치지 않고 DB API로 저장해 "저장한 항목은 상태와 상관없이 읽는다" 규칙으로 그 내용을 읽는 길을 막는다
-- 상태는 RLS로 안 보이는 항목(끝난 항목)도 봐야 해서 노출되지 않는 private 스키마의 security definer 함수로 본다
-- https://supabase.com/docs/guides/database/postgres/row-level-security (Use security definer functions)
create schema if not exists private;
grant usage on schema private to authenticated;

create function private.item_savable(p_item_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.items
    where id = p_item_id and status in ('visible', 'ended', 'gone')
  );
$$;

revoke all on function private.item_savable(uuid) from public, anon;
grant execute on function private.item_savable(uuid) to authenticated;

drop policy "자기 저장만 넣는다" on public.saves;
create policy "자기 저장만 넣는다" on public.saves for insert to authenticated
  with check ((select auth.uid()) = user_id and private.item_savable(item_id));
