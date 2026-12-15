import { Fragment, useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Search } from "lucide-react"
import { SubjectSidebar } from "@/components/app/SubjectSidebar"
import { StandardsGapMap } from "@/components/app/StandardsGapMap"
import { AppCardList } from "@/components/home/AppCardList"
import { PracticeCard } from "@/components/practice/PracticeCard"
import { PenCheck } from "@/components/ui/PenCheck"
import { getApps, type App } from "@/lib/apps"
import { useAuth } from "@/lib/auth"
import { getPractices, type Practice } from "@/lib/practices"
import {
  loadStandardsLite,
  searchStandards,
  type SchoolLevel,
  type StandardLite,
} from "@/lib/standards"
import { CONTAINER } from "@/config/layout"
import { cn } from "@/lib/utils"
import { usePageTitle } from "@/lib/usePageTitle"

const LEVELS: SchoolLevel[] = ["초등학교", "중학교", "고등학교"]

type Linked = { apps: App[]; practices: Practice[] }
const EMPTY: Linked = { apps: [], practices: [] }

/**
 * 성취기준으로 찾기 — 학교급 → 교과 → 영역으로 좁혀 성취기준마다 연결된 학습자료·수업 사례를 보여 준다.
 * 상태는 주소 쿼리(level·subject·domain·code·q)에 둔다 → 상세 화면의 성취기준 꼬리표에서 ?code= 로 바로 들어온다.
 * 연결은 apps.achievement_codes 와 사례 plan.standards 에서 브라우저가 직접 센다(자료 수가 적어 전부 불러온다).
 */
