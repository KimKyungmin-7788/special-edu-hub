-- ============================================================
-- 90_seedling_approve_practice_teachers.sql (2026-12-04)
--
--  1) 새싹자료 일괄 승인
--     11/22 에 등록된 새싹자료 52개가 자동 점검을 한 번도 받지 않아 '점검 대기'(pending)에 머물러
--     작성자·운영진 말고는 보이지 않았다. 공개 중(published)이면서 점검 대기이고 점검·검토 이력이
--     하나도 없는 새싹자료만 '공개'(approved)로 바꾼다. 마크는 그대로(점검 미확인).
--     바꾸는 길은 68 의 set_app_review 하나뿐이라 이력(app_review_events)도 함께 남는다.
--  2) 수업실천사례는 모두 인증교사만
--     기존 사례를 모두 visibility='teachers' 로 바꾸고, 새로 쓰거나 고칠 때도 트리거가 'teachers' 로 고정한다.
--     인증 안 한 방문자에게는 지금의 교사 전용 사례처럼 제목·사진·작성자만 보이고
--     본문·지도안·첨부·링크는 뷰(practices_catalog)에서 잠긴다(뷰는 바꾸지 않는다).
--
-- 선행: 31, 61, 68, 89. 적용: SQL Editor 에 붙여넣고 실행. 재실행 안전.
-- ============================================================

begin;

-- ── 1. 새싹자료 일괄 승인 ────────────────────────────────
do $$
declare
  r record;
begin
  for r in
    select a.id, a.verification_status
      from public.apps a
     where a.is_seedling
       and a.status = 'published'
       and a.review_status = 'pending'
       and not exists (select 1 from public.app_review_events e where e.app_id = a.id)
       and not exists (select 1 from public.app_checks c where c.app_id = a.id)
  loop
    perform public.set_app_review(r.id, 'approved', r.verification_status, null, '새싹자료 점검 대기분 일괄 승인(90)');
  end loop;
end;
$$;

-- ── 2. 수업실천사례는 모두 인증교사만 ─────────────────────
alter table public.practices alter column visibility set default 'teachers';

create or replace function public.practices_force_teachers()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.visibility := 'teachers';
  return new;
end;
$$;

drop trigger if exists practices_force_teachers on public.practices;
create trigger practices_force_teachers
  before insert or update of visibility on public.practices
  for each row execute function public.practices_force_teachers();

update public.practices set visibility = 'teachers' where visibility <> 'teachers';

commit;

-- 확인용(실행 후):
-- select is_seedling, review_status, count(*) from public.apps where status = 'published' group by 1, 2;
-- select visibility, count(*) from public.practices group by 1;
