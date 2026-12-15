import { useEffect } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, X } from "lucide-react"
import { soonLabel, trainingPath, type TrainingCourse, type TrainingPage } from "@/config/training"
import { TRACKS, type Track } from "@/components/vibecoding/first-step/steps"
import { useTrainingTalks, type Talk } from "@/lib/trainingTalks"
import { relativeTime } from "@/lib/time"
import { TrainingEngage } from "@/components/training/TrainingEngage"
import { KIND_TONE, kindLabel } from "@/components/training/TalkDrawer"

/** 연수 이 브라우저에서 마지막으로 보던 화면 id(useFirstStepProgress 와 같은 저장 이름). 없으면 null */
function savedLast(track: Track): string | null {
  try {
    return (JSON.parse(localStorage.getItem(track.storageKey) ?? "{}") as { last?: string | null }).last ?? null
  } catch {
    return null
  }
}

/**
 * 연수 목록 카드의 [자세히 보기] → 가운데 큰 창(넓은 화면 왼쪽 소개·오른쪽 후기/질문, 휴대폰 전체).
 * 그림·소개·조회수·좋아요·공유·[학습 시작하기]·목차·후기·질문. 질문·후기는 읽기만(쓰기는 연수 안 창에서).
 * [학습 시작하기]는 표지를 건너뛰고 첫 화면으로, 하던 곳이 있으면 그 화면으로 바로 들어간다.
 */