export function StandardsBrowse() {
  usePageTitle("성취기준으로 찾기")
  const [params, setParams] = useSearchParams()
  const { profile, isStaff } = useAuth()
  // 빈칸 지도는 인증 교사·운영진에게만(화면 안내용, 담긴 숫자는 공개 자료에서 센 것)
  const canSeeMap = Boolean(profile?.isTeacherVerified) || isStaff
  const showMap = canSeeMap && params.get("view") === "map"
  const [standards, setStandards] = useState<StandardLite[] | null>(null)
  const [apps, setApps] = useState<App[]>([])
  const [practices, setPractices] = useState<Practice[]>([])
  const [failed, setFailed] = useState(false)
  const [linkReady, setLinkReady] = useState(false)

  useEffect(() => {
    let alive = true
    loadStandardsLite()
      .then((m) => alive && setStandards([...m.values()]))
      .catch(() => alive && setFailed(true))
    Promise.all([getApps(), getPractices()]).then(([a, p]) => {
      if (!alive) return
      setApps(a)
      setPractices(p)
      setLinkReady(true)
    })
    return () => {
      alive = false
    }
  }, [])

  // 성취기준 코드 → 연결된 자료
  const linked = useMemo(() => {
    const map = new Map<string, Linked>()
    const at = (code: string) => {
      let v = map.get(code)
      if (!v) map.set(code, (v = { apps: [], practices: [] }))
      return v
    }
    for (const a of apps) for (const c of a.achievementCodes) at(c).apps.push(a)
    for (const p of practices) for (const c of p.plan?.standards ?? []) at(c).practices.push(p)
    return map
  }, [apps, practices])

  const byCode = useMemo(() => new Map((standards ?? []).map((s) => [s.code, s])), [standards])

  // 주소 → 현재 선택. ?code= 만 있으면 그 성취기준의 학교급·교과·영역을 따른다.
  const code = params.get("code") ?? ""
  const fromCode = byCode.get(code)
  const level = (LEVELS as string[]).includes(params.get("level") ?? "")
    ? (params.get("level") as SchoolLevel)
    : fromCode?.school_level ?? "초등학교"
  const subjects = useMemo(
    () => unique((standards ?? []).filter((s) => s.school_level === level).map((s) => s.subject)),
    [standards, level],
  )
  const subject = subjects.includes(params.get("subject") ?? "")
    ? params.get("subject")!
    : fromCode && fromCode.school_level === level
      ? fromCode.subject
      : subjects[0] ?? ""
  const inSubject = useMemo(
    () => (standards ?? []).filter((s) => s.school_level === level && s.subject === subject),
    [standards, level, subject],
  )
  const domains = useMemo(() => unique(inSubject.map((s) => s.domain)), [inSubject])
  const domain = domains.includes(params.get("domain") ?? "")
    ? params.get("domain")!
    : fromCode && fromCode.subject === subject && fromCode.school_level === level
      ? fromCode.domain
      : domains[0] ?? ""
  const q = params.get("q") ?? ""
  const [query, setQuery] = useState(q)
  const [onlyLinked, setOnlyLinked] = useState(false)

  // 낱말 검색 결과(현재 학교급 안에서)
  const [found, setFound] = useState<StandardLite[] | null>(null)
  useEffect(() => {
    if (!q.trim()) {
      setFound(null)
      return
    }
    let alive = true
    searchStandards(q, { schoolLevels: [level], limit: 30 })
      .then((r) => alive && setFound(r.results.map((x) => x.standard)))
      .catch(() => alive && setFound([]))
    return () => {
      alive = false
    }
  }, [q, level])

  function update(next: Record<string, string | null>) {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    setParams(p, { replace: true })
  }

  const countOf = (c: string) => linked.get(c) ?? EMPTY
  const rows = (found ?? inSubject.filter((s) => s.domain === domain)).filter(
    (s) => !onlyLinked || countOf(s.code).apps.length + countOf(s.code).practices.length > 0,
  )

  // 처음 ?code= 로 들어오면 그 줄로 스크롤
  const scrolled = useRef(false)
  useEffect(() => {
    if (scrolled.current || !code || !standards) return
    scrolled.current = true
    requestAnimationFrame(() =>
      document.getElementById(rowId(code))?.scrollIntoView({ block: "center" }),
    )
  }, [code, standards])

  return (
    <div className={`${CONTAINER} py-8`}>
      <div className="flex flex-col gap-8 lg:flex-row">
        <SubjectSidebar />

        <section className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">성취기준으로 찾기</h1>
            {canSeeMap && (
              <div className="flex gap-1" role="group" aria-label="보기">
                {[
                  { v: null, label: "목록" },
                  { v: "map", label: "빈칸 지도" },
                ].map((o) => {
                  const on = (o.v === "map") === showMap
                  return (
                    <button
                      key={o.label}
                      type="button"
                      aria-pressed={on}
                      onClick={() => update({ view: o.v })}
                      className={cn(
                        "shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-sm transition-colors",
                        on
                          ? "border-foreground bg-accent font-semibold text-accent-foreground"
                          : "border-border text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                    >
                      {o.label}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {showMap ? (
            standards && linkReady ? (
              <StandardsGapMap
                standards={standards}
                hasLinked={(c) => countOf(c).apps.length + countOf(c).practices.length > 0}
              />
            ) : (
              <p className="py-10 text-sm text-muted-foreground">불러오는 중…</p>
            )
          ) : (
          <>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="flex gap-1" role="group" aria-label="학교급">
              {LEVELS.map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={l === level}
                  onClick={() => update({ level: l, subject: null, domain: null, code: null })}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-md border px-3 py-1.5 text-sm transition-colors",
                    l === level
                      ? "border-primary bg-brand-soft font-medium text-primary"
                      : "border-border text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  {l}
                </button>
              ))}
            </div>
            <form
              className="relative min-w-56 flex-1"
              onSubmit={(e) => {
                e.preventDefault()
                update({ q: query.trim() || null, code: null })
              }}
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  if (!e.target.value) update({ q: null })
                }}
                placeholder="낱말로 찾기 (예: 획순, 돈 계산)"
                aria-label="성취기준 낱말로 찾기"
                className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </form>
          </div>

          {!found && (
              <div className="mt-4 flex flex-wrap gap-2">
                {subjects.map((s) => (
                  <Chip key={s} active={s === subject} onClick={() => update({ level, subject: s, domain: null, code: null })}>
                    {s}
                  </Chip>
                ))}
              </div>
          )}

          <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-3">
            {found ? (
              <p className="text-sm text-muted-foreground">
                ‘{q}’ 찾은 성취기준 {found.length}개
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {domains.map((d) => (
                  <Chip key={d} active={d === domain} onClick={() => update({ level, subject, domain: d, code: null })}>
                    {d}
                  </Chip>
                ))}
              </div>
            )}
            <button
              type="button"
              role="checkbox"
              aria-checked={onlyLinked}
              onClick={() => setOnlyLinked((v) => !v)}
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm text-muted-foreground"
            >
              <PenCheck on={onlyLinked} className="size-5" />
              자료 있는 것만
            </button>
          </div>

          {failed ? (
            <p className="py-10 text-sm text-destructive">성취기준을 불러오지 못했습니다. 새로고침해 주세요.</p>
          ) : !standards ? (
            <p className="py-10 text-sm text-muted-foreground">불러오는 중…</p>
          ) : rows.length === 0 ? (
            <p className="py-10 text-sm text-muted-foreground">
              {found ? "찾은 성취기준이 없습니다." : "자료가 연결된 성취기준이 아직 없습니다."}
            </p>
          ) : (
            <ul className="overflow-hidden rounded-xl border border-border">
              {rows.map((s, i) => {
                const head = found ? `${s.subject} · ${s.grade_band}` : s.grade_band
                const prevHead = i > 0 ? (found ? `${rows[i - 1].subject} · ${rows[i - 1].grade_band}` : rows[i - 1].grade_band) : null
                const open = s.code === code
                const c = countOf(s.code)
                return (
                  <Fragment key={s.code}>
                    {head !== prevHead && (
                      <li className={cn("px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground", i > 0 && "border-t border-border")}>
                        {head}
                      </li>
                    )}
                    <li id={rowId(s.code)} className="border-t border-border">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => update(found ? { code: open ? null : s.code } : { level, subject, domain, code: open ? null : s.code })}
                        className={cn(
                          "flex w-full flex-wrap items-start gap-x-3 gap-y-1 px-4 py-3 text-left transition-colors sm:flex-nowrap",
                          open ? "bg-brand-soft" : "hover:bg-accent",
                        )}
                      >
                        <span className="shrink-0 whitespace-nowrap pt-0.5 font-mono text-xs font-semibold">{s.code}</span>
                        <span className="order-last min-w-0 basis-full text-[15px] leading-relaxed sm:order-none sm:flex-1 sm:basis-auto">{s.text}</span>
                        <span className="ml-auto sm:ml-0">
                          <CountBadge apps={c.apps.length} practices={c.practices.length} />
                        </span>
                      </button>
                      {open && (
                        <div className="border-t border-border bg-background px-4 pt-4 pb-5">
                          <LinkedPanel standard={s} linked={c} all={inSubjectOf(standards, s)} countOf={countOf} />
                        </div>
                      )}
                    </li>
                  </Fragment>
                )
              })}
            </ul>
          )}
          </>
          )}
        </section>
      </div>
    </div>
  )
}

/** 펼친 성취기준의 자료. 없으면 같은 영역 → 같은 교과 자료를 대신 보여 준다. */
function LinkedPanel({
  standard,
  linked,
  all,
  countOf,
}: {
  standard: StandardLite
  linked: Linked
  all: StandardLite[]
  countOf: (code: string) => Linked
}) {
  let shown = linked
  let label: string | null = null
  if (linked.apps.length + linked.practices.length === 0) {
    for (const [name, list] of [
      [`같은 영역(${standard.domain})의 다른 자료`, all.filter((s) => s.domain === standard.domain)],
      [`같은 교과(${standard.subject})의 다른 자료`, all],
    ] as const) {
      const merged = mergeLinked(list.map((s) => countOf(s.code)))
      if (merged.apps.length + merged.practices.length > 0) {
        shown = merged
        label = name
        break
      }
    }
    if (!label) return <p className="text-sm text-muted-foreground">아직 연결된 자료가 없습니다.</p>
  }
  return (
    <>
      {label && <p className="mb-3 text-sm text-muted-foreground">{label}</p>}
      {shown.apps.length > 0 && <AppCardList apps={shown.apps} columns={3} bookmarkable />}
      {shown.practices.length > 0 && (
        <ul className={cn("grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3", shown.apps.length > 0 && "mt-5")}>
          {shown.practices.map((p) => (
            <li key={p.id}>
              <PracticeCard practice={p} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function CountBadge({ apps, practices }: { apps: number; practices: number }) {
  const parts = [apps && `앱 ${apps}`, practices && `사례 ${practices}`].filter(Boolean)
  return (
    <span
      className={cn(
        "shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs",
        parts.length ? "bg-brand-muted font-medium text-brand-muted-foreground" : "bg-muted text-muted-foreground",
      )}
    >
      {parts.length ? parts.join(" · ") : "자료 없음"}
    </span>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-sm transition-colors",
        active
          ? "border-primary bg-brand-soft font-medium text-primary"
          : "border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground",
      )}
    >
      {children}
    </button>
  )
}

function unique<T>(list: T[]): T[] {
  return [...new Set(list)]
}

function rowId(code: string) {
  return `std-${code.replace(/[^0-9A-Za-z가-힣-]/g, "")}`
}

function inSubjectOf(all: StandardLite[], s: StandardLite) {
  return all.filter((x) => x.school_level === s.school_level && x.subject === s.subject)
}

/** 여러 성취기준의 자료를 겹치지 않게 합친다(순서 유지). */
function mergeLinked(list: Linked[]): Linked {
  const apps = new Map<string, App>()
  const practices = new Map<string, Practice>()
  for (const l of list) {
    l.apps.forEach((a) => apps.set(a.id, a))
    l.practices.forEach((p) => practices.set(p.id, p))
  }
  return { apps: [...apps.values()], practices: [...practices.values()] }
}
