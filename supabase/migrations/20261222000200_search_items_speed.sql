-- 흔한 낱말 검색 속도: 찾은 항목마다 제목을 다시 찾지 않게 한다. 결과·이름·인자·권한은 그대로다(20261222000000_search.sql의 search_items)
-- - p_in_title이 true면 제목 조건만으로 찾는다(제목에 있으면 '제목이나 장소'는 늘 참)
-- - false면 제목에 있는 항목을 한 번만 찾아 뺀다. not in은 하위 조회를 한 번 해시로 만들어 견준다(id는 null이 없어 뜻이 같다).
--   not exists로 쓰면 PGroonga의 행 수 추정이 작아 항목마다 견주는 계획이 골라져 1만 개에서 더 느렸다(로컬 측정)
-- 제목 조건은 지금처럼 WHERE에 둔다(식 안에 넣으면 색인 설정이 적용되지 않는다)
create or replace function public.search_items(p_terms text[], p_in_title boolean default null)
returns setof public.items
language plpgsql
stable
security invoker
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
    in_title := in_title || title_cond;
    in_any := in_any || format(
      '(%s or i.place_name operator(extensions.&@~) (%L, null, %L)::extensions.pgroonga_full_text_search_condition)',
      title_cond, query, 'items_place_search');
  end loop;
  if cardinality(in_any) = 0 then
    return;
  end if;
  if p_in_title then
    sql := 'select i.* from public.items i where ' || array_to_string(in_title, ' and ');
  else
    sql := 'select i.* from public.items i where ' || array_to_string(in_any, ' and ');
    if not p_in_title then
      sql := sql || format(' and i.id not in (select i.id from public.items i where %s)', array_to_string(in_title, ' and '));
    end if;
  end if;
  return query execute sql;
end;
$$;
