import { useState } from "react"
import { Check, ChevronDown, Copy, Download, ExternalLink } from "lucide-react"
import { Modal } from "@/components/ui/Modal"
import { GuideImage } from "../setup/components/GuideImage"
import { cn } from "@/lib/utils"
import {
  CORE_MESSAGE,
  CORE_SUB,
  COURSES,
  GUIDEBOOK,
  IMAGE_EXAMPLES,
  NEXT_NOTICE,
  PRO_NOTICE,
  SHOWCASE,
  type Capture,
  type Course,
  type Part,
  type Step,
  type StepContent,
} from "./steps"

const CAPTURE_DIR = "/captures/first-step/"

interface Props {
  step: Step
  content: StepContent
  part: Part
  checked: boolean
  onToggle: () => void
  course: Course | null
  onPickCourse: (c: Course) => void
  /** 이 부의 마지막 단계이고 부 전체를 체크했으면 완료 문구 */
  partDone: string | null
  next: string
  onNext: (v: string) => void
  allDone: boolean
}

/** 지금 할 단계 하나를 크게 보여 주는 카드 */
export function StepCard({ step, content, part, checked, onToggle, course, onPickCourse, partDone, next, onNext, allDone }: Props) {
  const kind = step.kind ?? "step"
  const courseInfo = COURSES.find((c) => c.id === course)
  // 아직 그림이 없는 캡처 자리는 개발 화면에서만 보인다(배포 화면에선 숨김)
  const capture = content.capture?.guide || import.meta.env.DEV ? content.capture : undefined
  const showcase = SHOWCASE.filter((x) => x.id)
  return (
    <section className="flex flex-col gap-5 rounded-xl border bg-card p-5 sm:p-7" aria-labelledby="first-step-title">
      <header>
        <p className="text-sm font-semibold text-primary">
          {part.title}
          {step.no && ` · ${step.no}`}
        </p>
        <h2 id="first-step-title" className="mt-1 font-heading text-2xl font-bold sm:text-[1.75rem]">
          {content.title}
        </h2>
        {kind !== "intro" &&
          content.lead.map((l) => (
            <p key={l} className="mt-2 leading-relaxed text-muted-foreground">
              {l}
            </p>
          ))}
      </header>

      {step.id === "1-1" && (
        <p className="rounded-lg border border-gold-line bg-gold-soft px-4 py-3 font-semibold text-gold-text">{PRO_NOTICE}</p>
      )}

      {kind === "intro" && (
        <div className="flex flex-col gap-5">
          <p className="rounded-xl bg-brand-soft px-5 py-6 font-heading text-xl font-bold leading-relaxed text-brand-muted-foreground sm:text-2xl">
            {CORE_MESSAGE}
          </p>
          <p className="text-lg font-semibold">{CORE_SUB}</p>
          {showcase.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground">선생님이 직접 만들어 수업에서 계속 고쳐 쓰는 자료</h3>
              <ul className="mt-2 grid gap-3 sm:grid-cols-3">
                {showcase.map((x) => (
                  <li key={x.id} className="flex h-32 items-center justify-center rounded-lg border bg-surface text-sm">
                    <a href={`/app/${x.id}`} className="font-semibold text-primary hover:underline">
                      자료 열어 보기
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {kind === "course" && (
        <div className="grid gap-4 md:grid-cols-3">
          {COURSES.map((c) => {
            const on = c.id === course
            return (
              <div
                key={c.id}
                className={cn(
                  "flex flex-col overflow-hidden rounded-xl border transition-colors hover:border-primary",
                  on && "border-2 border-primary ring-4 ring-brand-muted",
                )}
              >
                <button type="button" onClick={() => onPickCourse(c.id)} aria-pressed={on} className="flex flex-1 flex-col text-left">
                <CaptureBox cover capture={{ file: c.image, desc: "완성 화면 예시 그림" }} className="aspect-[16/10] rounded-none border-0 border-b" />
                <span className="flex flex-1 flex-col gap-2 p-4">
                  <span className="self-start whitespace-nowrap rounded-full bg-brand-muted px-2.5 py-0.5 text-xs font-bold text-brand-muted-foreground">
                    {c.tag}
                  </span>
                  <span className="font-heading text-lg font-bold">{c.title}</span>
                  <span className="text-sm leading-relaxed text-muted-foreground">{c.desc}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {c.shows.map((t) => (
                      <span key={t} className="whitespace-nowrap rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                        {t}
                      </span>
                    ))}
                    {c.pending && (
                      <span className="whitespace-nowrap rounded-full border border-gold-line bg-gold-soft px-2 py-0.5 text-xs text-gold-text">
                        {c.pending}
                      </span>
                    )}
                  </span>
                </span>
                </button>
                <a
                  href={c.demo}
                  target="_blank"
                  rel="noopener"
                  className="mx-4 mb-4 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-semibold text-primary hover:bg-brand-soft"
                >
                  완성 앱 열어 보기
                  <ExternalLink className="size-4 shrink-0" aria-hidden />
                </a>
              </div>
            )
          })}
        </div>
      )}

      {kind === "step" && (
        <div className={cn("grid gap-6", capture && "lg:grid-cols-[1.25fr_1fr]")}>
          {capture && <CaptureBox capture={capture} className="min-h-64" />}
          <div className="flex flex-col gap-3">
            {content.todo && (
              <>
                <h3 className="text-sm font-semibold text-muted-foreground">이렇게 해요</h3>
                <ol className="flex flex-col gap-2.5">
                  {content.todo.map((t, i) => {
                    const copy = t.courseRequest ? courseInfo?.firstRequest : t.copy
                    return (
                      <li key={t.text} className="flex gap-3 rounded-lg border p-3.5 leading-relaxed">
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-muted text-xs font-bold text-brand-muted-foreground">
                          {i + 1}
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                          <span>{t.text}</span>
                          {t.link && (
                            <a
                              href={t.link.href}
                              target="_blank"
                              rel="noopener"
                              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                              {t.link.label}
                              <ExternalLink aria-hidden className="size-3.5" />
                            </a>
                          )}
                          {t.courseRequest && !courseInfo && (
                            <span className="text-sm text-muted-foreground">코스를 고르면 여기에 첫 요청문이 보여요.</span>
                          )}
                          {copy && <CopyText text={copy} />}
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </>
            )}
            {step.id === "2-8" && course === "C" && (
              <button
                type="button"
                disabled={!GUIDEBOOK.file}
                onClick={() => GUIDEBOOK.file && window.open(`/materials/${GUIDEBOOK.file}`, "_blank", "noopener")}
                className="inline-flex items-center gap-1.5 self-start rounded-md border px-3 py-1.5 text-sm font-semibold disabled:text-muted-foreground"
              >
                <Download aria-hidden className="size-4" />
                {GUIDEBOOK.label}
                {!GUIDEBOOK.file && " (준비 중)"}
              </button>
            )}
            {content.help && <Help items={content.help} />}
          </div>
        </div>
      )}

      {step.id === "2-2" && (
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground">그림 예시</h3>
          <ul className="mt-2 grid gap-4 sm:grid-cols-3">
            {IMAGE_EXAMPLES.map((x) => (
              <li key={x.file} className="flex flex-col overflow-hidden rounded-xl border">
                <CaptureBox cover capture={{ file: x.file, desc: x.title }} className="aspect-[16/10] rounded-none border-0 border-b" />
                <span className="flex flex-col gap-0.5 p-3">
                  <span className="font-semibold">{x.title}</span>
                  <span className="text-sm text-muted-foreground">{x.desc}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {kind === "finish" && (
        <div className="flex flex-col gap-4">
          {allDone && (
            <p className="rounded-xl bg-brand-soft px-5 py-4 font-semibold text-brand-muted-foreground">
              모든 단계를 마쳤어요. 내 폴더에서 첫 결과물을 만들고 고쳐 봤어요.
            </p>
          )}
          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-muted-foreground">이 브라우저에만 저장돼요</span>
            <input
              value={next}
              onChange={(e) => onNext(e.target.value)}
              maxLength={200}
              placeholder="예: 우리 반 아침 활동 체크 앱"
              className="rounded-lg border bg-background px-4 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <p className="rounded-xl bg-brand-soft px-5 py-4 font-heading font-bold leading-relaxed text-brand-muted-foreground">{CORE_MESSAGE}</p>
          <p className="text-sm text-muted-foreground">{NEXT_NOTICE}</p>
        </div>
      )}

      {kind !== "course" && (
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={checked}
          className="flex items-center gap-3 rounded-lg bg-cta px-4 py-3.5 text-left text-base font-bold text-cta-foreground hover:brightness-95"
        >
          <span
            className={cn(
              "grid size-6 shrink-0 place-items-center rounded-[5px] border-2 border-cta-foreground bg-background",
              checked && "bg-cta-foreground",
            )}
          >
            {checked && <Check aria-hidden className="size-4 text-cta" strokeWidth={3} />}
          </span>
          {step.doneLabel ?? "했어요"}
        </button>
      )}
      {kind === "course" && courseInfo && (
        <p className="rounded-lg bg-cta px-4 py-3.5 font-bold text-cta-foreground">{courseInfo.title} 코스로 할게요</p>
      )}

      {partDone && (
        <p role="status" className="rounded-lg border border-brand-line bg-brand-soft px-4 py-3 font-semibold text-brand-muted-foreground">
          {partDone}
        </p>
      )}
    </section>
  )
}

/** 캡처 그림. 파일이 아직 없으면 무슨 화면이 들어갈지 적힌 자리 표시. 누르면 크게 보기 */
function CaptureBox({ capture, className, cover }: { capture: Capture; className?: string; cover?: boolean }) {
  const [missing, setMissing] = useState(false)
  const [open, setOpen] = useState(false)
  const src = CAPTURE_DIR + capture.file
  if (capture.guide) {
    const guide = capture.guide
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`${capture.desc} 크게 보기`}
          className="flex cursor-zoom-in items-start justify-center self-start rounded-xl"
        >
          <GuideImage guide={guide} />
        </button>
        <Modal open={open} onClose={() => setOpen(false)} className="w-[min(96vw,1200px)] max-w-none">
          <div className="flex max-h-[85svh]">
            <GuideImage guide={guide} />
          </div>
        </Modal>
      </>
    )
  }
  if (missing)
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand-line bg-brand-soft p-4 text-center text-sm text-brand-muted-foreground",
          className,
        )}
      >
        <span className="font-semibold">캡처 자리 · {capture.desc}</span>
        <span className="break-all text-xs text-muted-foreground">{capture.file}</span>
      </div>
    )
  return (
    <>
      <span
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        onKeyDown={(e) => e.key === "Enter" && setOpen(true)}
        className={cn("block cursor-zoom-in overflow-hidden rounded-xl border bg-surface", className)}
      >
        <img src={src} alt={capture.desc} onError={() => setMissing(true)} className={cn("h-full w-full", cover ? "object-cover object-top" : "object-contain")} />
      </span>
      <Modal open={open} onClose={() => setOpen(false)} className="max-w-[min(96vw,1400px)]">
        <img src={src} alt={capture.desc} className="max-h-[85svh] w-full object-contain" />
      </Modal>
    </>
  )
}

function CopyText({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // 복사가 막힌 환경이면 글자를 직접 골라 복사할 수 있어요.
    }
  }
  return (
    <div className="flex w-full flex-col gap-2 rounded-md bg-surface p-3 text-sm">
      <p className="select-all whitespace-pre-wrap">{text}</p>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-1.5 self-start whitespace-nowrap rounded-md border bg-background px-2.5 py-1 font-semibold hover:bg-accent"
      >
        {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
        {copied ? "복사했어요" : "복사"}
      </button>
    </div>
  )
}

function Help({ items }: { items: string[] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-lg border">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left font-semibold"
      >
        안 돼요
        <ChevronDown aria-hidden className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="flex flex-col gap-1.5 rounded-b-lg border-t bg-surface px-3.5 py-3 leading-relaxed">
          {items.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
