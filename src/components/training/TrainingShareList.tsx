import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { ArrowDown, ArrowRight, BookOpen, FileText, Heart, LayoutGrid, Link2, List, Plus, MessageSquare, PenLine, Pin, PlayCircle, Presentation, Search, type LucideIcon } from "lucide-react"
import { isTrainingStage, setupMaterial, soonLabel, training, type TrainingCourse, type TrainingPage } from "@/config/training"
import { useAuth } from "@/lib/auth"
import { projects } from "@/config/projects"
import { countActive } from "@/lib/projects"
import { ProjectCatalogue } from "@/components/projects/ProjectList"
import { usePageTitle } from "@/lib/usePageTitle"
import { BOARD_PAGE_SIZE, boardError, boardPostPath, getBoardPosts, TRAINING_LINK_KINDS, type BoardPost, type TrainingLinkKind } from "@/lib/board"
import { ProfileTrigger } from "@/components/profile/ProfileTrigger"
import { relativeTime } from "@/lib/time"
import { cn } from "@/lib/utils"
import { avatarTone, AVATAR_PHOTO } from "@/lib/avatarTone"
import { getTalkCounts } from "@/lib/trainingTalks"
import { getTrainingStats } from "@/lib/trainingStats"
import { PostDetail, TrainingDetail } from "@/components/training/TrainingDetail"

const KIND_ICON: Record<TrainingLinkKind, LucideIcon> = { slides: Presentation, video: PlayCircle, file: FileText, link: Link2 }

function postKinds(post: BoardPost) {
  const kinds = new Set((post.links ?? []).map((l) => l.kind))
  return TRAINING_LINK_KINDS.filter((k) => kinds.has(k.kind))
}

