import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import type { StandardLite } from "@/lib/standards"
import { cn } from "@/lib/utils"

/** 지도 열: 학교급 + 학년군 */
const COLUMNS: { level: string; band: string; label: string }[] = [
  { level: "초등학교", band: "1~2학년", label: "초 1~2" },
  { level: "초등학교", band: "3~4학년", label: "초 3~4" },
  { level: "초등학교", band: "5~6학년", label: "초 5~6" },
  { level: "중학교", band: "1~3학년", label: "중 1~3" },
  { level: "고등학교", band: "1~3학년", label: "고 1~3" },
]

const SUBJECTS = [
  "국어", "수학", "사회", "과학", "바른 생활", "슬기로운 생활", "즐거운 생활",
  "체육", "음악", "미술", "실과", "진로와 직업", "정보통신활용", "생활영어", "보건",
]

/** 성취기준 교과 → 자료 등록 분류(/write/:categoryId) */
const WRITE_CATEGORY: Record<string, string> = {
  국어: "korean",
  수학: "math",
  사회: "social-science",
  과학: "social-science",
  "바른 생활": "social-science",
  "슬기로운 생활": "social-science",
  "즐거운 생활": "arts",
  체육: "arts",
  음악: "arts",
  미술: "arts",
  실과: "career",
  "진로와 직업": "career",
  정보통신활용: "career",
  생활영어: "creative",
  보건: "life",
}

const LEGEND = [
  { cls: "bg-muted text-muted-foreground", label: "자료 없음" },
  { cls: "bg-brand-soft", label: "20% 미만" },
  { cls: "bg-brand-muted", label: "20~40%" },
  { cls: "bg-brand-line", label: "40% 이상" },
]

function cellClass(total: number, filled: number) {
  if (!filled) return "bg-muted text-muted-foreground ring-1 ring-inset ring-border"
  const r = filled / total
  if (r < 0.2) return "bg-brand-soft text-brand-muted-foreground"
  if (r < 0.4) return "bg-brand-muted text-brand-muted-foreground"
  return "bg-brand-line text-brand-muted-foreground font-semibold"
}

const key = (level: string, subject: string, band: string) => `${level}|${subject}|${band}`

/**
 * 빈칸 지도 — 교과 × 학년군 칸마다 '자료 있는 성취기준 / 전체'를 색 진하기로 보여 주고,
 * 칸을 누르면 아직 자료가 없는 성취기준과 '이 성취기준으로 자료 올리기'를 보여 준다.
 * 인증 교사·운영진에게만 보인다(StandardsBrowse 에서 거른다).
 */
export function StandardsGapMap({
  standards,
  hasLinked,
}: {
  standards: StandardLite[]
  hasLinked: (code: string) => boolean
}) {
  const cells = useMemo(() => {
    const m = new Map<string, StandardLite[]>()
    for (const s of standards) {
      const k = key(s.school_level, s.subject, s.grade_band)
      const list = m.get(k)
      if (list) list.push(s)
      else m.set(k, [s])
    }
    return m
  }, [standards])

  const filledTotal = standards.filter((s) => hasLinked(s.code)).length
  // 처음에는 가장 큰 빈칸을 펼쳐 둔다
  const [selected, setSelected] = useState(() => {
    let best = ""
    let most = -1
    for (const [k, list] of cells) {
      const empty = list.filter((s) => !hasLinked(s.code)).length
      if (empty > most) [best, most] = [k, empty]
    }
    return best
  })

  const sel = cells.get(selected) ?? []
  const empties = sel.filter((s) => !hasLinked(s.code))
  const [selLevel, selSubject, selBand] = selected.split("|")

  return (
    <div className="mt-5">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="whitespace-nowrap text-sm">
          {standards.length}개 중{" "}
          <span className="font-semibold text-foreground tabular-nums">{filledTotal}개</span>에 자료 있음
        </span>
        {LEGEND.map((l) => (
          <span key={l.label} className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
            <span className={cn("size-3 rounded-sm border border-border", l.cls)} aria-hidden />
            {l.label}
          </span>
        ))}
        <span className="whitespace-nowrap">칸의 숫자: 자료 있음 / 전체</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] table-fixed border-separate border-spacing-1 text-sm">
          <colgroup>
            <col className="w-24 sm:w-28" />
            {COLUMNS.map((c) => (
              <col key={c.label} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th />
              {COLUMNS.map((c) => (
                <th key={c.label} scope="col" className="whitespace-nowrap py-1 text-xs font-medium text-muted-foreground">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SUBJECTS.map((subject) => (
              <tr key={subject}>
                <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-background pr-2 text-left font-normal">
                  {subject}
                </th>
                {COLUMNS.map((c) => {
                  const k = key(c.level, subject, c.band)
                  const list = cells.get(k)
                  if (!list) {
                    return (
                      <td key={c.label} className="text-center text-muted-foreground" aria-label="해당 없음">
                        -
                      </td>
                    )
                  }
                  const filled = list.filter((s) => hasLinked(s.code)).length
                  return (
                    <td key={c.label}>
                      <button
                        type="button"
                        aria-pressed={k === selected}
                        aria-label={`${c.level} ${subject} ${c.band}: ${list.length}개 중 ${filled}개 자료 있음`}
                        onClick={() => setSelected(k)}
                        className={cn(
                          "w-full whitespace-nowrap rounded-md py-1.5 text-center tabular-nums transition-shadow",
                          cellClass(list.length, filled),
                          k === selected ? "ring-2 ring-primary ring-inset" : "hover:ring-1 hover:ring-primary/50 hover:ring-inset",
                        )}
                      >
                        {filled} / {list.length}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="mt-5 rounded-xl border border-border p-4 sm:p-5">
          <div className="mb-2 flex flex-wrap items-baseline gap-x-2">
            <h2 className="text-base font-semibold">
              {selLevel} {selSubject} {selBand}
            </h2>
            <span className="whitespace-nowrap text-sm text-muted-foreground">빈 성취기준 {empties.length}개</span>
          </div>
          {empties.length === 0 ? (
            <p className="border-t border-border pt-3 text-sm text-muted-foreground">이 칸의 성취기준에는 모두 자료가 있습니다.</p>
          ) : (
            <ul>
              {empties.map((s) => (
                <li key={s.code} className="flex flex-wrap items-start gap-x-3 gap-y-2 border-t border-border py-3 sm:flex-nowrap">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-sm">
                      <span className="whitespace-nowrap font-mono font-semibold">{s.code}</span>
                      <span className="whitespace-nowrap text-muted-foreground">{s.domain}</span>
                    </div>
                    <p className="mt-0.5 text-sm">{s.text}</p>
                  </div>
                  <Link
                    to={`/write/${WRITE_CATEGORY[s.subject] ?? "life"}?code=${encodeURIComponent(s.code)}`}
                    className="ml-auto shrink-0 whitespace-nowrap rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-accent sm:ml-0"
                  >
                    이 성취기준으로 자료 올리기
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
