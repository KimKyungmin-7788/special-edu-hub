-- ============================================================
-- 95_training_engagement.sql — 연수(고정 연수)마다 조회수·좋아요 (협업 85 와 같은 방식, 2026-12-15)
--
--  - training_stats: 연수(track = '<영역>/<세부 연수>', 예 'vibecoding/first-step')별 view_count·like_count.
--    누구나 읽고, 직접 못 고친다. 아래 함수·트리거로만 바뀐다.
--  - 조회수: increment_training_view RPC(+1). 새로고침 어뷰징은 화면에서 같은 연수 하루 1회로 막는다.
--  - 좋아요: training_likes((user_id, track) 복합 PK = 1인 1회). 본인 행만 RLS.
--    누를 수 있는 사람 = 교사인증 회원(연수를 볼 수 있는 사람과 같음). 트리거로 like_count ±1.
--  - 회원 연수 글(/training/share/<id>)은 게시판 글이라 기존 게시판 조회수·좋아요(45)를 그대로 쓴다.
--
-- 선행: 12(is_verified_teacher). 적용: SQL Editor 에 전체 붙여넣고 실행. 재실행 안전.
-- ============================================================
begin;

-- ── 1. 연수별 숫자 ───────────────────────────────────────
create table if not exists public.training_stats (
  track      text    primary key check (track ~ '^[a-z0-9-]{1,40}/[a-z0-9-]{1,40}$'),
  view_count integer not null default 0,
  like_count integer not null default 0
);
alter table public.training_stats enable row level security;
revoke all on public.training_stats from anon, authenticated;
grant select on public.training_stats to anon, authenticated;
drop policy if exists training_stats_read on public.training_stats;
create policy training_stats_read on public.training_stats for select to anon, authenticated using (true);

-- ── 2. 조회수 ────────────────────────────────────────────
create or replace function public.increment_training_view(p_track text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_track is null or p_track !~ '^[a-z0-9-]{1,40}/[a-z0-9-]{1,40}$' then return; end if;
  insert into public.training_stats (track, view_count) values (p_track, 1)
    on conflict (track) do update set view_count = public.training_stats.view_count + 1;
end $$;
revoke all on function public.increment_training_view(text) from public;
grant execute on function public.increment_training_view(text) to anon, authenticated;

-- ── 3. 좋아요 ────────────────────────────────────────────
create table if not exists public.training_likes (
  user_id    uuid        not null references public.profiles (id) on delete cascade,
  track      text        not null check (track ~ '^[a-z0-9-]{1,40}/[a-z0-9-]{1,40}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, track)
);
alter table public.training_likes enable row level security;
revoke all on public.training_likes from anon, authenticated;
grant select, insert, delete on public.training_likes to authenticated;

drop policy if exists training_likes_select_own on public.training_likes;
create policy training_likes_select_own on public.training_likes
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists training_likes_insert_own on public.training_likes;
create policy training_likes_insert_own on public.training_likes
  for insert to authenticated with check (auth.uid() = user_id and public.is_verified_teacher());
drop policy if exists training_likes_delete_own on public.training_likes;
create policy training_likes_delete_own on public.training_likes
  for delete to authenticated using (auth.uid() = user_id);

create or replace function public.bump_training_like_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.training_stats (track, like_count) values (new.track, 1)
      on conflict (track) do update set like_count = public.training_stats.like_count + 1;
    return new;
  else
    update public.training_stats set like_count = greatest(like_count - 1, 0) where track = old.track;
    return old;
  end if;
end $$;
revoke all on function public.bump_training_like_count() from public, anon, authenticated;

drop trigger if exists training_likes_count_ins on public.training_likes;
drop trigger if exists training_likes_count_del on public.training_likes;
create trigger training_likes_count_ins after insert on public.training_likes
  for each row execute function public.bump_training_like_count();
create trigger training_likes_count_del after delete on public.training_likes
  for each row execute function public.bump_training_like_count();

commit;

-- 확인(선택): 비로그인으로 select * from training_stats 가 되면 적용된 것
