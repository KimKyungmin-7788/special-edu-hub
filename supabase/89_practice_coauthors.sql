-- ============================================================
-- 89_practice_coauthors.sql — 수업실천사례 협력수업(공동 작성자) (PRD §13.9)
--
--  - practices.coauthor_ids : 함께 쓴 선생님(회원 id) 목록, 4명까지. 작성자 본인은 넣을 수 없다.
--    고치기·지우기는 지금처럼 작성자 본인·운영진만(공동 작성자는 이름만 함께 보인다).
--  - 뷰 practices_catalog 끝에 coauthors(jsonb: [{id, nickname, avatar_url}], 고른 순서)를 붙인다.
--    탈퇴한 회원은 목록에서 저절로 빠진다.
--
-- 선행: 31, 72. 적용: SQL Editor 에 붙여넣고 실행. 재실행 안전.
-- ============================================================

alter table public.practices
  add column if not exists coauthor_ids uuid[] not null default '{}';

alter table public.practices drop constraint if exists practices_coauthors_check;
alter table public.practices
  add constraint practices_coauthors_check check (
    cardinality(coauthor_ids) <= 4
    and not (owner_id = any (coauthor_ids))
  );

-- 31 이 칼럼별로 쓰기 권한을 주므로 새 칸도 따로 준다.
grant insert (coauthor_ids), update (coauthor_ids) on public.practices to authenticated;

create or replace view public.practices_catalog as
select
  pr.id,
  pr.owner_id,
  pr.title,
  pr.summary,
  pr.cover_url,
  pr.category_ids,
  pr.target,
  pr.lesson_count,
  case when l.locked then ''         else pr.body  end as body,
  case when l.locked then '[]'::jsonb else pr.links end as links,
  case when l.locked then '[]'::jsonb else pr.files end as files,
  jsonb_array_length(pr.files) as file_count,
  pr.visibility,
  pr.status,
  pr.view_count,
  pr.like_count,
  pr.bookmark_count,
  pr.comment_count,
  pr.created_at,
  pr.updated_at,
  l.locked,
  p.nickname   as owner_nickname,
  p.avatar_url as owner_avatar_url,
  case when l.locked then null else pr.plan end as plan,
  coalesce((
    select jsonb_agg(jsonb_build_object('id', cp.id, 'nickname', cp.nickname, 'avatar_url', cp.avatar_url) order by c.ord)
    from unnest(pr.coauthor_ids) with ordinality as c (uid, ord)
    join public.profiles cp on cp.id = c.uid
  ), '[]'::jsonb) as coauthors
from public.practices pr
left join public.profiles p on p.id = pr.owner_id
cross join lateral (
  select coalesce(
    pr.visibility = 'teachers' and not public.can_view_teacher_content(pr.owner_id),
    true
  ) as locked
) l
where pr.status = 'published'
   or pr.owner_id = auth.uid()
   or public.is_staff();

grant select on public.practices_catalog to anon, authenticated;
