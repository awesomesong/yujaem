-- 조각 8: 저장(찜). 규칙은 venture/docs/tech/collection.md 5·6절
-- RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
create table public.saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.saves enable row level security;

-- saves 규칙은 items를 읽지 않는다(items 규칙이 saves를 읽으므로 서로 읽는 고리를 만들지 않는다)
create policy "자기 저장만 읽는다" on public.saves for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "자기 저장만 넣는다" on public.saves for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "자기 저장만 지운다" on public.saves for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.saves from anon;
revoke update, truncate on public.saves from authenticated;

-- 저장한 항목은 상태와 상관없이 읽는다(끝난·사라진 항목도 저장함에 보이게). 같은 명령의 permissive 규칙은 OR로 합쳐진다
create policy "저장한 항목은 상태와 상관없이 읽는다" on public.items for select to authenticated
  using (exists (
    select 1 from public.saves
    where saves.item_id = items.id and saves.user_id = (select auth.uid())
  ));
