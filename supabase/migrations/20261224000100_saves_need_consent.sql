-- 저장은 약관에 동의한 회원만 넣는다. 앱(signedInDb)을 거치지 않고 DB API로 직접 저장하는 길도 막는다. 약관 판은 보지 않는다(hasJoined와 같은 기준)
-- 동의 조건은 행마다가 아니라 한 요청에 한 번만 계산되고(바깥 행을 읽지 않는 하위 쿼리), consents의 PK 첫 열로 찾는다
-- https://supabase.com/docs/guides/database/postgres/row-level-security
alter policy "자기 저장만 넣는다" on public.saves
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.consents c where c.user_id = (select auth.uid()))
    and private.item_savable(item_id)
  );
