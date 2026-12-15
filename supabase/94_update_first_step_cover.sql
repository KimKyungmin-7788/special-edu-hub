-- ============================================================
-- 94_update_first_step_cover.sql — '바이브코딩 기초 연수 공개' 소식에 연수 첫 장 그림 넣기(2026-12-15)
--
--  - image_url(93)에 누리집에 함께 배포한 그림(public/updates/first-step-cover.png) 주소를 넣는다.
--  - created_at 을 지금으로 바꿔, 이미 팝업을 닫은 사람에게도 접속할 때 팝업이 한 번 더 뜨게 한다
--    (팝업은 '마지막으로 본 소식 시각'보다 새 소식만 띄운다).
--  - 재실행 안전: 그림이 이미 들어간 글은 다시 바꾸지 않는다(시각도 그대로).
-- 선행: 93.
-- ============================================================
update public.site_updates
set image_url = 'https://special-edu-hub.vercel.app/updates/first-step-cover.png',
    created_at = now()
where title like '바이브코딩 기초 연수 공개%'
  and image_url is null;

-- 확인(선택): 한 줄이 보이면 적용된 것
-- select title, image_url, created_at from public.site_updates where image_url is not null;
