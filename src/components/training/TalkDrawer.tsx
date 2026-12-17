import { useEffect, useMemo, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { ChevronRight, MessageCircleQuestion, X } from "lucide-react"
import { useAuth } from "@/lib/auth"
import { relativeTime } from "@/lib/time"
import { ProfileTrigger } from "@/components/profile/ProfileTrigger"
import { ReportDialog } from "@/components/report/ReportDialog"
import { PenCheck } from "@/components/ui/PenCheck"
import {
  TALK_BODY_MAX, TALK_KINDS, addTalk, deleteTalk, pinTalk, reportTalk, setTalkSolved,
  type Talk, type TalkKind,
} from "@/lib/trainingTalks"

/** 꼬리표 색: 궁금해요 초록, 어려웠어요 빨간 펜, 후기 회색 */
export const KIND_TONE: Record<TalkKind, string> = {
  question: "bg-brand-soft text-primary",
  hard: "bg-pen/10 text-pen",
  review: "bg-muted text-foreground",
}
export const kindLabel = (k: TalkKind) => TALK_KINDS.find((x) => x.kind === k)!.label

export type TalkStep = { id: string; label: string }

/**
 * 연수 화면 오른쪽 아래에 늘 떠 있는 [질문·후기] 버튼(챗봇처럼).
 * 휴대폰은 글자 있는 알약 모양, 넓은 화면은 오른쪽 모서리의 동그란 버튼(슬라이드 [다음] 버튼을 가리지 않게)
 */
export function TalkButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`질문·후기${count > 0 ? ` ${count}개` : ""}`}
      title="질문·후기"
      className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-primary px-5 py-3.5 text-[15px] font-bold text-primary-foreground shadow-lg transition-all duration-200 hover:shadow-xl active:scale-95 lg:right-2.5 lg:bottom-2.5 lg:size-14 lg:justify-center lg:p-0"
    >
      <MessageCircleQuestion aria-hidden className="size-5 lg:size-7" />
      <span className="lg:sr-only">질문·후기</span>
      {count > 0 && (
        <span className="rounded-full bg-primary-foreground px-2 py-px text-[13px] text-primary tabular-nums lg:absolute lg:-top-1 lg:-left-1 lg:px-1.5 lg:ring-2 lg:ring-primary">{count}</span>
      )}
    </button>
  )
}

