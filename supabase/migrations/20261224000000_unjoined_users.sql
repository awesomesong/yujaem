-- 가입 전 계정: 소셜 로그인만 하고 약관에 동의하지 않은 계정(동의 기록도 저장도 없음). 정의는 이 함수 한 곳이다.
-- 동의 창을 닫을 때(auth/actions.ts leave, idle 0초)와 하루 한 번 정리 작업(api/cron/clean-unjoined, idle 24시간)이 부른다.
-- auth.users를 읽어야 해서 security definer로 두고, 서버(service role)만 부른다
create or replace function public.unjoined_users(idle interval)
returns table (user_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
  from auth.users u
  where not exists (select 1 from public.consents c where c.user_id = u.id)
    and not exists (select 1 from public.saves s where s.user_id = u.id)
    and coalesce(u.last_sign_in_at, u.created_at) <= now() - idle;
$$;

-- 함수는 기본으로 모두(public)가 부를 수 있고 Supabase는 anon·authenticated에도 준다. 모두 회수하고 service_role에만 준다
revoke execute on function public.unjoined_users(interval) from public, anon, authenticated;
grant execute on function public.unjoined_users(interval) to service_role;
