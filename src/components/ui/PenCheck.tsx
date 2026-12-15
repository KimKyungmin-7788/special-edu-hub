/** 연수 체크박스: 네모 칸에 빨간 펜으로 체크가 그려진다. nudge 면 아직 안 한 칸이 살짝 깜박인다(눌러 보라는 표시) */
export function PenCheck({ on, nudge = false, className = "size-6" }: { on: boolean; nudge?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      data-on={on}
      data-nudge={!on && nudge}
      className={`pen-box shrink-0 rounded-[4px] border-2 bg-card transition-colors ${on ? "border-foreground/70" : nudge ? "border-pen" : "border-muted-foreground/50"} ${className}`}
    >
      <svg viewBox="0 0 24 24">
        <path pathLength={1} d="M3.5 13.5 C5.5 15 7.5 17.5 9 20.5 C11.5 13.5 15.5 7 22.5 1.5" />
      </svg>
    </span>
  )
}
