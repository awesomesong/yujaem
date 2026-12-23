-- 조각 11: 약관 동의 기록. 로그인할 때 동의한 약관 시행일과 시각을 남기고, 계정을 지우면 함께 지운다(spec.md 만드는 순서 11)
-- RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
create table public.consents (
  user_id uuid not null references auth.users (id) on delete cascade,
  -- docs/legal/terms.md 부칙의 시행일
  terms_version date not null,
  agreed_at timestamptz not null default now(),
  primary key (user_id, terms_version)
);

alter table public.consents enable row level security;

create policy "자기 동의만 읽는다" on public.consents for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "자기 동의만 넣는다" on public.consents for insert to authenticated
  with check ((select auth.uid()) = user_id);

revoke all on public.consents from anon;
revoke update, delete, truncate on public.consents from authenticated;
-- 동의 시각은 DB가 정한다: 로그인한 사람은 계정과 약관 판만 넣을 수 있다(열 단위 권한)
-- https://www.postgresql.org/docs/current/sql-grant.html
revoke insert on public.consents from authenticated;
grant insert (user_id, terms_version) on public.consents to authenticated;
