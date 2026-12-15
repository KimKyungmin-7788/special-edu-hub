import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Loader2, X } from "lucide-react"
import { getCategory } from "@/config/categories"
import { AppThumbnail } from "@/components/app/AppThumbnail"
import { StandardsFinderModal } from "@/components/app/StandardsFinderModal"
import { chipClass } from "@/components/form/FormParts"
import { PenCheck } from "@/components/ui/PenCheck"
import { getAllApps, updateApp, type App } from "@/lib/apps"
import {
  ACHIEVEMENT_CODES_MAX,
  loadStandardsLite,
  searchStandards,
  type StandardLite,
  type Strength,
} from "@/lib/standards"
import { cn } from "@/lib/utils"

/**
 * 관리자 "성취기준 채우기" — 성취기준 코드가 비어 있는 공개 앱에 운영진이 코드를 붙인다.
 * 앱 제목·한줄 소개·설명으로 브라우저 안에서 추천하고(searchStandards), 운영진은 체크해서 저장만 한다.
 * 글에 이미 적힌 코드([6국어03-01] 꼴)는 따로 먼저 보여 준다.
 * 저장은 updateApp(achievement_codes 만) — RLS(apps_update_owner_or_admin: 본인 또는 운영진)가 강제한다.
 */

type Filter = "empty" | "filled" | "all"
const FILTERS: { value: Filter; label: string }[] = [
  { value: "empty", label: "비어 있는 앱" },
  { value: "filled", label: "채운 앱" },
  { value: "all", label: "전체" },
]

/** 교과와 거리가 먼 분류 — 이 분류만 가진 앱은 기본으로 숨긴다 */
const NON_CURRICULUM = new Set(["work", "automation", "class"])

/** 누리집 교과 분류 → 추천할 성취기준 교과. null = 교과를 좁히지 않는다 */
const SUBJECTS_BY_CATEGORY: Record<string, string[] | null> = {
  korean: ["국어"],
  math: ["수학"],
  "social-science": ["사회", "과학", "바른 생활", "슬기로운 생활"],
  arts: ["음악", "미술", "체육", "즐거운 생활"],
  career: ["진로와 직업", "실과", "정보통신활용"],
}

const STRENGTH_CLASS: Record<Strength, string> = {
  강함: "bg-brand-soft text-primary",
  보통: "bg-muted text-foreground",
  약함: "bg-muted text-muted-foreground",
}

const CODE_RE = /\[[0-9]{1,2}[가-힣]+[0-9]{2}-[0-9]{2}\]/g

function rootCategoryIds(app: App): string[] {
  return [...new Set(app.categoryIds.map((id) => getCategory(id)?.parentId ?? id))]
}

function subjectsFor(app: App): string[] | null {
  const out = new Set<string>()
  for (const id of rootCategoryIds(app)) {
    if (NON_CURRICULUM.has(id)) continue
    const list = SUBJECTS_BY_CATEGORY[id]
    if (!list) return null
    list.forEach((s) => out.add(s))
  }
  return out.size ? [...out] : null
}

function isCurriculumApp(app: App): boolean {
  const ids = rootCategoryIds(app)
  return ids.length === 0 || ids.some((id) => !NON_CURRICULUM.has(id))
}

