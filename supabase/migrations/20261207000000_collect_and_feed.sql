-- 수집한 무료 항목과 피드. 칸의 뜻과 출처별 규칙은 venture/docs/tech/collection.md
-- RLS: https://supabase.com/docs/guides/database/postgres/row-level-security

create type public.category as enum (
  'study', 'book', 'movie', 'exhibition', 'education', 'trend', 'space', 'cooking', 'sports', 'travel'
);
create type public.item_status as enum ('visible', 'hidden', 'ended', 'gone');

create table public.sources (
  id text primary key,
  name text not null,
  -- 상세 화면 출처 줄에 보이는 이름
  credit text not null,
  enabled boolean not null default true
);

create table public.regions (
  sigungu_code char(5) primary key,
  sido_code char(2) not null,
  sido_name text not null,
  sigungu_name text not null,
  -- 출처가 쓰는 다른 이름들(예: '서울특별시 마포구', '마포구')
  aliases text[] not null default '{}'
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references public.sources (id),
  source_item_id text not null,
  category public.category not null,
  title text not null,
  creator_text text,
  starts_on date,
  ends_on date,
  apply_ends_on date,
  time_text text,
  place_name text,
  address text,
  sido_code char(2),
  sigungu_code char(5) references public.regions (sigungu_code),
  is_online boolean not null default false,
  lat double precision,
  lng double precision,
  target_text text,
  conditions text[] not null default '{}',
  free_basis text not null,
  original_url text not null,
  original_site text not null,
  image_url text,
  image_license text,
  -- 피드 순서(최근 등록순). 출처가 올린 날, 없으면 처음 받은 날(한국 날짜)
  listed_on date not null,
  status public.item_status not null default 'visible',
  raw jsonb not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, source_item_id)
);

create index items_feed_idx on public.items (status, category, sido_code, sigungu_code, listed_on desc, id);

create table public.source_cursors (
  source_id text primary key references public.sources (id),
  next_page text,
  last_success_at timestamptz,
  last_success_count integer
);

create table public.collect_runs (
  id bigint generated always as identity primary key,
  source_id text not null references public.sources (id),
  started_at timestamptz not null,
  finished_at timestamptz,
  received integer not null default 0,
  free integer not null default 0,
  inserted integer not null default 0,
  updated integer not null default 0,
  rejected jsonb not null default '{}',
  marked_ended integer not null default 0,
  marked_gone integer not null default 0,
  error text
);

-- 모든 테이블 RLS. 쓰기 규칙은 두지 않아 수집 작업(service role)만 쓴다
alter table public.sources enable row level security;
alter table public.regions enable row level security;
alter table public.items enable row level security;
alter table public.source_cursors enable row level security;
alter table public.collect_runs enable row level security;

create policy "누구나 켜진 출처를 읽는다" on public.sources for select to anon, authenticated using (enabled);
create policy "누구나 지역을 읽는다" on public.regions for select to anon, authenticated using (true);
create policy "누구나 보이는 항목을 읽는다" on public.items for select to anon, authenticated
  using (status = 'visible');

-- 규칙이 없어도 RLS가 막지만, 쓰기 권한 자체를 거둬 두 겹으로 막는다
revoke insert, update, delete, truncate on public.sources, public.regions, public.items
  from anon, authenticated;
revoke all on public.source_cursors, public.collect_runs from anon, authenticated;

insert into public.sources (id, name, credit) values
  ('seoul-culture', '서울 문화행사 정보', '서울문화포털');

-- 서울 25개 구(행정표준코드 시·군·구 5자리). 전국은 조각 2에서
insert into public.regions (sigungu_code, sido_code, sido_name, sigungu_name, aliases)
select code, '11', '서울', name, array[name, '서울특별시 ' || name, '서울 ' || name]
from (values
  ('11110', '종로구'), ('11140', '중구'), ('11170', '용산구'), ('11200', '성동구'), ('11215', '광진구'),
  ('11230', '동대문구'), ('11260', '중랑구'), ('11290', '성북구'), ('11305', '강북구'), ('11320', '도봉구'),
  ('11350', '노원구'), ('11380', '은평구'), ('11410', '서대문구'), ('11440', '마포구'), ('11470', '양천구'),
  ('11500', '강서구'), ('11530', '구로구'), ('11545', '금천구'), ('11560', '영등포구'), ('11590', '동작구'),
  ('11620', '관악구'), ('11650', '서초구'), ('11680', '강남구'), ('11710', '송파구'), ('11740', '강동구')
) as v (code, name);
