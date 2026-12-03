import { useEffect, useState } from "react"
import { useLocation } from "react-router-dom"
import { supabase } from "@/lib/supabase"
import { getCategory } from "@/config/categories"
import { seedling } from "@/config/seedling"
import { projects } from "@/config/projects"

/**
 * 상단 메뉴 '새 글 점' — 최근 7일 안에 새 글이 올라왔고, 이 기기에서 그 메뉴를 그 뒤로 열어 보지 않았으면 점을 찍는다.
 * 메뉴를 연 시각은 이 브라우저의 localStorage 에만 둔다(서버로 보내지 않음).
 * 키 = 메뉴(또는 하부 섹션)의 주소. match = 지금 주소가 그 메뉴를 '본 것'인지.
 */
const WEEK = 7 * 24 * 60 * 60 * 1000
const SEEN_KEY = "nav-seen-v1"

const SOURCES: { key: string; match: (path: string, search: string) => boolean }[] = [
  { key: "/apps/subject", match: (p) => p.startsWith("/apps/subject") },
  { key: "/apps/work", match: (p) => p.startsWith("/apps/work") },
  { key: seedling.path, match: (p) => p.startsWith(seedling.path) },
  { key: "/practices", match: (p) => p.startsWith("/practices") },
  {
    key: "/training",
    match: (p, s) => p.startsWith("/training") && !p.startsWith("/training/projects") && !s.includes("stage=projects"),
  },
  { key: projects.listPath, match: (p, s) => p.startsWith("/training/projects") || (p === "/training" && s.includes("stage=projects")) },
  { key: "/board/free", match: (p) => p.startsWith("/board/free") },
  { key: "/board/research", match: (p) => p.startsWith("/board/research") },
  { key: "/updates", match: (p) => p.startsWith("/updates") },
]

type Latest = Record<string, number>

function bump(out: Latest, key: string, iso: string) {
  const t = Date.parse(iso)
  if (!out[key] || out[key] < t) out[key] = t
}

/** 메뉴별 최근 7일 최신 글 시각. 앱을 연 동안 한 번만 묻는다. 실패한 곳은 점 없이 둔다. */
async function fetchLatest(): Promise<Latest> {
  const since = new Date(Date.now() - WEEK).toISOString()
  const out: Latest = {}
  const [apps, practices, posts, collab, updates] = await Promise.all([
    supabase.from("apps_catalog").select("created_at, category_ids, is_seedling").eq("status", "published").gte("created_at", since),
    supabase.from("practices_catalog").select("created_at").eq("status", "published").gte("created_at", since),
    supabase.from("posts").select("created_at, boards!inner(slug)").is("deleted_at", null).gte("created_at", since),
    supabase.from("collab_projects").select("created_at").gte("created_at", since),
    supabase.from("site_updates").select("created_at").gte("created_at", since),
  ])
  for (const a of (apps.data ?? []) as { created_at: string; category_ids: string[] | null; is_seedling?: boolean }[]) {
    if (a.is_seedling) {
      bump(out, seedling.path, a.created_at)
      continue
    }
    const types = new Set((a.category_ids ?? []).map((id) => getCategory(id)?.type))
    if (types.has("work")) bump(out, "/apps/work", a.created_at)
    if (types.has("subject")) bump(out, "/apps/subject", a.created_at)
  }
  for (const r of practices.data ?? []) bump(out, "/practices", r.created_at)
  for (const r of (posts.data ?? []) as unknown as { created_at: string; boards: { slug: string } }[]) {
    const slug = r.boards?.slug
    if (slug === "training") bump(out, "/training", r.created_at)
    else if (slug === "free" || slug === "research") bump(out, `/board/${slug}`, r.created_at)
  }
  for (const r of collab.data ?? []) bump(out, projects.listPath, r.created_at)
  for (const r of updates.data ?? []) bump(out, "/updates", r.created_at)
  return out
}

let latestPromise: Promise<Latest> | null = null

function readSeen(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}")
  } catch {
    return {}
  }
}

/** 새 글 점이 필요한 메뉴 주소 모음. 지금 연 메뉴는 '본 것'으로 기록해 점을 지운다. */
export function useNavNews(): Set<string> {
  const { pathname, search } = useLocation()
  const [latest, setLatest] = useState<Latest>({})
  const [seen, setSeen] = useState(readSeen)

  useEffect(() => {
    latestPromise ??= fetchLatest().catch(() => ({}))
    let alive = true
    latestPromise.then((l) => alive && setLatest(l))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const hits = SOURCES.filter((s) => s.match(pathname, search))
    if (!hits.length) return
    const next = { ...readSeen() }
    for (const h of hits) next[h.key] = Date.now()
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(next))
    } catch {
      /* 저장할 수 없는 브라우저면 점만 계속 보인다 */
    }
    setSeen(next)
  }, [pathname, search])

  const now = Date.now()
  return new Set(
    Object.entries(latest)
      .filter(([key, t]) => now - t < WEEK && !(seen[key] >= t))
      .map(([key]) => key),
  )
}
