-- 조각 7: 단어 검색(PGroonga)과 저장 수. 규칙은 docs/tech/stack.md '검색'·'자연어 검색', 근거와 시험은 research/search-openai/report.md
-- https://supabase.com/docs/guides/database/extensions/pgroonga
create extension if not exists pgroonga with schema extensions;

-- 띄어쓰기·기호 차이를 무시하고 찾는다('독서모임' ↔ '독서 모임'): https://groonga.org/docs/reference/tokenizers/token_ngram.html
create index items_title_search on public.items
  using pgroonga (title) with (tokenizer = 'TokenNgram("loose_blank", true, "loose_symbol", true)');
create index items_place_search on public.items
  using pgroonga (place_name) with (tokenizer = 'TokenNgram("loose_blank", true, "loose_symbol", true)');

-- 저장 수: saves는 자기 줄만 읽혀 누구나 같은 순서를 보려면 개수를 items에 따로 둔다(누가 저장했는지는 남기지 않음)
alter table public.items add column save_count integer not null default 0;

update public.items i
set save_count = s.n
from (select item_id, count(*)::integer as n from public.saves group by item_id) s
where s.item_id = i.id;

create function private.count_saves() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.items set save_count = save_count + 1 where id = new.item_id;
  else
    update public.items set save_count = greatest(save_count - 1, 0) where id = old.item_id;
  end if;
  return null;
end;
$$;

create trigger saves_count after insert or delete on public.saves
  for each row execute function private.count_saves();

-- 단어 검색. p_terms는 낱말마다 하나, 낱말 안의 '|'는 같은 낱말의 다른 꼴(조사를 뗀 꼴)이라 OR로 찾는다(낱말은 8개까지).
-- 낱말마다 제목이나 장소에 있어야 하고(낱말끼리는 모두), p_in_title이 true면 모든 낱말이 제목에 있는 항목만, false면 그 밖의 항목만 준다.
-- supabase-js 필터로는 &@~를 쓸 수 없어 함수로 두고, 분야·지역·끝난 항목·정렬·이어 받기는 부르는 쪽이 이어 붙인다(items 모양 그대로 돌려준다).
-- 조건에 색인 이름을 넣어, 색인 없이 훑는 실행 계획에서도 색인의 토크나이저(loose_blank)를 쓰게 한다. 안 넣으면 행이 적을 때 '독서모임'이 '독서 모임'을 못 찾는다:
-- https://pgroonga.github.io/reference/functions/pgroonga-condition.html (같은 뜻의 옛 표기 pgroonga_full_text_search_condition, 운영 버전을 몰라 이쪽을 쓴다)
-- 검색어를 함수 안 표에서 행마다 꺼내 쓰면 색인 설정이 적용되지 않아(로컬 PGroonga 3.2.5에서 확인), 검색어를 값으로 박은 문장을 만들어 실행한다(format %L로 따옴표 처리).
-- security invoker라 items RLS(anon은 visible만)가 그대로 걸린다.
create function public.search_items(p_terms text[], p_in_title boolean default null)
returns setof public.items
language plpgsql
stable
security invoker
-- search_path를 ''로 두면 두 번째 낱말부터(색인이 아니라 행마다 거르는 조건) 색인 이름을 찾지 못해 아무것도 걸리지 않았다(로컬 PGroonga 3.2.5).
-- 색인이 있는 public으로 고정한다. 함수 안의 이름은 모두 스키마까지 적는다
set search_path = public
as $$
declare
  term text;
  query text;
  in_any text[] := '{}';
  in_title text[] := '{}';
  title_cond text;
  sql text;
begin
  foreach term in array coalesce(p_terms[1:8], '{}') loop
    select string_agg(extensions.pgroonga_query_escape(btrim(w)), ' OR ')
      into query
      from unnest(string_to_array(term, '|')) as w
      where btrim(w) <> '';
    continue when query is null;
    title_cond := format(
      'i.title operator(extensions.&@~) (%L, null, %L)::extensions.pgroonga_full_text_search_condition',
      query, 'items_title_search');
    in_title := in_title || replace(title_cond, 'i.title', 'j.title');
    in_any := in_any || format(
      '(%s or i.place_name operator(extensions.&@~) (%L, null, %L)::extensions.pgroonga_full_text_search_condition)',
      title_cond, query, 'items_place_search');
  end loop;
  if cardinality(in_any) = 0 then
    return;
  end if;
  sql := 'select i.* from public.items i where ' || array_to_string(in_any, ' and ');
  -- 제목 조건을 식(coalesce, =) 안에 넣으면 색인 설정이 적용되지 않아 같은 항목을 다시 찾는 하위 조회의 WHERE로 둔다
  if p_in_title is not null then
    sql := sql || format(
      ' and %s exists (select 1 from public.items j where j.id = i.id and %s)',
      case when p_in_title then '' else 'not' end,
      array_to_string(in_title, ' and '));
  end if;
  return query execute sql;
end;
$$;

grant execute on function public.search_items(text[], boolean) to anon, authenticated;