/** 연수의 질문·후기 창. 넓은 화면은 오른쪽 옆 창, 휴대폰은 아래에서 올라오는 창 */
export function TalkDrawer({
  open, onClose, track, trackTitle, step, talks, onChanged, focusId, openKind,
}: {
  open: boolean
  onClose: () => void
  track: string
  trackTitle: string
  /** 지금 보고 있는 단계(없으면 표지 등) */
  step: TalkStep | null
  talks: Talk[]
  onChanged: () => void
  /** 알림으로 들어왔을 때 펼칠 글 */
  focusId?: string | null
  /** 열 때 이 종류만(전체 단계) 보여 줘요. 마지막 단계 '후기 n 보기' */
  openKind?: TalkKind | null
}) {
  const { user, profile, isStaff } = useAuth()
  const canWrite = !!profile?.isTeacherVerified
  const [kind, setKind] = useState<TalkKind | null>(null)
  const [onlyStep, setOnlyStep] = useState(true)
  const [draftKind, setDraftKind] = useState<TalkKind>("question")
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [reporting, setReporting] = useState<string | null>(null)

  useEffect(() => {
    if (focusId) { setOpenId(focusId); setOnlyStep(false) }
  }, [focusId])
  useEffect(() => {
    if (!open || focusId) return
    // 열 때마다 처음 모양으로: openKind 가 있으면 그 종류만 전체 단계에서, 없으면 이 단계 전체
    setKind(openKind ?? null)
    setDraftKind(openKind ?? "question")
    setOnlyStep(!openKind)
  }, [open, openKind, focusId])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  const tops = useMemo(() => talks.filter((t) => !t.parentId), [talks])
  const stepTops = step && onlyStep ? tops.filter((t) => t.step === step.id) : tops
  const shown = stepTops
    .filter((t) => !kind || t.kind === kind)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt))
  const count = (k: TalkKind | null) => stepTops.filter((t) => !k || t.kind === k).length
  const replies = (id: string) => talks.filter((t) => t.parentId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await fn()
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : "잠시 후 다시 해 주세요.")
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${trackTitle} 질문·후기`}>
      <button type="button" aria-label="닫기" onClick={onClose} className="absolute inset-0 bg-foreground/25" />
      <aside className="absolute inset-x-0 bottom-0 flex h-[88svh] flex-col rounded-t-2xl bg-card shadow-2xl lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-[460px] lg:rounded-none">
        <header className="border-b px-5 pt-4 pb-3 lg:px-6 lg:pt-5">
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate text-xs text-muted-foreground">{trackTitle}</span>
            <button type="button" onClick={onClose} aria-label="닫기" className="rounded-md p-1 hover:bg-accent">
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <h2 className="text-xl font-bold">질문·후기</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[null, ...TALK_KINDS.map((k) => k.kind)].map((k) => (
              <button
                key={k ?? "all"}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${kind === k ? "bg-primary font-semibold text-primary-foreground" : "border text-muted-foreground hover:bg-accent"}`}
              >
                {k ? kindLabel(k) : "전체"} <span className="tabular-nums">{count(k)}</span>
              </button>
            ))}
          </div>
          {step && (
            <button type="button" role="checkbox" aria-checked={onlyStep} onClick={() => setOnlyStep((v) => !v)} className="mt-3 flex items-center gap-2 text-sm">
              <PenCheck on={onlyStep} className="size-5" />
              지금 단계({step.label})만 보기
            </button>
          )}
        </header>

        <ol className="min-h-0 flex-1 overflow-y-auto px-5 lg:px-6">
          {shown.length === 0 && (
            <li className="py-10 text-center text-sm text-muted-foreground">
              {step && onlyStep ? "이 단계에는 아직 글이 없어요." : "아직 글이 없어요."}
            </li>
          )}
          {shown.map((t) => {
            const mine = user?.id === t.author.id
            const list = replies(t.id)
            const opened = openId === t.id
            return (
              <li key={t.id} className="border-b py-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {t.pinned && <span className="whitespace-nowrap rounded bg-cta px-2 py-0.5 text-xs font-bold text-cta-foreground">자주 묻는 질문</span>}
                  <span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs font-bold ${KIND_TONE[t.kind]}`}>{kindLabel(t.kind)}</span>
                  {t.stepLabel && <span className="text-xs text-muted-foreground">{t.stepLabel}</span>}
                  {t.solved && <span className="ml-auto whitespace-nowrap text-xs font-bold text-primary">해결됨</span>}
                </div>
                <p className="mt-2 leading-relaxed break-keep whitespace-pre-wrap">{t.body}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <ProfileTrigger userId={t.author.id}>{t.author.nickname || "선생님"}</ProfileTrigger>
                  <time dateTime={t.createdAt}>{relativeTime(t.createdAt)}</time>
                  <button type="button" onClick={() => setOpenId(opened ? null : t.id)} className="font-semibold text-primary hover:underline">
                    {opened ? "답글 접기" : list.length ? `답글 ${list.length}` : "답글 달기"}
                  </button>
                  {(mine || isStaff) && t.kind === "question" && (
                    <button type="button" disabled={busy} onClick={() => run(() => setTalkSolved(t.id, !t.solved))} className="hover:text-foreground">
                      {t.solved ? "해결됨 풀기" : "해결됨으로"}
                    </button>
                  )}
                  {isStaff && (
                    <button type="button" disabled={busy} onClick={() => run(() => pinTalk(t.id, !t.pinned))} className="hover:text-foreground">
                      {t.pinned ? "고정 풀기" : "고정"}
                    </button>
                  )}
                  {(mine || isStaff) && (
                    <button type="button" disabled={busy} onClick={() => window.confirm("이 글을 지울까요?") && run(() => deleteTalk(t.id))} className="hover:text-foreground">
                      지우기
                    </button>
                  )}
                  {user && !mine && (
                    <button type="button" onClick={() => setReporting(t.id)} className="hover:text-foreground">신고</button>
                  )}
                </div>
                {opened && (
                  <Replies
                    talk={t}
                    list={list}
                    canWrite={canWrite}
                    busy={busy}
                    meId={user?.id ?? null}
                    isStaff={isStaff}
                    onReply={(body) => run(() => addTalk({ track, step: t.step, stepLabel: t.stepLabel, kind: t.kind, body, parentId: t.id }))}
                    onDelete={(id) => window.confirm("이 답글을 지울까요?") && run(() => deleteTalk(id))}
                  />
                )}
              </li>
            )
          })}
        </ol>

        <footer className="border-t bg-muted px-5 py-4 lg:px-6">
          {canWrite ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                run(async () => {
                  await addTalk({ track, step: step?.id ?? "", stepLabel: step?.label ?? "", kind: draftKind, body: draft })
                  setDraft("")
                })
              }}
            >
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                {TALK_KINDS.map((k) => (
                  <button
                    key={k.kind}
                    type="button"
                    aria-pressed={draftKind === k.kind}
                    onClick={() => setDraftKind(k.kind)}
                    className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${draftKind === k.kind ? "bg-primary font-semibold text-primary-foreground" : "border bg-card text-muted-foreground hover:bg-accent"}`}
                  >
                    {k.label}
                  </button>
                ))}
                {step && <span className="ml-auto whitespace-nowrap text-xs text-muted-foreground">{step.label}에 남겨요</span>}
              </div>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={TALK_BODY_MAX}
                rows={3}
                placeholder={TALK_KINDS.find((k) => k.kind === draftKind)!.placeholder}
                className="w-full resize-none rounded-lg border bg-card px-3 py-2.5 text-[15px] outline-none focus-visible:border-primary"
              />
              {error && <p role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
              <div className="mt-2 flex justify-end">
                <button type="submit" disabled={busy || !draft.trim()} className="whitespace-nowrap rounded-lg bg-primary px-5 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">
                  올리기
                </button>
              </div>
            </form>
          ) : (
            <WriteGate loggedIn={!!user} />
          )}
        </footer>
      </aside>
      <ReportDialog
        open={!!reporting}
        onClose={() => setReporting(null)}
        targetLabel="질문·후기"
        onSubmit={(reason, detail) => reportTalk(reporting!, reason, detail)}
      />
    </div>
  )
}