/** 설명 글에서 태그·주소·마크다운 기호를 걷어 검색용 글로 만든다 */
function plainText(...parts: string[]): string {
  return parts
    .join(" ")
    .replace(/<[^>]+>/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[#*_>`~|[\]()!-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 800)
}

type Suggestion = { standard: StandardLite; strength: Strength | null; fromText: boolean }

export function AdminStandardsFill() {
  const [apps, setApps] = useState<App[] | null>(null)
  const [lite, setLite] = useState<Map<string, StandardLite> | null>(null)
  // 불러올 때 비어 있던 앱 — 저장해도 "비어 있는 앱" 목록에서 바로 사라지지 않게 처음 상태로 거른다
  const [initiallyEmpty, setInitiallyEmpty] = useState<Set<string>>(new Set())
  const [filter, setFilter] = useState<Filter>("empty")
  const [showWork, setShowWork] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([getAllApps(), loadStandardsLite()]).then(([list, map]) => {
      if (!active) return
      const published = list.filter((a) => a.status === "published" && a.reviewStatus === "approved")
      setApps(published)
      setLite(map)
      setInitiallyEmpty(new Set(published.filter((a) => a.achievementCodes.length === 0).map((a) => a.id)))
    })
    return () => {
      active = false
    }
  }, [])

  const shown = useMemo(() => {
    if (!apps) return []
    return apps.filter((a) => {
      if (!showWork && !isCurriculumApp(a)) return false
      if (filter === "empty") return initiallyEmpty.has(a.id)
      if (filter === "filled") return a.achievementCodes.length > 0
      return true
    })
  }, [apps, filter, showWork, initiallyEmpty])

  if (apps === null || lite === null) {
    return <p className="mt-2 text-sm text-muted-foreground">불러오는 중…</p>
  }

  const curriculum = apps.filter(isCurriculumApp)
  const filled = curriculum.filter((a) => a.achievementCodes.length > 0).length

  function saved(updated: App) {
    setApps((list) => list?.map((a) => (a.id === updated.id ? updated : a)) ?? null)
  }

  function openNext(fromId: string) {
    const i = shown.findIndex((a) => a.id === fromId)
    const next = shown.slice(i + 1).find((a) => a.achievementCodes.length === 0) ?? null
    setOpenId(next?.id ?? null)
    if (next) {
      requestAnimationFrame(() =>
        document.getElementById(`fill-${next.id}`)?.scrollIntoView({ block: "start", behavior: "smooth" }),
      )
    }
  }

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground">
        교과 앱 <span className="tabular-nums">{curriculum.length}</span>개 중{" "}
        <span className="font-semibold text-foreground tabular-nums">{filled}</span>개에 성취기준이 있습니다.
      </p>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            className={cn(chipClass(filter === f.value), "whitespace-nowrap")}
          >
            {f.label}
          </button>
        ))}
        <button
          type="button"
          role="checkbox"
          aria-checked={showWork}
          onClick={() => setShowWork((v) => !v)}
          className="ml-1 flex items-center gap-1.5 whitespace-nowrap text-sm text-muted-foreground"
        >
          <PenCheck on={showWork} className="size-5" />
          업무혁신·학급경영 앱도 보기
        </button>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          해당하는 앱이 없습니다.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {shown.map((app) => {
            const open = openId === app.id
            const tags = rootCategoryIds(app)
              .map((id) => getCategory(id)?.shortName ?? getCategory(id)?.name)
              .filter(Boolean)
              .slice(0, 3) as string[]
            return (
              <li key={app.id} id={`fill-${app.id}`} className="scroll-mt-24">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : app.id)}
                  className={cn("flex w-full items-center gap-3 p-3 text-left hover:bg-accent", open && "bg-accent")}
                >
                  <span className="relative aspect-video w-20 shrink-0 overflow-hidden rounded border border-border bg-surface">
                    <AppThumbnail app={app} iconClassName="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{app.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{tags.join(" · ")}</span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs",
                      app.achievementCodes.length
                        ? "bg-brand-soft font-semibold text-primary"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {app.achievementCodes.length ? `${app.achievementCodes.length}개` : "비어 있음"}
                  </span>
                </button>
                {open && (
                  <FillPanel
                    key={app.id}
                    app={app}
                    lite={lite}
                    onSaved={saved}
                    onNext={() => openNext(app.id)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

function FillPanel({
  app,
  lite,
  onSaved,
  onNext,
}: {
  app: App
  lite: Map<string, StandardLite>
  onSaved: (app: App) => void
  onNext: () => void
}) {
  const [checked, setChecked] = useState<string[]>(app.achievementCodes)
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null)
  const [finderOpen, setFinderOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [savedOnce, setSavedOnce] = useState(false)

  useEffect(() => {
    let active = true
    const body = plainText(app.summary, app.achievementStandards, app.educationalIntent, app.useCase, app.description)
    const written = [...new Set(plainTextCodes(app))].filter((c) => lite.has(c))
    searchStandards({ topic: app.title, app: body }, { subjects: subjectsFor(app), limit: 8, perSubject: 4 })
      .then((res) => res.results)
      .catch(() => [])
      .then((results) => {
        if (!active) return
        const list: Suggestion[] = written.map((c) => ({ standard: lite.get(c)!, strength: null, fromText: true }))
        for (const r of results) {
          if (written.includes(r.standard.code)) continue
          const s = lite.get(r.standard.code)
          if (s) list.push({ standard: s, strength: r.strength, fromText: false })
        }
        setSuggestions(list)
      })
    return () => {
      active = false
    }
  }, [app, lite])

  const suggestedCodes = new Set(suggestions?.map((s) => s.standard.code))
  const extra = checked.filter((c) => !suggestedCodes.has(c))
  const dirty = checked.join(",") !== app.achievementCodes.join(",")

  function toggle(code: string) {
    setSavedOnce(false)
    setChecked((list) =>
      list.includes(code)
        ? list.filter((c) => c !== code)
        : list.length >= ACHIEVEMENT_CODES_MAX
          ? list
          : [...list, code],
    )
  }

  async function save(next: boolean) {
    setError("")
    setBusy(true)
    try {
      const updated = await updateApp(app.id, { achievementCodes: checked })
      onSaved(updated)
      setSavedOnce(true)
      if (next) onNext()
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장에 실패했습니다.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="border-t border-border bg-card px-3 pb-4 pt-3 sm:px-4">
      {app.summary && <p className="mb-3 text-sm text-muted-foreground">{app.summary}</p>}

      {extra.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {extra.map((c) => (
            <span
              key={c}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-brand-soft py-0.5 pl-2.5 pr-1 font-mono text-xs font-semibold text-primary"
            >
              {c}
              <button type="button" onClick={() => toggle(c)} aria-label={`${c} 빼기`} className="rounded-full p-0.5 hover:bg-card">
                <X className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {suggestions === null ? (
        <p className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> 추천을 찾는 중…
        </p>
      ) : suggestions.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">추천할 성취기준을 찾지 못했습니다.</p>
      ) : (
        <ul className="space-y-1">
          {suggestions.map(({ standard: s, strength, fromText }) => {
            const on = checked.includes(s.code)
            return (
              <li key={s.code}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(s.code)}
                  className={cn("flex w-full items-start gap-2.5 rounded-md p-2 text-left hover:bg-accent", on && "bg-accent")}
                >
                  <PenCheck on={on} className="mt-0.5 size-5" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="whitespace-nowrap font-mono text-sm font-semibold">{s.code}</span>
                      <span className="whitespace-nowrap text-xs text-muted-foreground">
                        {s.school_level} {s.subject} · {s.domain}
                      </span>
                      <span
                        className={cn(
                          "whitespace-nowrap rounded px-1.5 py-0.5 text-xs",
                          fromText ? "bg-brand-soft font-semibold text-primary" : STRENGTH_CLASS[strength ?? "약함"],
                        )}
                      >
                        {fromText ? "글에 적힌 코드" : strength}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-sm">{s.text}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFinderOpen(true)}
          className="whitespace-nowrap rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent"
        >
          직접 찾기
        </button>
        <Link
          to={`/app/${app.id}`}
          target="_blank"
          rel="noopener"
          className="whitespace-nowrap px-1 text-sm text-muted-foreground underline-offset-2 hover:underline"
        >
          앱 상세
        </Link>
        <span className="ml-auto flex items-center gap-2">
          {savedOnce && !dirty && <span className="whitespace-nowrap text-sm text-primary">저장했습니다</span>}
          <button
            type="button"
            onClick={onNext}
            className="whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent"
          >
            건너뛰기
          </button>
          <button
            type="button"
            disabled={busy || !dirty}
            onClick={() => save(true)}
            className="whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40"
          >
            {busy ? "저장 중…" : "저장하고 다음"}
          </button>
        </span>
      </div>

      <StandardsFinderModal
        open={finderOpen}
        onClose={() => setFinderOpen(false)}
        initialApp={app.summary || app.title}
        selected={checked}
        onConfirm={(codes) => {
          setSavedOnce(false)
          setChecked(codes)
          setFinderOpen(false)
        }}
      />
    </div>
  )
}

function plainTextCodes(app: App): string[] {
  return `${app.achievementStandards} ${app.description} ${app.useCase}`.match(CODE_RE) ?? []
}