export function TrainingDetail({ course, page, step, onClose }: { course: TrainingCourse; page: TrainingPage; step?: string; onClose: () => void }) {
  const trackKey = `${course.slug}/${page.slug}`
  const track = Object.values(TRACKS).find((t) => t.slug === page.slug)
  const { talks } = useTrainingTalks(trackKey)
  const base = trainingPath(course.slug, page.slug)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const first = track ? (track.why ? "why" : track.goal ? "goal" : track.askPlan ? "start" : track.parts[0]?.steps[0]) : null
  const last = track ? savedLast(track) : null
  const startTo = `${base}?step=${last ?? first ?? ""}`
  const tops = talks.filter((t) => !t.parentId).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt))
  const reviews = tops.filter((t) => t.kind === "review")
  const asks = tops.filter((t) => t.kind !== "review")
  const replies = (id: string) => talks.filter((t) => t.parentId === id).length
  const shot = page.cover?.shots[0] ?? track?.showcase[0]?.image

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center lg:p-8" role="dialog" aria-modal="true" aria-label={`${page.label} 자세히 보기`}>
      <button type="button" aria-label="닫기" onClick={onClose} className="absolute inset-0 bg-foreground/40" />
      <div className="relative flex h-full w-full flex-col bg-card shadow-2xl lg:h-auto lg:max-h-[88svh] lg:max-w-5xl lg:rounded-2xl">
        <header className="flex items-center justify-between border-b px-5 py-3 lg:px-8">
          <span className="text-sm text-muted-foreground">{step ? `${course.title} · ${step}` : course.title}</span>
          <button type="button" onClick={onClose} aria-label="닫기" className="rounded-md p-1 hover:bg-accent">
            <X aria-hidden className="size-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[1.1fr_1fr] lg:overflow-hidden">
          {/* 왼쪽: 그림·소개·버튼·목차 */}
          <div className="lg:overflow-y-auto lg:border-r">
            {shot && (
              <div className="border-b bg-brand-soft px-10 py-6">
                <img src={shot} alt="" className="mx-auto w-full max-w-sm rounded-lg border bg-card shadow-sm" />
              </div>
            )}
            <div className="p-5 lg:px-8 lg:py-6">
              <div className="flex flex-wrap gap-1.5">
                {page.fresh && <span className="whitespace-nowrap rounded bg-cta px-2 py-1 text-xs font-bold text-cta-foreground">새 연수</span>}
                <span className="whitespace-nowrap rounded bg-brand-soft px-2 py-1 text-xs text-primary">기본 연수</span>
                <span className="whitespace-nowrap rounded bg-muted px-2 py-1 text-xs text-muted-foreground">HTML 슬라이드</span>
              </div>
              <h2 className="mt-3 text-2xl font-bold leading-snug break-keep lg:text-3xl">{page.label}</h2>
              {track && <p className="mt-2 text-base text-muted-foreground break-keep lg:text-lg">{track.subtitle}</p>}

              <div className="mt-5">
                <TrainingEngage track={trackKey} title={page.label} compact />
              </div>

              {page.status === "active" ? (
                <Link
                  to={startTo}
                  className="mt-4 flex h-14 items-center justify-center gap-2 rounded-2xl bg-cta text-lg font-bold text-cta-foreground shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.98]"
                >
                  {last ? "이어서 학습하기" : "학습 시작하기"}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              ) : (
                <p className="mt-4 rounded-md bg-muted px-3 py-3 text-center text-sm text-muted-foreground">{soonLabel(page.release)}</p>
              )}

              {track && (
                <section className="mt-7">
                  <h3 className="text-lg font-bold">이런 걸 배워요</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Windows 기준 · Claude 유료 요금제 · {track.parts.length}부 {track.parts.reduce((n, x) => n + x.steps.length, 0)}단계
                  </p>
                  <ol className="mt-3 space-y-2 text-base">
                    {track.parts.map((x, i) => (
                      <li key={x.id} className="flex items-baseline gap-2">
                        <b className="whitespace-nowrap text-primary">{i + 1}부</b>
                        <span>{x.title}</span>
                        <span className="whitespace-nowrap text-sm text-muted-foreground">{x.steps.length}단계</span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          </div>

          {/* 오른쪽: 후기·질문 */}
          <div className="border-t p-5 lg:overflow-y-auto lg:border-t-0 lg:px-8 lg:py-6">
            <TalkList title="후기" items={reviews} replies={replies} empty="아직 후기가 없어요." first />
            <TalkList title="질문" note="어려웠어요 포함" items={asks} replies={replies} empty="아직 질문이 없어요." />
            {tops.length > 0 && (
              <Link to={`${base}?talk=all`} className="mt-1 flex items-center gap-1 border-t py-3 text-sm font-bold text-primary hover:underline">
                질문·후기 모두 보기 ({tops.length})
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function TalkList({ title, note, items, replies, empty, first = false }: { title: string; note?: string; items: Talk[]; replies: (id: string) => number; empty: string; first?: boolean }) {
  return (
    <section className={first ? "" : "mt-7"}>
      <h3 className="text-lg font-bold">
        {title} <span className="text-primary tabular-nums">{items.length}</span>
        {note && <span className="ml-1 text-sm font-normal text-muted-foreground">{note}</span>}
      </h3>
      {items.length === 0 ? (
        <p className="mt-2 border-t py-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-2">
          {items.slice(0, 3).map((t) => {
            const n = replies(t.id)
            return (
              <li key={t.id} className="border-t py-3">
                {(t.pinned || t.kind !== "review" || t.solved) && (
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    {t.pinned && <span className="whitespace-nowrap rounded bg-cta px-2 py-0.5 text-xs font-bold text-cta-foreground">자주 묻는 질문</span>}
                    {t.kind !== "review" && <span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs font-bold ${KIND_TONE[t.kind]}`}>{kindLabel(t.kind)}</span>}
                    {t.solved && <span className="whitespace-nowrap text-xs font-bold text-primary">해결됨</span>}
                  </div>
                )}
                <p className="line-clamp-3 text-[15px] leading-relaxed break-keep">{t.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t.author.nickname ?? "회원"}
                  {t.stepLabel && ` · ${t.stepLabel}`} · {relativeTime(t.createdAt)}
                  {n > 0 && ` · 답글 ${n}`}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