/** 단계·형식·검색·페이지를 URL에 남겨 새로고침과 뒤로 가기에서도 목록을 복원한다. */
export function TrainingShareList() {
  const { user } = useAuth()
  usePageTitle(training.title)
  const [params, setParams] = useSearchParams()
  const rawStage = params.get("stage")
  const stage = rawStage === "all" || rawStage === "projects" || isTrainingStage(rawStage) ? rawStage : "all"
  const kind = TRAINING_LINK_KINDS.find((k) => k.kind === params.get("kind"))?.kind
  const search = params.get("q") ?? ""
  const listView = params.get("view") === "list"
  const rawPage = Number(params.get("page") ?? 1)
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 && rawPage <= 100000 ? rawPage : 1
  const [draft, setDraft] = useState(search)
  const [result, setResult] = useState<{ posts: BoardPost[]; count: number } | null>(null)
  const [error, setError] = useState("")
  const [retry, setRetry] = useState(0)
  const [active, setActive] = useState<{ recruiting: number; working: number } | null>(null)
  useEffect(() => { setDraft(search) }, [search])
  useEffect(() => { countActive().then(setActive).catch(() => setActive(null)) }, [])
  useEffect(() => {
    let active = true
    setResult(null)
    setError("")
    if (stage === "projects") return
    getBoardPosts(search, page, "training", { stage: isTrainingStage(stage) ? stage : undefined, kind })
      .then((data) => { if (active) setResult(data) })
      .catch((e) => { if (active) setError(boardError(e)) })
    return () => { active = false }
  }, [stage, kind, search, page, user?.id, retry])
  function change(values: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    next.delete("page")
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next)
  }
  const fixed = training.courses.filter((c) => stage === "all" || c.slug === stage)
    .flatMap((c) => c.pages.map((p) => ({ course: c, page: p })))
    .filter(({ page: p }) => (!kind || kind === (p.slug === "survey" ? "link" : "slides")) && p.label.includes(search.trim()))
  const activeFixed = fixed.filter(({ page: p }) => p.status === "active")
  const upcoming = fixed.filter(({ page: p }) => p.status === "soon")
  const pages = Math.max(1, Math.ceil((result?.count ?? 0) / BOARD_PAGE_SIZE))
  // 카드 보기 첫 쪽에서 거르기·검색이 없으면 단계별 줄로 커리큘럼 순서를 보여 준다(2026-12-14 시안 A)
  const grouped = !listView && page === 1 && !kind && !search.trim()
  const writeTo = `${training.share.path}/write${isTrainingStage(stage) ? `?stage=${stage}` : ""}`
  return <div>
    <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-3xl font-bold tracking-tight">{training.title}</h1><p className="mt-2 text-sm text-muted-foreground">{training.description}</p></div>
      <div className="flex flex-wrap items-center gap-3 sm:gap-5">
      <Link to={`${training.basePath}/guide`} className="py-3 text-sm font-semibold text-primary underline-offset-4 hover:underline">{training.guideLabel}</Link>
      {stage === "projects"
        ? <Link to={`${projects.path}/write`} className="inline-flex items-center gap-2 rounded-lg bg-cta px-5 py-3 text-sm font-semibold whitespace-nowrap text-cta-foreground"><Plus className="size-4" aria-hidden />{projects.ctaLabel}</Link>
        : <Link to={writeTo} className="inline-flex items-center gap-2 rounded-lg bg-cta px-5 py-3 text-sm font-semibold text-cta-foreground"><PenLine className="size-4" aria-hidden />{training.share.ctaLabel}</Link>}
      </div>
    </header>
    <div className="grid gap-6 xl:grid-cols-[3fr_1fr]">
      <ol aria-label="연수 단계" className="grid gap-7 sm:grid-cols-3 sm:gap-8">
        {training.courses.map((c, i) => <li key={c.slug} className="relative min-w-0">
          <button type="button" aria-pressed={stage === c.slug} aria-controls="training-catalogue" onClick={() => change({ stage: c.slug, kind: null, q: null, status: null })}
            className={cn("flex h-full w-full flex-col items-start gap-4 rounded-xl border-2 p-5 text-left transition-colors", stage === c.slug ? "border-primary bg-brand-soft" : "border-border bg-card hover:border-brand-line")}>
            <span className="flex items-center gap-3 text-primary"><span className="text-4xl leading-none font-bold tracking-tighter">{String(i + 1).padStart(2, "0")}</span><span className="text-sm font-semibold">{c.eyebrow}</span></span>
            <span className="text-xl leading-snug font-bold break-keep">{c.title}</span>
            <span className="text-sm leading-relaxed break-keep text-muted-foreground">{c.description}</span>
            <span className="mt-auto inline-flex items-center gap-2 pt-2 text-sm font-semibold text-primary">연수 둘러보기<ArrowRight className="size-4" aria-hidden /></span>
          </button>
          {i < training.courses.length - 1 && <><ArrowRight aria-hidden className="absolute top-1/2 -right-6 hidden size-4 -translate-y-1/2 text-muted-foreground sm:block" /><ArrowDown aria-hidden className="absolute -bottom-5 left-8 size-4 text-muted-foreground sm:hidden" /></>}
        </li>)}
      </ol>
      {/* 단계 흐름 밖이라는 걸 점선으로 나누고, 연두 바탕·숫자로 단계 패널과 구분한다(진한 초록 A안은 사용자가 촌스럽다며 되돌림, 2026-11-25) */}
      <div className="xl:border-l xl:border-dashed xl:border-border xl:pl-6">
      <button type="button" aria-pressed={stage === "projects"} aria-controls="training-catalogue" onClick={() => change({ stage: "projects", kind: null, q: null, view: null })}
        className={cn("flex h-full w-full flex-col items-start gap-3 rounded-xl border-2 bg-brand-soft p-5 text-left transition-colors", stage === "projects" ? "border-primary" : "border-brand-line hover:border-primary")}>
        <span className="text-sm font-semibold text-primary">{training.study.eyebrow}</span>
        <span className="text-xl font-bold">{training.study.title}</span>
        <span className="text-sm leading-relaxed break-keep text-muted-foreground">{training.study.description}</span>
        <span className="mt-auto flex w-full items-end justify-between gap-3 pt-2">
          <span className="flex gap-4">
            {(["recruiting", "working"] as const).map((s) => <span key={s} className="flex items-baseline gap-1.5 whitespace-nowrap"><span className="text-2xl leading-none font-bold text-primary">{active?.[s] ?? 0}</span><span className="text-xs text-muted-foreground">{projects.status[s]}</span></span>)}
          </span>
          <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden />
        </span>
      </button>
      </div>
    </div>
    <section id="training-catalogue" aria-label="선택한 단계의 연수" className="mt-8">
      <div className="mb-5 flex items-start justify-between gap-4"><button type="button" onClick={() => change({ stage: "all", kind: null, q: null, status: null })} className="ml-auto shrink-0 py-1 text-sm text-primary underline underline-offset-4">전체 연수 보기</button></div>
      {stage === "projects" ? <ProjectCatalogue /> : <>
        <div role="group" aria-label="자료 형식" className="mb-4 flex flex-wrap gap-2">
          {[{ kind: undefined, label: "전체" }, ...TRAINING_LINK_KINDS].map((k) => <button key={k.kind ?? "all"} type="button" aria-pressed={kind === k.kind} onClick={() => change({ kind: k.kind ?? null })} className={cn("rounded-full border px-3 py-1.5 text-sm", kind === k.kind ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent")}>{k.label}</button>)}
        </div>
        <div className="mb-5 flex flex-wrap gap-2">
          <form role="search" onSubmit={(e) => { e.preventDefault(); change({ q: draft.trim() || null }) }} className="flex min-w-0 flex-1 gap-2"><label htmlFor="training-search" className="sr-only">연수 제목 검색</label><input id="training-search" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={100} placeholder="연수 제목 검색" className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm" /><button type="submit" className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Search className="size-4" aria-hidden />검색</button>{search && <button type="button" onClick={() => change({ q: null })} className="text-sm text-muted-foreground">초기화</button>}</form>
          <div role="group" aria-label="보기 방식" className="flex overflow-hidden rounded-md border"><ViewButton on={!listView} onClick={() => change({ view: null })} icon={LayoutGrid} label="카드" /><ViewButton on={listView} onClick={() => change({ view: "list" })} icon={List} label="목록" /></div>
        </div>
        {listView && activeFixed.length > 0 && page === 1 && <ul className="mb-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{activeFixed.map(({ course: c, page: p }) => <FixedCard key={`${c.slug}/${p.slug}`} course={c} page={p} />)}</ul>}
        {error ? <div role="alert" className="rounded-lg border p-6 text-center"><p className="text-sm text-destructive">{error}</p><button type="button" onClick={() => setRetry((v) => v + 1)} className="mt-3 text-sm text-primary underline">다시 시도</button></div>
          : !result ? <p role="status" className="py-10 text-center text-sm text-muted-foreground">연수를 불러오는 중…</p>
          : <div aria-live="polite">
            {grouped ? <StageRows courses={training.courses.filter((c) => stage === "all" || c.slug === stage)} posts={result.posts} />
              : result.posts.length === 0 ? (activeFixed.length > 0 && page === 1 ? (listView ? null : <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{activeFixed.map(({ course: c, page: p }) => <FixedCard key={`${c.slug}/${p.slug}`} course={c} page={p} />)}</ul>) : <div className="rounded-xl border px-4 py-10 text-center"><BookOpen className="mx-auto size-7 text-muted-foreground" aria-hidden /><p className="mt-3 font-medium">{search || kind ? "조건에 맞는 연수가 없습니다" : page > 1 ? "이 페이지에 연수가 없습니다" : training.share.emptyTitle}</p>{(search || kind || page > 1) && <p className="mt-2 text-sm text-muted-foreground">{search || kind ? "다른 제목이나 자료 형식으로 찾아보세요." : "이전 페이지로 이동해 주세요."}</p>}</div>)
              : listView ? <ul className="divide-y border-y">{result.posts.map((post) => <ListRow key={post.id} post={post} />)}</ul>
              : <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{page === 1 && activeFixed.map(({ course: c, page: p }) => <FixedCard key={`${c.slug}/${p.slug}`} course={c} page={p} />)}{result.posts.map((post) => <Card key={post.id} post={post} />)}</ul>}
            {(pages > 1 || page > 1) && <nav aria-label="연수 페이지" className="mt-6 flex items-center justify-center gap-4"><button disabled={page <= 1} onClick={() => change({ page: String(page - 1) })} className="rounded-md border px-4 py-2 text-sm disabled:opacity-40">이전</button><span className="text-sm">{page} / {pages}</span><button disabled={page >= pages} onClick={() => change({ page: String(page + 1) })} className="rounded-md border px-4 py-2 text-sm disabled:opacity-40">다음</button></nav>}
          </div>}
        {!grouped && upcoming.length > 0 && <details key={`${stage}:${kind}:${search}`} className="mt-7 border-t pt-4 text-sm text-muted-foreground">
          <summary className="w-fit cursor-pointer py-2">공개예정 연수 <span className="ml-1">{upcoming.length}개</span></summary>
          <ul className="mt-3 flex flex-wrap gap-2">{upcoming.map(({ course: c, page: p }) => <li key={`${c.slug}/${p.slug}`} className="rounded-md border bg-card px-3 py-2 text-xs"><span className="font-medium text-foreground">{p.label}</span><span className="ml-2">{soonLabel(p.release)}</span></li>)}</ul>
        </details>}
      </>}
    </section>
    <p className="mt-8 border-t pt-5 text-xs leading-relaxed text-muted-foreground">{training.guide.footnote}</p>
  </div>
}

/** 단계마다 한 줄: 왼쪽에 단계 번호·이름, 오른쪽에 그 단계 연수를 순서대로(열린 연수 → 올린 연수 → 공개예정) */
function StageRows({ courses, posts }: { courses: TrainingCourse[]; posts: BoardPost[] }) {
  const [talks, setTalks] = useState<Awaited<ReturnType<typeof getTalkCounts>>>({})
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getTrainingStats>>>({})
  useEffect(() => { getTalkCounts().then(setTalks); getTrainingStats().then(setStats) }, [])
  const talkLine = (track: string) => {
    const t = talks[track]
    if (!t || t.question + t.hard + t.review === 0) return undefined
    return `질문 ${t.question} · 어려웠어요 ${t.hard} · 후기 ${t.review}`
  }
  const statLine = (track: string) => {
    const t = stats[track]
    return t ? `조회 ${t.views.toLocaleString("ko-KR")} · 좋아요 ${t.likes}` : undefined
  }
  return <div className="divide-y border-t">
    {courses.map((c) => {
      const slotIds = (c.privateSlots ?? []).map((x) => x.postId)
      const mine = posts.filter((p) => p.training_stage === c.slug && !slotIds.includes(p.id))
      const open = c.pages.filter((p) => p.status === "active")
      // 같은 이름의 연수가 이미 올라와 있으면(예: 환경구축) 공개예정 칸은 겹치므로 뺀다
      const soon = c.pages.filter((p) => p.status === "soon" && !mine.some((m) => m.title.includes(p.label)))
      const n = training.courses.indexOf(c) + 1
      let order = 0
      const step = (p?: TrainingPage) => p?.branch ? `갈래 ${p.branch}` : `${++order}번째`
      return <section key={c.slug} aria-label={c.title} className="grid gap-5 py-7 lg:grid-cols-[13rem_1fr] lg:gap-7">
        <div>
          <span className="text-4xl leading-none font-bold tracking-tighter text-primary">{String(n).padStart(2, "0")}</span>
          <h2 className="mt-2 text-lg font-bold break-keep">{c.title}</h2>
          <p className="mt-1 text-sm break-keep text-muted-foreground">{c.description}</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {open.map((p) => <FixedCard key={p.slug} course={c} page={p} step={step(p)} talk={talkLine(`${c.slug}/${p.slug}`)} stat={statLine(`${c.slug}/${p.slug}`)} />)}
          {mine.map((post) => <Card key={post.id} post={post} step={step()} course={c} />)}
          {soon.map((p) => <li key={p.slug} className="flex min-h-28 flex-col justify-center gap-1.5 rounded-xl border border-dashed p-4">
            <span className="text-sm font-bold text-primary">{step(p)}</span>
            <span className="text-base font-semibold leading-snug break-keep text-foreground/80">{p.short ?? p.label}</span>
            <span className="w-fit whitespace-nowrap rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">{soonLabel(p.release)}</span>
          </li>)}
          {(c.privateSlots ?? []).map((x) => {
            const post = posts.find((p) => p.id === x.postId)
            return post ? <Card key={x.postId} post={post} step={step()} course={c} /> : <li key={x.postId} className="flex min-h-28 flex-col justify-center gap-1.5 rounded-xl border border-dashed p-4">
              <span className="text-sm font-bold text-primary">{step()}</span>
              <span className="text-base font-semibold leading-snug break-keep text-foreground/80">{x.label}</span>
              <span className="w-fit whitespace-nowrap rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">비공개</span>
            </li>
          })}
        </ul>
      </section>
    })}
  </div>
}

function FixedCard({ course, page, step, talk, stat }: { course: TrainingCourse; page: TrainingPage; step?: string; talk?: string; stat?: string }) {
  const open = page.status === "active"
  const [detail, setDetail] = useState(false)
  return <li className="flex flex-col overflow-hidden rounded-xl border bg-card">
    {detail && <TrainingDetail course={course} page={page} step={step} onClose={() => setDetail(false)} />}
    {page.cover
      ? <div className="flex aspect-video flex-col justify-between gap-3 bg-brand-soft p-5">{page.card ? <span><span className="block text-sm font-bold break-keep text-primary">{page.card.hook}</span><span className="mt-1 block text-2xl leading-snug font-bold break-keep text-foreground sm:text-3xl">{page.card.title}</span></span> : <><span className="text-xs text-primary">{page.cover.flow}</span><span className="max-w-[15em] text-xl leading-snug font-bold break-keep text-foreground sm:text-2xl">{page.label}</span></>}<span className={cn("grid gap-2", page.cover.shots.length === 1 ? "grid-cols-2" : "grid-cols-3")}>{page.cover.shots.map((s) => <img key={s} src={s} alt="" loading="lazy" className="aspect-[16/10] w-full rounded-md border bg-card object-cover object-top" />)}</span></div>
      : <div className="flex aspect-video flex-col justify-between bg-brand-soft p-5 text-brand-muted-foreground"><span className="text-xs">{course.eyebrow}</span><span className="text-xl leading-snug font-bold break-keep">{page.label}</span><Presentation className="ml-auto size-6" aria-hidden /></div>}
    <div className="flex flex-1 flex-col p-4">{step && <span className="mb-2 text-sm font-bold text-primary">{step}</span>}<div className="mb-2 flex flex-wrap gap-1.5">{page.fresh && <span className="whitespace-nowrap rounded bg-cta px-2 py-1 text-xs font-bold text-cta-foreground">새 연수</span>}<span className="rounded bg-brand-soft px-2 py-1 text-xs text-primary">기본 연수</span><span className="rounded bg-muted px-2 py-1 text-xs text-muted-foreground">{page.slug === "survey" ? "설문" : "HTML 슬라이드"}</span></div><h3 className="mb-2 text-lg font-bold leading-snug break-keep">{page.card?.title ?? page.label}</h3><p className="mb-4 text-sm text-muted-foreground">{training.title} · 무료{stat && <span className="whitespace-nowrap"> · {stat}</span>}</p>{talk && <p className="mb-3 text-sm font-semibold text-primary">{talk}</p>}
      {open ? <button type="button" onClick={() => setDetail(true)} className="mt-auto flex items-center justify-between rounded-lg bg-primary px-4 py-3 text-base font-bold text-primary-foreground transition-opacity hover:opacity-90">자세히 보기<ArrowRight className="size-5" aria-hidden /></button> : <p className="mt-auto rounded-md bg-muted px-3 py-2 text-center text-sm text-muted-foreground">{soonLabel(page.release)}</p>}
    </div>
  </li>
}
function ViewButton({ on, onClick, icon: Icon, label }: { on: boolean; onClick: () => void; icon: LucideIcon; label: string }) {
  return <button type="button" onClick={onClick} aria-pressed={on} className={cn("inline-flex items-center gap-1.5 px-3 py-2 text-sm", on ? "bg-brand-soft font-semibold text-brand-muted-foreground" : "text-muted-foreground hover:bg-accent")}>
    <Icon className="size-4" aria-hidden />{label}
  </button>
}

/** 올린 표지는 그대로 사용하고, 표지가 없으면 자료 내용에 맞는 타이포 표지를 만든다. */
function materialInfo(post: BoardPost) {
  return post.links?.some((link) => link.url.replace(/\/$/, "") === setupMaterial.url.replace(/\/$/, "")) ? setupMaterial : null
}

function Cover({ post, compact = false }: { post: BoardPost; compact?: boolean }) {
  const Icon = KIND_ICON[post.links?.[0]?.kind as TrainingLinkKind] ?? BookOpen
  const info = materialInfo(post)
  if (post.cover_url) return <img src={post.cover_url} alt="" loading="lazy" className="aspect-video w-full object-cover" />
  // 기본 연수 카드와 같은 연한 표지: 작은 윗줄 + 큰 제목 + (있으면) 자료 화면
  return <div aria-hidden className={cn("flex aspect-video w-full flex-col justify-between bg-brand-soft", compact ? "items-center justify-center p-2 text-primary" : "gap-3 p-5")}>
    {compact ? <Icon className="size-6" /> : info?.card ? <>
      <span><span className="block text-sm font-bold break-keep text-primary">{info.card.hook}</span><span className="mt-1 block text-2xl leading-snug font-bold break-keep text-foreground sm:text-3xl">{info.card.title}</span></span>
      <span className="grid grid-cols-2 gap-2"><img src={info.card.shot} alt="" loading="lazy" className="aspect-[16/10] w-full rounded-md border bg-card object-cover object-top" /></span>
    </> : <>
      <span className="text-sm font-bold text-primary">{postKinds(post)[0]?.label ?? "함께 여는 연수"}</span>
      <span className="line-clamp-3 text-2xl leading-snug font-bold tracking-tight break-keep text-foreground">{post.title}</span>
      <Icon className="ml-auto size-6 text-primary" />
    </>}
  </div>
}

function Kinds({ post }: { post: BoardPost }) {
  const kinds = postKinds(post)
  return <span className="inline-flex flex-wrap gap-1">
    {post.visibility === "private" && <span className="rounded bg-muted px-2 py-1 text-xs text-muted-foreground">비공개</span>}
    {(kinds.length ? kinds.map((k) => k.short) : ["글"]).map((label) => <span key={label} className="rounded bg-brand-soft px-2 py-1 text-xs text-primary">{label}</span>)}
  </span>
}

function Card({ post, step, course }: { post: BoardPost; step?: string; course?: TrainingCourse }) {
  const to = boardPostPath("training", post.id)
  const info = materialInfo(post)
  const author = post.author?.nickname || "사용자"
  const [detail, setDetail] = useState(false)
  return <li className="flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-brand-line">
    {detail && <PostDetail post={post} eyebrow={course ? `${course.title}${step ? ` · ${step}` : ""}` : training.share.title} tags={<><Kinds post={post} />{info && <span className="rounded bg-brand-soft px-2 py-1 text-xs text-primary">{info.badge}</span>}</>} cover={info?.card ? <img src={info.card.shot} alt="" className="w-full rounded-lg border bg-card shadow-sm" /> : <div className="overflow-hidden rounded-lg border shadow-sm"><Cover post={post} /></div>} summary={info?.summary} onClose={() => setDetail(false)} />}
    <button type="button" tabIndex={-1} aria-hidden onClick={() => setDetail(true)} className="text-left"><Cover post={post} /></button>
    <div className="flex flex-1 flex-col p-4">
      {step && <span className="mb-2 text-sm font-bold text-primary">{step}</span>}
      <div className="flex flex-wrap items-center gap-1.5">{post.pinned && <Pin className="size-3.5 text-primary" aria-label="고정" />}<Kinds post={post} />{info && <span className="rounded bg-brand-soft px-2 py-1 text-xs text-primary">{info.badge}</span>}</div>
      <Link to={to} className="mt-2 block text-lg font-bold leading-snug break-keep hover:text-primary">{post.title}</Link>
      {info && <p className="mt-2 text-xs text-muted-foreground">{info.summary}</p>}
      <div className="mt-4 text-sm"><ProfileTrigger userId={post.author_id} className="gap-2">
        <span aria-hidden className={cn("flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full border text-xs", post.author?.avatar_url ? AVATAR_PHOTO : avatarTone(author))}>
          {post.author?.avatar_url ? <img src={post.author.avatar_url} alt="" loading="lazy" className="size-full object-cover" /> : author[0]}
        </span>{author}
      </ProfileTrigger></div>
      <div className="mt-auto pt-4"><button type="button" onClick={() => setDetail(true)} className="flex w-full items-center justify-between rounded-lg bg-primary px-4 py-3 text-base font-bold text-primary-foreground transition-opacity hover:opacity-90">자세히 보기<ArrowRight className="size-5" aria-hidden /></button></div>
    </div>
  </li>
}

function ListRow({ post }: { post: BoardPost }) {
  const to = boardPostPath("training", post.id)
  return <li className="flex items-center gap-4 py-3.5">
    <Link to={to} tabIndex={-1} aria-hidden className="hidden w-20 shrink-0 overflow-hidden rounded-md sm:block"><Cover post={post} compact /></Link>
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">{post.pinned && <Pin className="size-3.5 text-primary" aria-label="고정" />}<Link to={to} className="font-semibold break-keep hover:text-primary">{post.title}</Link><Kinds post={post} /></div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <ProfileTrigger userId={post.author_id}>{post.author?.nickname || "사용자"}</ProfileTrigger>
        <time dateTime={post.created_at}>{relativeTime(post.created_at)}</time>
        <span className="inline-flex items-center gap-1"><Heart className="size-3.5" aria-hidden />좋아요 {post.like_count.toLocaleString()}</span>
        <span className="inline-flex items-center gap-1"><MessageSquare className="size-3.5" aria-hidden />댓글 {post.comments[0]?.count ?? 0}</span>
      </div>
    </div>
  </li>
}
