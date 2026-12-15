import { useState, type ReactNode } from "react"
import { ArrowLeft, ArrowRight, Check, Copy, Download, ExternalLink, ListChecks, Monitor, RotateCcw, Sparkles, X } from "lucide-react"
import { Modal } from "@/components/ui/Modal"
import { StepNav } from "../setup/components/StepView"
import { PenCheck } from "@/components/ui/PenCheck"
import { PointIcon, withIran } from "../setup/components/WhyView"
import { cn } from "@/lib/utils"
import { COURSES, GROW_TIPS, IMAGE_EXAMPLES, NEXT_CLASS, NEXT_NOTICE, PLAN_LINK, type Course, type FsStep, type Track, type TrackEnvs, type TrackGoal, type TrackWhy } from "./steps"

interface NavProps {
  /** 단계 번호(1부터) */
  no: number
  prevLabel: string
  nextLabel: string
  onPrev: () => void
  onNext: () => void
}

/** 따라 하기가 아닌 화면의 틀: 왼쪽 위 단계 표시·제목, 가운데 내용, 오른쪽 아래 이전·다음 */
function Shell({ nav, title, allDone = false, children }: { nav: NavProps; title: string; allDone?: boolean; children: ReactNode }) {
  return (
    <div className="flex w-full flex-col p-4 sm:p-6 lg:h-full lg:py-4">
      <section className="flex min-h-0 flex-1 flex-col rounded-2xl border-2 border-primary bg-card p-6 shadow-sm lg:px-8 lg:py-6">
        <span className="self-start rounded-full bg-brand-muted px-2.5 py-0.5 text-xs font-semibold text-brand-muted-foreground ring-1 ring-brand-line">
          {nav.no}단계
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight lg:text-3xl">{title}</h1>
        <div className="mt-5 flex min-h-0 flex-1 flex-col">{children}</div>
        <div className="mt-2 w-full self-end lg:max-w-xl">
          <StepNav allDone={allDone} prevLabel={nav.prevLabel} nextLabel={nav.nextLabel} onPrev={nav.onPrev} onNext={nav.onNext} />
        </div>
      </section>
    </div>
  )
}

