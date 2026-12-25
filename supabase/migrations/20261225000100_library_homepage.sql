-- homepage는 원문 버튼에 쓸 주소, source_homepage는 점검 당시 정보나루가 준 주소다.
alter table public.libraries add column source_homepage text;

-- 목록 수집은 last_seen_at도 함께 쓴다. 점검이 homepage만 고칠 때는 실행하지 않는다.
create function public.keep_checked_homepage() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.homepage = old.source_homepage then
    new.homepage := old.homepage;
  elsif new.homepage <> old.homepage then
    new.source_homepage := null;
    new.checked_on := null;
    new.check_failures := 0;
  elsif old.source_homepage is not null then
    -- 정보나루도 점검으로 찾은 주소를 보내기 시작했다.
    new.source_homepage := new.homepage;
  end if;
  return new;
end;
$$;

create trigger keep_checked_homepage before update of last_seen_at on public.libraries
for each row execute function public.keep_checked_homepage();
