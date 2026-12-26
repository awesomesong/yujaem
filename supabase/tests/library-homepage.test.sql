begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into public.libraries (lib_code, name, sido_code, sigungu_code, homepage, checked_on, check_failures)
values ('URL1', '도서관', '11', '11440', 'https://lib.example/', current_date, 2);

select lives_ok($$select public.sync_library_list('library', 1,
  '[{"lib_code":"URL1","name":"도서관","sido_code":"11","sigungu_code":"11440","homepage":"https://lib.example/new"}]', 2)$$,
  '정보나루에서 다른 주소가 왔다');
select is((select checked_on from public.libraries where lib_code = 'URL1'), null, '새 주소는 바로 점검한다');
select is((select check_failures from public.libraries where lib_code = 'URL1'), 0, '옛 주소 실패를 이어 세지 않는다');

update public.libraries set source_homepage = homepage, homepage = 'https://lib.example/' where lib_code = 'URL1';
select public.sync_library_list('library', 1,
  '[{"lib_code":"URL1","name":"도서관","sido_code":"11","sigungu_code":"11440","homepage":"https://lib.example/new"}]', 2);
select is((select homepage from public.libraries where lib_code = 'URL1'), 'https://lib.example/', '같은 원주소가 다시 오면 확인한 첫 화면을 유지한다');

select public.sync_library_list('library', 1,
  '[{"lib_code":"URL1","name":"도서관","sido_code":"11","sigungu_code":"11440","homepage":"https://new.example/"}]', 2);
select is((select homepage from public.libraries where lib_code = 'URL1'), 'https://new.example/', '원주소가 바뀌면 새 주소로 교체한다');
select is((select source_homepage from public.libraries where lib_code = 'URL1'), null, '옛 주소와의 연결을 푼다');
select * from finish();
rollback;
