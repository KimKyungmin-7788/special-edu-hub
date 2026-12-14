import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { ArrowLeft, ArrowRight, Check, List, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { PARTS, STEPS, contentFor, type Part } from "./steps"
import { useFirstStepProgress } from "./useFirstStepProgress"
import { StepCard } from "./StepCard"

const TITLE = "AI를 나의 수업과 나의 업무로 연결하는 첫걸음"

/**
 * 연수 「AI를 나의 수업과 나의 업무로 연결하는 첫걸음」(/training/vibecoding/first-step).
 * 위: 연수 전체 지도(고정) / 왼쪽: 부·단계 목차(좁은 화면은 서랍) / 가운데: 지금 할 단계 카드.
 * 지금 단계는 ?step= 으로, 체크·코스·마지막 단계는 이 브라우저(localStorage)에 저장한다.
 */
export function FirstStep() {
  const [params, setParams] = useSearchParams()
  const p = useFirstStepProgress()
  const [drawer, setDrawer] = useState(false)

  const fromUrl = STEPS.findIndex((s) => s.id === params.get("step"))
  const fromSaved = STEPS.findIndex((s) => s.id === p.last)
  const index = fromUrl >= 0 ? fromUrl : Math.max(0, fromSaved)
  const step = STEPS[index]
  const part = PARTS.find((x) => x.id === step.part)!
  const done = (id: string) => !!p.checks[id]
  const doneCount = STEPS.filter((s) => done(s.id)).length
  const allDone = doneCount === STEPS.length

  const { setLast } = p
  useEffect(() => setLast(step.id), [step.id, setLast])

  const go = (i: number) => {
    const target = STEPS[Math.max(0, Math.min(i, STEPS.length - 1))]
    setParams({ step: target.id })
    setDrawer(false)
    window.scrollTo({ top: 0 })
  }

  const partSteps = STEPS.filter((s) => s.part === step.part)
  const isPartEnd = partSteps[partSteps.length - 1].id === step.id
  const partDone = isPartEnd && part.doneMessage && partSteps.every((s) => done(s.id)) ? part.doneMessage : null

  const reset = () => {
    if (!window.confirm("체크한 단계와 고른 코스, 적은 내용을 모두 지우고 처음부터 다시 할까요?")) return
    p.reset()
    go(0)
  }

  const toc = <Toc current={index} done={done} onGo={go} onReset={reset} />

  return (
    <div className="flex flex-col gap-5">
      <RoadMap current={index} done={done} doneCount={doneCount} onGo={go} />

      <div className="flex items-start gap-6">
        <aside className="sticky top-48 hidden max-h-[calc(100svh-13rem)] w-64 shrink-0 overflow-y-auto rounded-xl border bg-surface p-3 lg:block">
          {toc}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <button
            type="button"
            onClick={() => setDrawer(true)}
            className="inline-flex items-center gap-1.5 self-start whitespace-nowrap rounded-md border px-3 py-1.5 text-sm font-semibold lg:hidden"
          >
            <List aria-hidden className="size-4" />
            목차
          </button>

          <StepCard
            key={step.id}
            step={step}
            content={contentFor(step, p.course)}
            part={part}
            checked={done(step.id)}
            onToggle={() => p.toggle(step.id)}
            course={p.course}
            onPickCourse={p.pickCourse}
            partDone={partDone}
            next={p.next}
            onNext={p.setNext}
            allDone={allDone}
          />

          <nav className="flex items-center justify-between gap-3 text-sm" aria-label="단계 넘기기">
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              className="inline-flex min-w-0 items-center gap-1.5 rounded-md border px-3 py-2 font-semibold hover:bg-accent disabled:invisible"
            >
              <ArrowLeft aria-hidden className="size-4 shrink-0" />
              <span className="truncate">이전{index > 0 && ` · ${STEPS[index - 1].short}`}</span>
            </button>
            {index < STEPS.length - 1 && (
              <div className="flex min-w-0 items-center gap-3">
                {!done(step.id) && (
                  <span className="hidden text-muted-foreground md:inline">
                    {step.kind === "course" ? "코스를 고르면" : `'${step.doneLabel ?? "했어요"}'를 체크하면`} 다음 단계가 열려요
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => go(index + 1)}
                  disabled={!done(step.id)}
                  className="inline-flex min-w-0 items-center gap-1.5 rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground hover:bg-primary/90 disabled:bg-accent disabled:text-muted-foreground"
                >
                  <span className="truncate">다음 · {STEPS[index + 1].short}</span>
                  <ArrowRight aria-hidden className="size-4 shrink-0" />
                </button>
              </div>
            )}
          </nav>
        </div>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal aria-label="목차">
          <button type="button" aria-label="목차 닫기" className="absolute inset-0 bg-foreground/40" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto bg-surface p-3 shadow-xl">
            <button
              type="button"
              onClick={() => setDrawer(false)}
              className="mb-1 inline-flex items-center gap-1 self-end rounded-md p-1.5 text-sm hover:bg-accent"
            >
              <X aria-hidden className="size-4" />
              닫기
            </button>
            {toc}
          </div>
        </div>
      )}
    </div>
  )
}

