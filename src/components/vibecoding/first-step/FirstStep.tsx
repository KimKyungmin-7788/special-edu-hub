import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeft, ArrowRight, MessageCircleQuestion } from "lucide-react"
import { Sidebar } from "../setup/components/Sidebar"
import { SlideFrame } from "../setup/components/SlideFrame"
import { StepView } from "../setup/components/StepView"
import { COURSES, TRACKS, bodyFor, isStepDone, trackSteps } from "./steps"
import { useFirstStepProgress } from "./useFirstStepProgress"
import { TOOL_NAME } from "../setup/steps"
import { ReviewBox, TalkButton, TalkDrawer } from "@/components/training/TalkDrawer"
import { useTrainingTalks } from "@/lib/trainingTalks"
import { incrementTrainingView } from "@/lib/trainingStats"
import { CompareSlide, CourseSlide, Cover, FinishSlide, WhyLocalSlide, EnvsSlide, GoalSlide, GrowSlide, ImageExamples, NextSlide, PolishNote, PromptBox, ResultShot, StartSlide } from "./Slides"

/** 화면 순서: 표지 → 시작(쓰는 AI 고르기) → 들어가며(네 가지 환경·왜 로컬 개발·목표) → 1~3부 단계 */
type Page =
  | { kind: "cover"; id: null; label: string }
  | { kind: "why"; id: string; label: string }
  | { kind: "envs"; id: string; label: string }
  | { kind: "goal"; id: string; label: string }
  | { kind: "start"; id: string; label: string }
  | { kind: "step"; id: string; label: string; step: number }