/** 맨 앞 표지 */
export function Cover({ track, total, resume, onStart, onReset }: { track: Track; total: number; resume: boolean; onStart: () => void; onReset: () => void }) {
  return (
    <div className="flex h-full flex-col bg-hero lg:flex-row">
      <div className="flex flex-1 flex-col justify-center px-6 py-10 lg:pl-20 lg:pr-10">
        <h1 className="max-w-[12em] text-4xl font-bold leading-tight tracking-tight break-keep text-hero-foreground lg:text-6xl">{track.title}</h1>
        <p className="mt-6 text-xl font-semibold text-hero-accent lg:text-2xl">{track.subtitle}</p>

        <ul className="mt-8 flex flex-wrap gap-2.5 text-sm font-semibold text-brand-muted-foreground">
          <li className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-card px-4 py-2 shadow-sm">
            <Monitor aria-hidden className="size-4 text-primary" />
            Windows 기준
          </li>
          <li className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-card px-4 py-2 shadow-sm">
            <Sparkles aria-hidden className="size-4 text-primary" />
            Claude 유료 요금제
          </li>
          <li className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-card px-4 py-2 shadow-sm">
            <ListChecks aria-hidden className="size-4 text-primary" />
            {track.parts.length}부 {total}단계
          </li>
        </ul>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex h-14 items-center gap-2 whitespace-nowrap rounded-2xl bg-cta px-8 text-lg font-semibold text-cta-foreground shadow-sm transition-all duration-200 hover:shadow-md active:scale-95"
          >
            {resume ? "이어서 하기" : "시작하기"}
            <ArrowRight aria-hidden className="size-5" />
          </button>
          {resume && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-hero-muted underline-offset-4 hover:underline"
            >
              <RotateCcw aria-hidden className="size-4" />
              처음부터 다시 하기
            </button>
          )}
        </div>
      </div>

      <section aria-labelledby="cover-goal" className="flex flex-col justify-center px-6 pb-10 lg:w-[540px] lg:shrink-0 lg:pb-0 lg:pl-0 lg:pr-16">
        <h2 id="cover-goal" className="text-xl font-bold leading-snug text-hero-foreground">
          연수가 끝나면 이런 앱이 <span className="text-primary">하나</span> 생겨요
        </h2>
        <ul className="mt-5 flex flex-col gap-3">
          {track.showcase.map((c) => (
            <li key={c.title} className="flex items-center gap-4 rounded-2xl bg-card p-3 shadow-sm">
              <img src={c.image} alt="" className="hidden aspect-[16/10] w-36 shrink-0 rounded-lg sm:block object-cover object-top ring-1 ring-border" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-hero-accent">{c.tag}</span>
                <span className="block font-bold leading-snug break-keep">{c.title}</span>
                {c.credit && <span className="block text-xs text-muted-foreground">만든 분: {c.credit}</span>}
              </span>
              <a
                href={c.demo}
                target="_blank"
                rel="noopener"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 text-sm font-semibold text-primary hover:bg-brand-soft"
              >
                열어 보기
                <ExternalLink aria-hidden className="size-3.5" />
                <span className="sr-only">(새 탭)</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

/** 들어가며 두 쪽의 틀: '왜 바이브코딩인가?'(WhyView)와 같은 머리·버튼 */
function IntroFrame({ no, total = 2, title, lead, onPrev, onNext, children }: { no: number; total?: number; title: string; lead: string; onPrev?: () => void; onNext: () => void; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col justify-center bg-hero px-6 py-8 lg:px-16 lg:py-8">
      <p className="text-base font-semibold text-hero-accent">
        들어가며 <span className="whitespace-nowrap text-hero-muted">{no} / {total}</span>
      </p>
      <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight break-keep text-hero-foreground lg:text-[2.5rem]">{title}</h1>
      <p className="mt-2 text-lg leading-relaxed break-keep text-hero-muted">{lead}</p>
      <div className="mt-6">{children}</div>
      <div className="mt-6 flex gap-3">
        {onPrev && (
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex h-12 items-center gap-1.5 whitespace-nowrap rounded-2xl bg-card px-5 text-base font-medium shadow-sm transition-all duration-200 hover:shadow-md active:scale-95"
          >
            <ArrowLeft aria-hidden className="size-4" />
            이전
          </button>
        )}
        <button
          type="button"
          onClick={onNext}
          className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-2xl bg-cta px-7 text-base font-semibold text-cta-foreground shadow-sm transition-all duration-200 hover:shadow-md active:scale-95"
        >
          다음
          <ArrowRight aria-hidden className="size-5" />
        </button>
      </div>
    </div>
  )
}

/** 제목만 소리로 읽어 줘요(브라우저 TTS) */
function speak(text: string) {
  if (!("speechSynthesis" in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = "ko-KR"
  window.speechSynthesis.speak(u)
}

/** 들어가며 1: 오늘 해 볼 일(누르면 체크하고 제목을 읽어 줌), 강조 띠, 바이브코딩·로컬 개발의 뜻 */
export function GoalSlide({ goal, onNext, onPrev, no = 1, total = 2 }: { goal: TrackGoal; onNext: () => void; onPrev?: () => void; no?: number; total?: number }) {
  const [seen, setSeen] = useState<Record<number, boolean>>({})
  return (
    <IntroFrame no={no} total={total} title={goal.headline} lead={goal.lead} onPrev={onPrev} onNext={onNext}>
      <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-hero-foreground">
        <span className="whitespace-nowrap text-xl font-bold">학습 목표</span>
        <span className="text-base text-hero-muted">하나씩 체크하며 확인해 보세요</span>
      </p>
      <ol className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {goal.goals.map((g, i) => {
          const on = !!seen[i]
          const firstOpen = goal.goals.findIndex((_, k) => !seen[k])
          return (
            <li key={g.title}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => {
                  setSeen((v) => ({ ...v, [i]: !on }))
                  if (!on) speak(g.title)
                }}
                className="flex h-full w-full gap-4 rounded-2xl bg-card p-5 text-left shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.98]"
              >
                <span className="hidden sm:block">
                  <PointIcon icon={g.icon} size="lg" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-hero-accent">{i + 1}</span>
                  <span className="block text-xl font-bold leading-snug break-keep">{g.title}</span>
                  {g.desc && <span className="mt-1 block leading-relaxed break-keep text-muted-foreground">{g.desc}</span>}
                </span>
                <span className="flex shrink-0 flex-col items-center gap-1.5">
                  <PenCheck on={on} nudge={i === firstOpen} className="size-8" />
                  <span className={`whitespace-nowrap text-xs font-semibold ${on ? "text-primary" : i === firstOpen ? "text-pen" : "text-muted-foreground"}`}>{on ? "확인" : "체크"}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <dl className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {goal.defines.map((d) => (
          <div key={d.term} className="rounded-2xl bg-brand-muted px-6 py-4">
            <dt className="text-base font-semibold text-hero-accent">{d.term}{withIran(d.term)}?</dt>
            <dd className="mt-1 text-lg font-bold leading-snug break-keep text-brand-muted-foreground">{d.text}</dd>
            {d.origin && <dd className="mt-1 text-sm break-keep text-hero-muted">{d.origin}</dd>}
            {d.pros && (
              <dd className="mt-2">
                <span className="text-sm font-semibold text-hero-accent">장점</span>
                <ul className="mt-1 space-y-0.5">
                  {d.pros.map((x) => (
                    <li key={x} className="flex items-start gap-1.5 text-sm break-keep text-brand-muted-foreground">
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                      {x}
                    </li>
                  ))}
                </ul>
              </dd>
            )}
          </div>
        ))}
      </dl>
      <p className="mt-4 rounded-2xl bg-primary px-6 py-4 text-xl font-bold leading-snug break-keep text-primary-foreground">{goal.key}</p>
    </IntroFrame>
  )
}

/** 들어가며 맨 앞: 교육자료는 왜 로컬 개발인가 — 교육자료의 특성마다 로컬 개발이 채우는 것 */
export function WhyLocalSlide({ why, onNext, total }: { why: TrackWhy; onNext: () => void; total: number }) {
  return (
    <IntroFrame no={1} total={total} title={why.headline} lead={why.lead} onNext={onNext}>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {why.rows.map((r) => (
          <li key={r.title} className="flex items-start gap-4 rounded-2xl bg-card p-5 shadow-sm">
            <PointIcon icon={r.icon} />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-hero-accent break-keep">{r.trait}</span>
              <span className="mt-0.5 block text-xl font-bold leading-snug break-keep">{r.title}</span>
              <span className="mt-1 block leading-relaxed break-keep text-muted-foreground">{r.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-2xl bg-primary px-6 py-4 text-xl font-bold leading-snug break-keep text-primary-foreground">{why.key}</p>
      <p className="mt-3 text-sm leading-relaxed break-keep text-hero-muted">{why.note}</p>
    </IntroFrame>
  )
}

/** 들어가며: 바이브코딩의 네 가지 환경. 오늘 해 볼 방식(로컬 개발)을 강조 */
export function EnvsSlide({ envs, no, total, onPrev, onNext }: { envs: TrackEnvs; no: number; total: number; onPrev: () => void; onNext: () => void }) {
  return (
    <IntroFrame no={no} total={total} title={envs.headline} lead={envs.lead} onPrev={onPrev} onNext={onNext}>
      <div className="overflow-x-auto rounded-2xl bg-card shadow-sm">
        <table className="w-full min-w-[720px] border-collapse text-left text-[15px]">
          <thead>
            <tr className="border-b text-sm text-muted-foreground">
              {["방식", "작업 장소", "대표 도구", "잘 맞는 일", "한계"].map((h) => (
                <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {envs.items.map((e) => (
              <tr key={e.name} className={cn("border-b last:border-b-0", e.today && "bg-brand-soft outline-2 -outline-offset-2 outline-primary")}>
                <th scope="row" className={cn("whitespace-nowrap px-4 py-3 text-base font-bold", e.today ? "text-primary" : "text-foreground")}>
                  {e.name}
                  {e.today && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 align-middle text-xs font-bold text-primary-foreground">오늘</span>}
                </th>
                <td className={cn("whitespace-nowrap px-4 py-3", e.today && "font-semibold")}>{e.place}</td>
                <td className="px-4 py-3 break-keep text-foreground/80">{e.tools}</td>
                <td className={cn("px-4 py-3 break-keep", e.today && "font-semibold")}>{e.good}</td>
                <td className="px-4 py-3 break-keep text-muted-foreground">{e.limit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-5 text-center text-xl font-bold break-keep text-hero-foreground">{envs.closing}</p>
    </IntroFrame>
  )
}

/** 들어가며 2: 채팅창과 내 PC(로컬 개발) 비교 */
export function LocalSlide({ goal, onPrev, onNext, no = 2, total = 2 }: { goal: TrackGoal; onPrev: () => void; onNext: () => void; no?: number; total?: number }) {
  const c = goal.compare
  return (
    <IntroFrame no={no} total={total} title={c.title} lead={c.lead} onPrev={onPrev} onNext={onNext}>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section className="rounded-2xl bg-card/70 p-6">
          <p className="text-lg font-bold text-muted-foreground">{c.before.label}</p>
          <p className="text-sm text-muted-foreground">{c.before.tools}</p>
          <ul className="mt-4 space-y-3">
            {c.before.points.map((p) => (
              <li key={p.title} className="flex items-center gap-3">
                <PointIcon icon={p.icon} tone="muted" />
                <span className="text-lg break-keep text-foreground/80">{p.title}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl bg-card p-6 shadow-md ring-2 ring-primary">
          <p className="text-lg font-bold text-primary">{c.after.label}</p>
          <p className="text-sm text-muted-foreground">{c.after.tools}</p>
          <ul className="mt-4 space-y-3">
            {c.after.points.map((p) => (
              <li key={p.title} className="flex items-center gap-3">
                <PointIcon icon={p.icon} />
                <span className="min-w-0">
                  <span className="block text-lg font-bold break-keep">{p.title}</span>
                  {p.desc && <span className="block break-keep text-muted-foreground">{p.desc}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="mt-5 text-center text-xl font-bold break-keep text-hero-foreground">{c.closing}</p>
    </IntroFrame>
  )
}

/** 시작: 유료 요금제를 쓰는지 묻기 */
export function StartSlide({ plan, onYes, onNo }: { plan: "yes" | "no" | null; onYes: () => void; onNo: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 bg-hero px-6 py-12 text-center">
      <h1 className="text-3xl font-bold leading-snug break-keep text-hero-foreground lg:text-5xl">Claude 유료 요금제(Pro 이상)를 쓰고 있나요?</h1>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onYes}
          className="inline-flex h-14 items-center gap-2 whitespace-nowrap rounded-2xl bg-cta px-8 text-lg font-semibold text-cta-foreground shadow-sm hover:shadow-md"
        >
          네, 쓰고 있어요
          <ArrowRight aria-hidden className="size-5" />
        </button>
        <button
          type="button"
          onClick={onNo}
          aria-pressed={plan === "no"}
          className={cn(
            "inline-flex h-14 items-center whitespace-nowrap rounded-2xl border-2 bg-card px-8 text-lg font-semibold hover:bg-accent",
            plan === "no" ? "border-foreground" : "border-brand-line",
          )}
        >
          아니요
        </button>
      </div>
      {plan === "no" && (
        <div role="status" className="flex max-w-xl flex-col items-center gap-3 rounded-2xl bg-card px-6 py-5 shadow-sm">
          <p className="text-lg leading-relaxed break-keep">
            이 연수에서 쓰는 Code 탭은 유료 요금제에서만 열려요. 요금제를 바꾼 뒤 [네]를 눌러 이어서 해요.
          </p>
          <a
            href={PLAN_LINK.href}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            {PLAN_LINK.label}
            <ExternalLink aria-hidden className="size-4" />
            <span className="sr-only">(새 탭)</span>
          </a>
        </div>
      )}
    </div>
  )
}

/** 두 칸 비교 */
export function CompareSlide({ step, ...nav }: { step: FsStep } & NavProps) {
  const cmp = step.compare!
  return (
    <Shell nav={nav} title={step.title}>
      <div className={cn("grid flex-1 content-center items-stretch gap-5", cmp.via ? "md:grid-cols-[1fr_auto_1fr]" : "md:grid-cols-2")}>
        {cmp.columns.map((col, ci) => [
          ci === 1 && cmp.via && (
            <div key="via" className="flex flex-col items-center justify-center gap-2 text-primary">
              <span className="whitespace-nowrap rounded-full bg-cta px-4 py-1.5 text-sm font-bold text-cta-foreground">{cmp.via}</span>
              <ArrowRight aria-hidden className="size-8 rotate-90 md:rotate-0" />
            </div>
          ),
          <div
            key={col.title}
            className={cn("rounded-2xl p-6 lg:p-8", col.good ? "bg-brand-soft ring-2 ring-brand-line" : "bg-surface ring-1 ring-border")}
          >
            <h2 className={cn("text-xl font-bold lg:text-2xl", col.good ? "text-brand-muted-foreground" : "text-muted-foreground")}>{col.title}</h2>
            <ul className="mt-5 flex flex-col gap-4">
              {col.items.map((item) => (
                <li key={item} className="flex items-start gap-3 text-base leading-snug sm:text-lg lg:text-xl">
                  <span
                    className={cn(
                      "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
                      col.good ? "bg-primary text-primary-foreground" : "bg-accent text-muted-foreground",
                    )}
                  >
                    {col.good || cmp.via ? <Check aria-hidden className="size-4" strokeWidth={3} /> : <X aria-hidden className="size-4" strokeWidth={3} />}
                  </span>
                  <span className={cn("break-keep", col.good || cmp.via ? "font-semibold" : "text-foreground/75")}>{item}</span>
                </li>
              ))}
            </ul>
          </div>,
        ])}
      </div>
      {cmp.note && <p className="mt-4 text-[15px] text-muted-foreground">{cmp.note}</p>}
    </Shell>
  )
}

/** 코스 고르기: 완성 앱 3개 */
export function CourseSlide({ step, course, onPick, ...nav }: { step: FsStep; course: Course | null; onPick: (c: Course) => void } & NavProps) {
  return (
    <Shell nav={nav} title={step.title} allDone={!!course}>
      <p className="-mt-3 text-[15px] text-muted-foreground">고른 코스에 맞춰 다음 단계의 첫 요청문이 바뀌어요. 나중에 바꿔도 돼요.</p>
      <div className="mt-4 grid flex-1 content-start gap-4 md:grid-cols-3">
        {COURSES.map((c) => {
          const on = c.id === course
          return (
            <div
              key={c.id}
              className={cn(
                "relative flex flex-col overflow-hidden rounded-xl border-2 transition-colors",
                on ? "border-primary ring-4 ring-brand-muted" : "border-border hover:border-primary/60",
              )}
            >
              <button type="button" onClick={() => onPick(c.id)} aria-pressed={on} className="flex flex-1 flex-col text-left">
                <img src={c.image} alt={`${c.title} 완성 화면`} className="aspect-[16/9] w-full border-b object-cover object-top" />
                <span className="flex flex-1 flex-col gap-1 px-4 pt-3">
                  <span className="text-sm font-semibold text-primary">{c.tag}</span>
                  <span className="text-lg font-bold leading-snug break-keep">{c.title}</span>
                  <span className="text-sm leading-relaxed text-muted-foreground">{c.desc}</span>
                  {c.pending && <span className="text-xs text-gold-text">{c.pending}</span>}
                  {c.credit && <span className="text-xs text-muted-foreground">만든 분: {c.credit}</span>}
                </span>
              </button>
              {on && (
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground shadow-sm">
                  <Check aria-hidden className="size-3.5" strokeWidth={3} />
                  골랐어요
                </span>
              )}
              <a
                href={c.demo}
                target="_blank"
                rel="noopener"
                className="mx-4 mb-3 mt-2 inline-flex items-center gap-1 self-start whitespace-nowrap text-sm font-semibold text-primary hover:underline"
              >
                완성 앱 열어 보기
                <ExternalLink aria-hidden className="size-3.5" />
                <span className="sr-only">(새 탭)</span>
              </a>
            </div>
          )
        })}
      </div>
    </Shell>
  )
}

/** 다음에 이어서 고칠 때 */
export function GrowSlide({ step, ...nav }: { step: FsStep } & NavProps) {
  return (
    <Shell nav={nav} title={step.title}>
      <ol className="grid flex-1 content-center gap-4 md:grid-cols-2 lg:grid-cols-3">
        {GROW_TIPS.map((t, i) => (
          <li key={t.title} className="flex gap-3 rounded-xl border bg-surface p-5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold leading-snug">{t.title}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-foreground/80">{t.text}</p>
              {t.copy && <CopyLine text={t.copy} />}
            </div>
          </li>
        ))}
      </ol>
    </Shell>
  )
}

/** 마지막: 다음 수업 예고 */
export function NextSlide({ step, ...nav }: { step: FsStep } & NavProps) {
  return (
    <Shell nav={nav} title={step.title} allDone>
      <div className="flex flex-1 flex-col justify-center gap-5">
        <p className="max-w-3xl text-lg leading-relaxed break-keep text-foreground/80">{NEXT_CLASS.lead}</p>
        <ol className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {NEXT_CLASS.points.map((p) => (
            <li key={p.title} className="flex gap-4 rounded-2xl bg-surface p-5 ring-1 ring-border">
              <PointIcon icon={p.icon} size="lg" />
              <div className="min-w-0">
                <p className="text-lg font-bold leading-snug break-keep">{p.title}</p>
                {p.desc && <p className="mt-1 leading-relaxed break-keep text-muted-foreground">{p.desc}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Shell>
  )
}

/** 마지막: 다음에 만들 것 적기 */
export function FinishSlide({ step, value, onChange, ...nav }: { step: FsStep; value: string; onChange: (v: string) => void } & NavProps) {
  return (
    <Shell nav={nav} title={step.title} allDone={value.trim().length > 0}>
      <div className="flex max-w-3xl flex-1 flex-col justify-center gap-3">
        <label htmlFor="first-step-next" className="text-lg font-semibold">
          내 수업이나 업무에서 다음에 무엇을 만들어 볼까요?
        </label>
        <input
          id="first-step-next"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={200}
          placeholder="예: 우리 반 아침 활동 체크 앱"
          className="rounded-xl border-2 bg-background px-5 py-4 text-lg outline-none focus-visible:border-primary"
        />
        <p className="text-sm text-muted-foreground">적은 내용은 이 브라우저에만 저장돼요.</p>
        <p className="mt-6 rounded-xl bg-brand-soft px-5 py-4 text-[15px] font-semibold text-brand-muted-foreground ring-1 ring-brand-line">{NEXT_NOTICE}</p>
      </div>
    </Shell>
  )
}

/** 요청 보내기 단계의 그림 예시 세 장. 누르면 크게 */
export function ImageExamples() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <>
      <ul className="grid grid-cols-3 gap-3">
        {IMAGE_EXAMPLES.map((x) => (
          <li key={x.src}>
            <button type="button" onClick={() => setOpen(x.src)} className="block w-full cursor-zoom-in text-left" aria-label={`${x.title} 크게 보기`}>
              <img src={x.src} alt="" className="aspect-[4/3] w-full rounded-lg border object-cover object-top" />
              <span className="mt-1.5 block text-xs font-semibold sm:text-sm">{x.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <Modal open={open !== null} onClose={() => setOpen(null)} className="max-w-[min(96vw,1200px)]">
        {open && <img src={open} alt="" className="max-h-[85svh] w-full object-contain" />}
      </Modal>
    </>
  )
}

/** 복사해서 보내는 긴 프롬프트를 왼쪽 칸에 그대로 보여 줘요 */
export function PromptBox({ text, image }: { text: string; image?: { src: string; alt: string } }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-brand-soft p-4 ring-1 ring-brand-line">
      {image && <ImageCopy {...image} />}
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="whitespace-nowrap text-sm font-bold text-brand-muted-foreground">{image ? "② 보낼 프롬프트" : "보낼 프롬프트"}</span>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text)
                setCopied(true)
                setTimeout(() => setCopied(false), 1600)
              } catch {
                setCopied(false)
              }
            }}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
            <span aria-live="polite">{copied ? "복사했어요" : "프롬프트 복사"}</span>
          </button>
        </div>
        <p className="whitespace-pre-line rounded-lg bg-card px-4 py-3 text-[15px] leading-relaxed break-keep ring-1 ring-border">{text}</p>
      </div>
    </div>
  )
}

/** 프롬프트와 함께 붙여 넣는 레퍼런스 그림: 클립보드로 복사하거나 내려받기 */
function ImageCopy({ src, alt }: { src: string; alt: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")
  const file = src.split("/").pop()
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <img src={src} alt={alt} className="h-12 w-20 shrink-0 rounded-md bg-card object-contain ring-1 ring-border" />
      <span className="whitespace-nowrap text-sm font-bold text-brand-muted-foreground">① 레퍼런스 그림</span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              try {
                const blob = await (await fetch(src)).blob()
                await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })])
                setState("copied")
                setTimeout(() => setState("idle"), 1600)
              } catch {
                setState("failed")
              }
            }}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            {state === "copied" ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
            <span aria-live="polite">{state === "copied" ? "복사했어요" : "그림 복사"}</span>
          </button>
          <a
            href={src}
            download={file}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border bg-card px-3 py-2 text-sm font-semibold hover:bg-accent"
          >
            <Download aria-hidden className="size-4" />
            내려받기
          </a>
          {state === "failed" && <span role="status" className="w-full text-sm text-muted-foreground">복사가 안 되면 내려받아서 넣어요.</span>}
      </div>
    </div>
  )
}

/** 이렇게 되면 성공: 완성 화면 한 장 */
export function ResultShot({ src, caption }: { src: string; caption: string }) {
  return (
    <figure className="flex min-h-0 flex-col">
      <figcaption className="mb-2 text-sm font-bold text-brand-muted-foreground">{caption}</figcaption>
      <img src={src} alt="" className="max-h-[22rem] w-full rounded-xl border object-contain object-top" />
    </figure>
  )
}

function CopyLine({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="mt-2 flex items-center gap-2 rounded-lg bg-background px-3 py-1.5 ring-1 ring-border">
      <p className="min-w-0 flex-1 text-sm font-semibold">“{text}”</p>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            setCopied(true)
            setTimeout(() => setCopied(false), 1600)
          } catch {
            setCopied(false)
          }
        }}
        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
      >
        {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
        <span aria-live="polite">{copied ? "복사했어요" : "문장 복사"}</span>
      </button>
    </div>
  )
}
