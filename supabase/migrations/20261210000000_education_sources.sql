-- 조각 4 출처 두 곳: 무료 교육·공부·요리. 고르기 규칙은 venture/docs/tech/collection.md 3절
insert into public.sources (id, name, credit) values
  ('lifelong-learning', '전국평생학습강좌표준데이터', '공공데이터포털 전국평생학습강좌표준데이터'),
  ('seoul-booking-education', '서울 공공서비스예약 교육', '서울시 공공서비스예약')
on conflict (id) do nothing;
