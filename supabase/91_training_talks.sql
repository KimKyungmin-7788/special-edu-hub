-- ============================================================
-- 91_training_talks.sql — 연수마다 질문·후기 창(2026-12-15 시안)
--
-- 설계 요약
--  - training_talks: 연수(track = '<영역>/<세부 연수>', 예 'vibecoding/first-step')와 단계(step)에 붙는 글.
--    최상위 글 = 꼬리표(question 궁금해요 / hard 어려웠어요 / review 후기) + 단계. 답글 = 1단계(parent_id).
--  - 읽기: 누구나(비로그인 포함), 지운 글은 안 보인다.
--  - 쓰기: 교사인증 회원만(is_verified_teacher). 작성자는 RLS 가 강제(위조 불가).
--  - 고치기·지우기·해결됨·고정은 RPC 로만(직접 UPDATE/DELETE 막음).
--      지우기 = 본인 또는 운영진(소프트삭제). 해결됨 = 질문 쓴 사람 또는 운영진. 고정 = 운영진.
--  - 답글이 달리면 질문 쓴 사람에게 'reply' 알림(41 notify 와 같은 차단 규칙), 누르면 그 연수로 간다.
--  - 신고: 기존 신고 큐 재사용(target_type 'talk'), 스냅샷은 DB 에서 만든다.
--
-- 선행: 12(is_verified_teacher), 15(is_staff), 16(blocks), 17·42(reports), 41·80(notifications).
-- 적용: SQL Editor 에 전체 붙여넣고 실행. 재실행 안전.
-- ============================================================
begin;

-- ── 1. 테이블 ────────────────────────────────────────────
create table if not exists public.training_talks (
  id         uuid        primary key default gen_random_uuid(),
  track      text        not null check (track ~ '^[a-z0-9-]{1,40}/[a-z0-9-]{1,40}$'),
  step       text        not null default '' check (char_length(step) <= 40),
  step_label text        not null default '' check (char_length(step_label) <= 60),
  kind       text        not null default 'question' check (kind in ('question', 'hard', 'review')),
  parent_id  uuid        references public.training_talks (id) on delete cascade,
  author_id  uuid        not null references public.profiles (id) on delete cascade,
  body       text        not null check (char_length(btrim(body)) between 1 and 1000),
  solved     boolean     not null default false,
  pinned     boolean     not null default false,
  created_at timestamptz not null default now(),
  edited_at  timestamptz,
  deleted_at timestamptz
);
create index if not exists training_talks_track_idx on public.training_talks (track, created_at desc) where deleted_at is null;
create index if not exists training_talks_parent_idx on public.training_talks (parent_id) where parent_id is not null;

alter table public.training_talks enable row level security;
revoke all on public.training_talks from anon, authenticated;
grant select on public.training_talks to anon, authenticated;
grant insert on public.training_talks to authenticated;

drop policy if exists training_talks_read on public.training_talks;
create policy training_talks_read on public.training_talks
  for select to anon, authenticated using (deleted_at is null);

-- 답글은 같은 연수의 지우지 않은 최상위 글에만
create or replace function public.can_reply_training_talk(p_parent uuid, p_track text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.training_talks t
    where t.id = p_parent and t.parent_id is null and t.deleted_at is null and t.track = p_track);
$$;
revoke all on function public.can_reply_training_talk(uuid, text) from public, anon;
grant execute on function public.can_reply_training_talk(uuid, text) to authenticated;

drop policy if exists training_talks_insert on public.training_talks;
create policy training_talks_insert on public.training_talks
  for insert to authenticated with check (
    auth.uid() = author_id
    and public.is_verified_teacher()
    and solved = false and pinned = false and deleted_at is null and edited_at is null
    and (parent_id is null or public.can_reply_training_talk(parent_id, track))
  );