function Replies({ talk, list, canWrite, busy, meId, isStaff, onReply, onDelete }: {
  talk: Talk; list: Talk[]; canWrite: boolean; busy: boolean; meId: string | null; isStaff: boolean
  onReply: (body: string) => Promise<void>; onDelete: (id: string) => void
}) {
  const [text, setText] = useState("")
  return (
    <div className="mt-3 space-y-3 border-l-2 border-brand-line pl-4">
      {list.map((r) => (
        <div key={r.id}>
          <p className="text-[15px] leading-relaxed break-keep whitespace-pre-wrap">{r.body}</p>
          <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
            <ProfileTrigger userId={r.author.id}>{r.author.nickname || "선생님"}</ProfileTrigger>
            <time dateTime={r.createdAt}>{relativeTime(r.createdAt)}</time>
            {(meId === r.author.id || isStaff) && <button type="button" onClick={() => onDelete(r.id)} className="hover:text-foreground">지우기</button>}
          </div>
        </div>
      ))}
      {canWrite && (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            await onReply(text)
            setText("")
          }}
          className="flex gap-2"
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={TALK_BODY_MAX}
            placeholder={talk.kind === "question" ? "아는 만큼 알려 주세요" : "답글을 남겨요"}
            className="min-w-0 flex-1 rounded-lg border bg-card px-3 py-2 text-sm outline-none focus-visible:border-primary"
          />
          <button type="submit" disabled={busy || !text.trim()} className="whitespace-nowrap rounded-lg border bg-card px-3 py-2 text-sm font-semibold text-primary disabled:opacity-50">
            답글
          </button>
        </form>
      )}
    </div>
  )
}

/** 연수 마지막 단계 화면에 바로 쓰는 후기 칸. 올린 글은 질문·후기 창의 '후기'에 모여요 */
export function ReviewBox({ track, step, count, onPosted, onOpen }: {
  track: string
  step: TalkStep
  /** 이 연수에 올라온 후기 수 */
  count: number
  onPosted: () => void
  onOpen: () => void
}) {
  const { user, profile } = useAuth()
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [posted, setPosted] = useState(false)

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await addTalk({ track, step: step.id, stepLabel: step.label, kind: "review", body: draft })
      setDraft("")
      setPosted(true)
      onPosted()
    } catch (e) {
      setError(e instanceof Error ? e.message : "잠시 후 다시 해 주세요.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="review-box-title" className="shrink-0 rounded-2xl bg-brand-soft p-4 ring-1 ring-brand-line lg:px-5">
      <div className="flex items-center gap-3">
        <MessageCircleQuestion aria-hidden className="size-5 shrink-0 text-primary" />
        <h2 id="review-box-title" className="whitespace-nowrap text-lg font-bold">연수 후기</h2>
        <button type="button" onClick={onOpen} className="ml-auto inline-flex items-center gap-1 whitespace-nowrap text-sm text-muted-foreground hover:text-primary">
          후기 {count} 보기
          <ChevronRight aria-hidden className="size-4 shrink-0" />
        </button>
      </div>
      {posted ? (
        <p className="mt-2 font-semibold text-primary">후기를 올렸어요.</p>
      ) : profile?.isTeacherVerified ? (
        <form
          className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={TALK_BODY_MAX}
            rows={2}
            aria-label="연수 후기"
            placeholder={TALK_KINDS.find((k) => k.kind === "review")!.placeholder}
            className="min-w-0 flex-1 resize-none rounded-lg border bg-card px-3 py-2.5 text-[15px] outline-none focus-visible:border-primary"
          />
          <button type="submit" disabled={busy || !draft.trim()} className="shrink-0 whitespace-nowrap rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50">
            후기 올리기
          </button>
        </form>
      ) : (
        <div className="mt-2"><WriteGate loggedIn={!!user} /></div>
      )}
      {error && <p role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
    </section>
  )
}

function WriteGate({ loggedIn }: { loggedIn: boolean }) {
  const location = useLocation()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">교사인증 회원만 쓸 수 있어요</p>
      {loggedIn ? (
        <Link to="/verify" className="whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">교사인증하기</Link>
      ) : (
        <Link to="/login" state={{ from: location.pathname + location.search }} className="whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">로그인하기</Link>
      )}
    </div>
  )
}
