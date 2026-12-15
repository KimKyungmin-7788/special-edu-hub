-- ============================================================
-- 93_site_updates_image.sql — 새 소식에 그림 한 장 (2026-12-15)
--
-- 설계 요약
--  - site_updates.image_url: 소식 맨 위에 보여 줄 그림의 공개 주소(선택). 없으면 null.
--  - 그림 파일은 기존 app-previews 버킷의 운영진 본인 폴더에 담는다(53 의 본인 폴더 정책 그대로).
--    그래서 버킷이 받는 파일 종류에 그림(png·jpeg·webp·gif)을 더한다. 크기 한도 5MB 는 그대로.
--  - 쓰기·고치기는 기존 site_updates 정책(운영진만)을 따른다.
--
-- 적용: SQL Editor 에 전체 붙여넣고 실행. 재실행 안전.
-- 선행: 53(app-previews), 54(site_updates).
-- ============================================================
begin;

alter table public.site_updates add column if not exists image_url text;

alter table public.site_updates drop constraint if exists site_updates_image_url_https;
alter table public.site_updates add constraint site_updates_image_url_https
  check (image_url is null or image_url ~ '^https://');

update storage.buckets
set allowed_mime_types = array['video/mp4','video/webm','image/png','image/jpeg','image/webp','image/gif']
where id = 'app-previews';

commit;

-- 확인(선택): image_url 칸과 버킷 파일 종류
-- select image_url from public.site_updates limit 1;
-- select allowed_mime_types from storage.buckets where id = 'app-previews';