-- ── 2. 고치기·지우기·해결됨·고정 ─────────────────────────
create or replace function public.edit_training_talk(p_id uuid, p_body text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_verified_teacher() then raise exception '교사인증 회원만 고칠 수 있습니다.'; end if;
  if char_length(btrim(coalesce(p_body, ''))) not between 1 and 1000 then raise exception '내용은 1~1000자로 입력하세요.'; end if;
  update public.training_talks set body = btrim(p_body), edited_at = now()
    where id = p_id and author_id = auth.uid() and deleted_at is null;
  if not found then raise exception '고칠 수 없는 글입니다.'; end if;
end $$;

create or replace function public.delete_training_talk(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception '로그인이 필요합니다.'; end if;
  update public.training_talks set deleted_at = now()
    where id = p_id and deleted_at is null and (author_id = auth.uid() or public.is_staff());
  if not found then raise exception '지울 수 없는 글입니다.'; end if;
end $$;

create or replace function public.set_training_talk_solved(p_id uuid, p_solved boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception '로그인이 필요합니다.'; end if;
  update public.training_talks set solved = coalesce(p_solved, false)
    where id = p_id and parent_id is null and deleted_at is null and (author_id = auth.uid() or public.is_staff());
  if not found then raise exception '해결됨을 바꿀 수 없는 글입니다.'; end if;
end $$;

create or replace function public.pin_training_talk(p_id uuid, p_pinned boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception '운영진만 고정할 수 있습니다.'; end if;
  update public.training_talks set pinned = coalesce(p_pinned, false)
    where id = p_id and parent_id is null and deleted_at is null;
  if not found then raise exception '고정할 수 없는 글입니다.'; end if;
end $$;

revoke all on function public.edit_training_talk(uuid, text), public.delete_training_talk(uuid),
  public.set_training_talk_solved(uuid, boolean), public.pin_training_talk(uuid, boolean) from public, anon;
grant execute on function public.edit_training_talk(uuid, text), public.delete_training_talk(uuid),
  public.set_training_talk_solved(uuid, boolean), public.pin_training_talk(uuid, boolean) to authenticated;

-- ── 3. 답글 알림 ─────────────────────────────────────────
create or replace function public.notify_on_training_talk()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_body text;
begin
  if new.parent_id is null then return new; end if;
  select author_id, body into v_owner, v_body from public.training_talks where id = new.parent_id;
  if v_owner is null or v_owner = new.author_id then return new; end if;
  if exists (select 1 from public.blocks b where b.blocker_id = v_owner and b.blocked_id = new.author_id) then return new; end if;
  insert into public.notifications (user_id, actor_id, type, title, snippet, link)
  values (v_owner, new.author_id, 'reply', left(v_body, 60), left(new.body, 120),
          '/training/' || new.track || '?talk=' || new.parent_id::text);
  return new;
end $$;
revoke all on function public.notify_on_training_talk() from public, anon, authenticated;
drop trigger if exists training_talk_notify on public.training_talks;
create trigger training_talk_notify after insert on public.training_talks
  for each row execute function public.notify_on_training_talk();

-- ── 4. 신고(기존 신고 큐) ─────────────────────────────────
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('user', 'app', 'message', 'comment', 'post', 'talk'));

create or replace function public.report_training_talk(p_id uuid, p_reason text, p_detail text)
returns void language plpgsql security definer set search_path = public as $$
declare t record;
begin
  if auth.uid() is null then raise exception '로그인이 필요합니다.'; end if;
  select * into t from public.training_talks where id = p_id and deleted_at is null;
  if not found then raise exception '글을 찾을 수 없습니다.'; end if;
  if char_length(coalesce(p_detail, '')) > 1000 then raise exception '상세 내용은 1000자 이하로 입력하세요.'; end if;
  insert into public.reports (reporter_id, target_type, target_id, reported_user_id, target_snapshot, reason, detail)
    values (auth.uid(), 'talk', t.id::text, t.author_id, t.track || ' ' || t.step_label || E'\n' || t.body, p_reason, p_detail)
    on conflict (reporter_id, target_type, target_id) where status = 'pending' do nothing;
end $$;
revoke all on function public.report_training_talk(uuid, text, text) from public, anon;
grant execute on function public.report_training_talk(uuid, text, text) to authenticated;

commit;
