import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { ClipboardList, NotebookPen } from "lucide-react"
import QRCode from "qrcode"
import { planText, practiceCopy } from "@/config/practice"
import { site } from "@/config/site"
import type { App } from "@/lib/apps"
import type { PracticePlan } from "@/lib/practices"
import { RichTextViewer } from "@/components/app/RichTextViewer"
import { PlanBar, PlanRow, PlanTable } from "@/components/practice/PlanTable"
import { PlanView } from "@/components/practice/PlanView"

/**
 * 사례 PDF 인쇄본(화면에는 숨김) — 사례 쓰기·고치기와 상세가 같이 쓴다.
 * body 바로 아래에 그려, 인쇄할 때 나머지 화면을 통째로 뺀다(자리가 남으면 끝에 빈 쪽이 생김).
 * full: 쓰지 않은 칸도 빈칸으로 그린다(쓰기 화면). practiceId 가 있으면(올린 사례) 머리글에 QR.
 */
export function PracticePrintSheet({
  practiceId,
  title,
  byline,
  subject,
  target,
  summary,
  lessonCount,
  plan,
  body,
  apps,
  full,
}: {
  practiceId?: string
  title: string
  byline?: string
  subject: string
  target: string
  summary: string
  lessonCount: string
  plan: PracticePlan | null
  body: string
  apps: App[]
  full?: boolean
}) {
  const row = (label: string, value: string) =>
    (full || value) && (
      <PlanRow label={label}>
        <p className="min-h-[2.75rem] px-3 py-2.5">{value}</p>
      </PlanRow>
    )
  return createPortal(
    <div className="print-sheet" aria-hidden>
      <header className="mb-5 flex items-end justify-between gap-6 border-b-2 border-primary pb-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-primary">
            {site.name} · {practiceCopy.listTitle}
          </p>
          <p className="mt-2 break-keep text-2xl font-bold leading-snug">{title}</p>
          {byline && <p className="mt-2 text-sm text-muted-foreground">{byline}</p>}
        </div>
        {practiceId && <PrintQr url={`${window.location.origin}/practices/${practiceId}`} />}
      </header>
      {plan ? (
        <PlanView plan={plan} apps={apps} full={full} head={{ subject, title, target }} />
      ) : (
        <PlanTable>
          <PlanBar icon={ClipboardList}>{practiceCopy.listTitle}</PlanBar>
          {row("제목", title)}
          {row("한 줄 요약", summary)}
          {row(planText.subject, subject)}
          {row(planText.target, target)}
          {row("차시", lessonCount && `${lessonCount}차시`)}
          <PlanBar icon={NotebookPen}>수업 이야기</PlanBar>
          <div className="min-h-[12rem] px-4 py-3">
            <RichTextViewer html={body} />
          </div>
        </PlanTable>
      )}
    </div>,
    document.body,
  )
}

/** QR 은 브라우저 안에서 그린다. 색은 ShareDialog 와 같이 흑/백 고정(인식률). */
function PrintQr({ url }: { url: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    QRCode.toCanvas(canvas, url, { width: 512, margin: 0, color: { dark: "#000000", light: "#ffffff" } })
      .then(() => {
        // qrcode 가 박는 인라인 크기를 지워 CSS 크기(size-20)를 쓴다
        canvas.style.removeProperty("width")
        canvas.style.removeProperty("height")
      })
      .catch(() => {})
  }, [url])
  return (
    <div className="flex shrink-0 flex-col items-center gap-1.5">
      <canvas ref={canvasRef} className="size-20" />
      <p className="whitespace-nowrap text-[11px] leading-none text-muted-foreground">자료 바로가기</p>
    </div>
  )
}