/** 위쪽 연수 전체 지도 — 부마다 길이 이어지고 단계마다 점. 넓은 화면만 점, 좁은 화면은 막대 */
function RoadMap({
  current,
  done,
  doneCount,
  onGo,
}: {
  current: number
  done: (id: string) => boolean
  doneCount: number
  onGo: (i: number) => void
}) {
  return (
    <div className="sticky top-16 z-30 rounded-xl border border-brand-line bg-brand-soft px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="font-heading text-base font-bold sm:text-lg">{TITLE}</h1>
        <p className="whitespace-nowrap text-sm">
          전체 {STEPS.length}단계 중 <b className="text-primary">{current + 1}단계째</b> · {STEPS.length - doneCount}단계 남음
        </p>
      </div>

      <div className="mt-2 h-2 overflow-hidden rounded-full bg-background md:hidden" aria-hidden>
        <div className="h-full rounded-full bg-primary" style={{ width: `${(doneCount / STEPS.length) * 100}%` }} />
      </div>

      <ol className="mt-3 hidden items-start gap-3 md:flex">
        {PARTS.map((part) => {
          const steps = STEPS.map((s, i) => ({ s, i })).filter(({ s }) => s.part === part.id)
          const here = steps.some(({ i }) => i === current)
          return (
            <li key={part.id} className="flex min-w-0 flex-col gap-1.5" style={{ flex: `${steps.length} 1 0%` }}>
              <span
                className={cn(
                  "truncate text-xs font-semibold",
                  here ? "text-brand-muted-foreground" : "text-muted-foreground",
                )}
              >
                {part.short}
              </span>
              <span className="flex h-6 items-center">
                {steps.map(({ s, i }, k) => (
                  <span key={s.id} className="flex flex-1 items-center last:flex-none">
                    <button
                      type="button"
                      onClick={() => onGo(i)}
                      title={s.short}
                      aria-label={`${s.no ?? ""} ${s.short}`.trim()}
                      aria-current={i === current ? "step" : undefined}
                      className={cn(
                        "shrink-0 border-2",
                        k === steps.length - 1 && part.doneMessage ? "rounded-[3px]" : "rounded-full",
                        i === current
                          ? "size-5 border-4 border-primary bg-background ring-4 ring-brand-muted"
                          : done(s.id)
                            ? "size-3 border-primary bg-primary"
                            : "size-3 border-brand-line bg-background hover:border-primary",
                      )}
                    />
                    {k < steps.length - 1 && (
                      <span className={cn("h-[3px] min-w-1 flex-1", done(s.id) ? "bg-primary" : "bg-brand-line")} />
                    )}
                  </span>
                ))}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** 왼쪽 목차 — 부별 단계 목록, 끝낸 단계 체크, 지금 단계 강조 */
function Toc({
  current,
  done,
  onGo,
  onReset,
}: {
  current: number
  done: (id: string) => boolean
  onGo: (i: number) => void
  onReset: () => void
}) {
  return (
    <nav aria-label="연수 목차" className="flex flex-col gap-3 text-sm">
      {PARTS.map((part: Part) => {
        const steps = STEPS.map((s, i) => ({ s, i })).filter(({ s }) => s.part === part.id)
        const count = steps.filter(({ s }) => done(s.id)).length
        return (
          <div key={part.id}>
            {steps.length > 1 && (
              <p className="mb-1 flex justify-between px-2 text-xs font-semibold text-muted-foreground">
                <span>{part.title}</span>
                <span className="whitespace-nowrap tabular-nums">
                  {count}/{steps.length}
                </span>
              </p>
            )}
            <ul className="flex flex-col">
              {steps.map(({ s, i }) => {
                const on = i === current
                const ok = done(s.id)
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => onGo(i)}
                      aria-current={on ? "step" : undefined}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-accent",
                        on && "bg-brand-muted font-bold text-brand-muted-foreground hover:bg-brand-muted",
                        !on && !ok && "text-muted-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-5 shrink-0 place-items-center rounded-full border bg-background text-[10px] tabular-nums",
                          ok && "border-primary bg-primary text-primary-foreground",
                          on && !ok && "border-primary text-primary",
                        )}
                      >
                        {ok ? <Check aria-hidden className="size-3" strokeWidth={3} /> : s.no?.split("-")[1] ?? ""}
                      </span>
                      <span className="min-w-0 flex-1">{s.short}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
      <button type="button" onClick={onReset} className="self-start px-2 text-xs text-muted-foreground underline hover:text-foreground">
        처음부터 다시 하기
      </button>
    </nav>
  )
}
