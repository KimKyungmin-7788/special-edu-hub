-- 96_apps_created_at_time.sql
-- 수업자료(apps)의 올린 때(created_at)를 날짜만이 아니라 시각까지 저장한다.
--
-- 문제(2026-12-17): created_at 이 date(날짜만, 기본값 current_date)라서
--  - 같은 날 올린 자료끼리는 순서가 뒤섞이고
--  - 화면의 '몇 시간 전'이 그날 0시(UTC, 한국 시각 오전 9시)부터 계산돼 방금 올린 자료가 '6시간 전'으로 보였다.
--
-- 하는 일
--  1. apps_catalog 보기를 잠시 지우고 created_at 을 timestamptz(시각 포함, 기본값 now())로 바꾼다.
--  2. 이미 올라온 자료는 등록할 때 함께 남은 첫 점검·검토 기록(app_checks·app_review_events)의 시각으로 채운다.
--     그 기록의 날짜가 원래 날짜와 같을 때만 채우고, 기록이 없으면 그날 0시(UTC)로 둔다.
--  3. apps_catalog 보기를 68번과 같은 내용으로 다시 만들고 읽기 권한을 다시 준다.
-- 다시 실행해도 안전하다(이미 timestamptz면 1·2단계는 건너뛴다).

begin;

do $$
begin
  if (select data_type from information_schema.columns
       where table_schema = 'public' and table_name = 'apps' and column_name = 'created_at') = 'date' then

    drop view if exists public.apps_catalog;

    alter table public.apps
      alter column created_at drop default,
      alter column created_at type timestamptz using (created_at::timestamp at time zone 'UTC'),
      alter column created_at set default now();

    update public.apps a
       set created_at = s.t
      from (
        select x.id,
               least(
                 (select min(c.created_at) from public.app_checks c where c.app_id = x.id),
                 (select min(e.created_at) from public.app_review_events e where e.app_id = x.id)
               ) as t
          from public.apps x
      ) s
     where s.id = a.id
       and s.t is not null
       and (s.t at time zone 'UTC')::date = (a.created_at at time zone 'UTC')::date;
  end if;
end $$;

create or replace view public.apps_catalog as
select
  a.id,
  a.title,
  case when l.locked then '' else a.app_url end     as app_url,
  a.thumbnail_url,
  coalesce(nullif(btrim(p.nickname), ''), a.author_name) as author_name,
  case when l.locked then '' else a.description end as description,
  a.category_ids,
  a.view_count,
  a.like_count,
  a.bookmark_count,
  a.created_at,
  a.owner_id,
  a.status,
  a.sort_order,
  a.visibility,
  l.locked,
  p.avatar_url as owner_avatar_url,
  a.summary,
  a.comment_count,
  case when l.locked then '' else a.achievement_standards end as achievement_standards,
  case when l.locked then '' else a.educational_intent end    as educational_intent,
  case when l.locked then '' else a.use_case_type end         as use_case_type,
  case when l.locked then '' else a.use_case end              as use_case,
  case when l.locked then '{}'::text[] else a.achievement_codes end as achievement_codes,
  case when l.locked then null else a.preview_url end         as preview_url,
  a.is_seedling,
  a.review_status,
  a.verification_status
from public.apps a
left join public.profiles p on p.id = a.owner_id
cross join lateral (
  select coalesce(
    a.visibility = 'teachers' and not public.can_view_teacher_content(a.owner_id),
    true  -- 판단 불가면 잠근다
  ) as locked
) l
where (a.status = 'published' and a.review_status = 'approved')
   or (a.owner_id is not null and a.owner_id = auth.uid())
   or public.is_staff();

grant select on public.apps_catalog to anon, authenticated;

commit;

-- 확인: 최근 자료가 시각까지 나오고 올린 순서대로인지
-- select title, created_at from public.apps order by created_at desc limit 5;