/** 노트북 이상 크기에서만 슬라이드·목차로 보여요. 좁은 화면은 위아래로 읽어요. */
function useWide() {
  const query = "(min-width: 1024px)"
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setWide(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return wide
}

/**
 * 01 단계 연수 1번째(/training/vibecoding/first-step)·2번째(/training/vibecoding/handoff). track 이 내용을 정한다.
 * '바이브코딩 최소한의 환경구축'(VibeSetup)과 같은 짜임: 왼쪽 목차 + 16:9 한 장. 스크롤 없이 한 화면에 보인다.
 * 지금 화면은 ?step= 으로, 체크·코스·요금제 답·다음에 만들 것은 이 브라우저(localStorage)에 저장한다.
 */
export function FirstStep({ trackId }: { trackId: keyof typeof TRACKS }) {
  const track = TRACKS[trackId]
  const p = useFirstStepProgress(track.storageKey)
  const tool = track.askTool ? p.tool : null
  const STEPS = trackSteps(track, tool)
  const goal = tool === "codex" && track.goalCodex ? track.goalCodex : track.goal
  const PAGES: Page[] = [
    { kind: "cover", id: null, label: "표지" },
    ...(track.askTool ? [{ kind: "start", id: "start", label: "AI 고르기" } as Page] : []),
    ...(track.envs ? [{ kind: "envs", id: "envs", label: "네 가지 환경" } as Page] : []),
    ...(track.why ? [{ kind: "why", id: "why", label: "왜 로컬 개발" } as Page] : []),
    ...(track.goal ? [{ kind: "goal", id: "goal", label: "학습 목표" } as Page] : []),
    ...STEPS.map((s, step): Page => ({ kind: "step", id: s.id, label: s.short, step })),
  ]
  // 표지 다음 첫 화면(AI 고르기, 없으면 들어가며)
  const START = 1
  const firstStep = PAGES.findIndex((x) => x.kind === "step")
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const wide = useWide()
  const [tocOpen, setTocOpen] = useState(() => window.innerWidth >= 1920)

  const stepParam = params.get("step")
  const fromUrl = PAGES.findIndex((x) => x.id === stepParam)
  const fromSaved = PAGES.findIndex((x) => x.id === p.last)
  // 주소에 단계가 없으면 표지부터. 표지의 [시작하기]는 마지막으로 보던 곳으로 이어 줘요.
  // AI를 고르기 전에는 목표·단계 대신 고르기 화면을 보여 줘요(고른 AI에 따라 내용이 달라서).
  const needTool = (i: number) => track.askTool && !tool && (PAGES[i].kind === "goal" || PAGES[i].kind === "step")
  const page = fromUrl < 0 ? 0 : needTool(fromUrl) ? START : fromUrl
  const current = PAGES[page]

  // 질문·후기 창(91). 알림으로 오면 ?talk=<글 id> 로 바로 열어요
  const talkTrack = `vibecoding/${track.slug}`
  // 연수를 열면 조회수 +1(같은 브라우저 하루 1회, 95)
  useEffect(() => {
    void incrementTrainingView(talkTrack)
  }, [talkTrack])
  const { talks, reload: reloadTalks } = useTrainingTalks(talkTrack)
  const talkParam = params.get("talk")
  // ?talk=all 은 창만 열고, 글 id 면 그 글을 펼쳐요
  const talkFocus = talkParam && talkParam !== "all" ? talkParam : null
  const [talkOpen, setTalkOpen] = useState(!!talkParam)
  const [talkKind, setTalkKind] = useState<"review" | null>(null)
  const openTalk = (k: "review" | null = null) => { setTalkKind(k); setTalkOpen(true) }
  const talkStep = current.kind === "step" ? { id: current.id, label: `${current.step + 1}단계` } : null
  const topCount = talks.filter((t) => !t.parentId).length
  const stepAsk = talkStep
    ? { count: talks.filter((t) => !t.parentId && t.step === talkStep.id && t.kind !== "review").length, onClick: () => openTalk() }
    : undefined
  const talkUi = (
    <TalkDrawer
      open={talkOpen}
      onClose={() => setTalkOpen(false)}
      track={talkTrack}
      trackTitle={track.short}
      step={talkStep}
      talks={talks}
      onChanged={reloadTalks}
      focusId={talkFocus}
      openKind={talkKind}
    />
  )

  const { setLast } = p
  useEffect(() => {
    if (current.id) setLast(current.id)
  }, [current.id, setLast])

  const go = (i: number) => {
    const at = Math.max(0, Math.min(i, PAGES.length - 1))
    const target = PAGES[needTool(at) ? START : at]
    setParams(target.id ? { step: target.id } : {})
    if (!wide) window.scrollTo({ top: 0 })
  }

  const done = (i: number) => isStepDone(STEPS[i], p.course, p.checks)
  const doneCount = STEPS.filter((_, i) => done(i)).length

  // 키보드 ← → 로 넘겨요. 글을 쓰는 중이면 넘기지 않아요.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable], dialog[open]")) return
      if (e.key === "ArrowRight") go(page + 1)
      if (e.key === "ArrowLeft") go(page - 1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const prevLabel = page > 0 ? PAGES[page - 1].label : ""
  const isLast = page === PAGES.length - 1
  const nextLabel = isLast ? (track.next?.label ?? "연수 목록") : PAGES[page + 1].label

  // 들어가며 쪽 수(네 가지 환경 · 왜 로컬 개발 · 목표)
  const introTotal = (track.why ? 1 : 0) + (track.envs ? 1 : 0) + (track.goal ? 1 : 0)
  const introBefore = (track.why ? 1 : 0) + (track.envs ? 1 : 0)
  let content
  if (current.kind === "cover") {
    content = (
      <Cover
        track={track}
        tool={tool}
        total={STEPS.length}
        resume={fromSaved > START}
        onReset={() => {
          if (window.confirm("체크한 단계와 고른 코스, 적은 내용을 모두 지우고 처음부터 다시 할까요?")) p.reset()
        }}
        onStart={() => {
          setTocOpen(false)
          go(fromSaved > START ? fromSaved : START)
        }}
      />
    )
  } else if (current.kind === "goal") {
    content = <GoalSlide goal={goal!} onNext={() => go(page + 1)} onPrev={introBefore ? () => go(page - 1) : undefined} no={introBefore + 1} total={introTotal} />
  } else if (current.kind === "envs") {
    content = <EnvsSlide envs={track.envs!} no={1} total={introTotal} onPrev={track.askTool ? () => go(page - 1) : undefined} onNext={() => go(page + 1)} />
  } else if (current.kind === "why") {
    content = <WhyLocalSlide why={track.why!} no={track.envs ? 2 : 1} total={introTotal} onPrev={track.envs ? () => go(page - 1) : undefined} onNext={() => go(page + 1)} />
  } else if (current.kind === "start") {
    content = (
      <StartSlide
        tool={tool}
        onPick={(t) => {
          p.setTool(t)
          setParams({ step: PAGES[page + 1].id! })
        }}
      />
    )
  } else {
    const step = STEPS[current.step]
    const kind = step.kind ?? "step"
    const nav = {
      no: current.step + 1,
      prevLabel,
      nextLabel,
      onPrev: () => go(page - 1),
      onNext: () => {
        p.mark(step.id)
        if (isLast) navigate(track.next?.path ?? "/training")
        else go(page + 1)
      },
    }
    // 마지막 단계 화면에는 바로 쓰는 후기 칸
    const review = isLast && talkStep ? (
      <ReviewBox
        track={talkTrack}
        step={talkStep}
        count={talks.filter((t) => !t.parentId && t.kind === "review").length}
        onPosted={reloadTalks}
        onOpen={() => openTalk("review")}
      />
    ) : undefined
    if (kind === "step") {
      content = (
        <StepView
          key={step.id}
          step={{ id: step.id, short: step.short, title: step.title }}
          title={step.title}
          logo={step.logo}
          helpWhere={step.helpWhere ?? (tool === "codex" ? "ChatGPT 앱 채팅" : "Claude 앱 채팅")}
          index={current.step}
          body={bodyFor(step, p.course)}
          checks={p.checks}
          onToggle={p.toggle}
          prevLabel={prevLabel}
          nextLabel={nextLabel}
          onPrev={nav.onPrev}
          onNext={nav.onNext}
          ask={stepAsk}
          extra={
            step.imageExamples ? <ImageExamples />
            : step.prompt ? <PromptBox text={step.prompt} image={step.promptImage} />
            : step.result ? <>
                <ResultShot {...step.result} />
                {step.polish && <PolishNote onTalk={() => openTalk()} />}
              </>
            : undefined
          }
        />
      )
    } else if (kind === "compare") {
      content = <CompareSlide step={step} {...nav} />
    } else if (kind === "course") {
      content = <CourseSlide step={step} course={p.course} onPick={p.pickCourse} {...nav} />
    } else if (kind === "grow") {
      content = <GrowSlide step={step} {...nav} />
    } else if (kind === "next") {
      content = <NextSlide step={step} review={review} {...nav} />
    } else {
      content = <FinishSlide step={step} value={p.next} onChange={p.setNext} review={review} {...nav} />
    }
  }

  if (!wide) {
    return (
      <div className="flex flex-col overflow-hidden rounded-xl border bg-surface shadow-sm">
        <header className="flex h-12 items-center gap-2.5 border-b bg-background px-4">
          <span className="min-w-0 flex-1 truncate text-sm font-bold">{current.label}</span>
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {page + 1} / {PAGES.length}
          </span>
        </header>
        <main className="flex-1">{content}</main>
        <TalkButton count={topCount} onClick={() => openTalk()} />
        {talkUi}
      </div>
    )
  }

  const courseTag = COURSES.find((c) => c.id === p.course)?.tag ?? null

  return (
    <div className="flex h-[calc(100svh-5.5rem)] min-h-[36rem] overflow-hidden rounded-xl border bg-surface shadow-sm">
      <Sidebar
        unit="부"
        chapters={track.parts.map((c, ci) => ({
          chapter: c,
          number: ci + 1,
          // 부 제목을 누르면 그 부의 첫 단계로 가요.
          pageIndex: PAGES.findIndex((x) => x.id === c.steps[0]),
          steps: c.steps.map((sid) => {
            const i = STEPS.findIndex((s) => s.id === sid)
            return { no: i + 1, short: STEPS[i].short, pageIndex: i + firstStep, done: done(i) }
          }),
        }))}
        landingIndex={START}
        current={page}
        locked={false}
        toolName={courseTag ?? (tool ? TOOL_NAME[tool] : null)}
        doneCount={doneCount}
        total={STEPS.length}
        onGo={go}
        collapsed={!tocOpen}
        onToggle={() => setTocOpen((o) => !o)}
      />

      <div className="flex min-w-0 flex-1 p-3" onPointerDown={() => tocOpen && setTocOpen(false)}>
        <SlideFrame
          footer={
            <footer className="flex h-10 shrink-0 items-center gap-4 border-t bg-background px-5 text-sm text-muted-foreground">
              <span className="min-w-0 flex-1 truncate">{track.short} · {current.label}</span>
              <div className="flex items-center gap-1.5" aria-hidden>
                {PAGES.map((x, i) => (
                  <span key={x.label + i} className={"h-1.5 rounded-full transition-all " + (i === page ? "w-5 bg-primary" : "w-1.5 bg-border")} />
                ))}
              </div>
              <div className="flex flex-1 items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => openTalk()}
                  className="mr-3 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-4 py-1.5 text-[15px] font-bold text-primary-foreground hover:opacity-90"
                >
                  <MessageCircleQuestion aria-hidden className="size-[18px]" />
                  질문·후기
                  {topCount > 0 && <span className="rounded-full bg-primary-foreground px-1.5 text-xs text-primary tabular-nums">{topCount}</span>}
                </button>
                <button
                  type="button"
                  onClick={() => go(page - 1)}
                  disabled={page === 0}
                  aria-label="이전 화면"
                  className="rounded-md p-1 hover:bg-accent disabled:opacity-40"
                >
                  <ArrowLeft aria-hidden className="size-4" />
                </button>
                <span className="whitespace-nowrap tabular-nums">
                  {page + 1} / {PAGES.length}
                </span>
                <button
                  type="button"
                  onClick={() => go(page + 1)}
                  disabled={isLast}
                  aria-label="다음 화면"
                  className="rounded-md p-1 hover:bg-accent disabled:opacity-40"
                >
                  <ArrowRight aria-hidden className="size-4" />
                </button>
              </div>
            </footer>
          }
        >
          {content}
        </SlideFrame>
      </div>
      {talkUi}
    </div>
  )
}
