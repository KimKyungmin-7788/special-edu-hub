import { Link } from "react-router-dom"
import { Eye, Heart, Lock, MessageCircle, Paperclip, NotebookPen } from "lucide-react"
import { getCategory } from "@/config/categories"
import { planText } from "@/config/practice"
import type { Practice } from "@/lib/practices"
import { avatarTone, AVATAR_PHOTO } from "@/lib/avatarTone"
import { cn } from "@/lib/utils"
import { relativeTime } from "@/lib/time"

/** 날짜 표시 "2026.09.28" */
export function formatDate(iso: string): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`
}

/** PDF 머리글의 "작성자(협력 교사 포함) · 날짜" */
export function printByline(p: Practice): string {
  const names = [p.ownerNickname ?? "선생님", ...p.coauthors.map((c) => c.nickname)]
  return `${names.join(", ")} · ${formatDate(p.createdAt)}`
}

/** 대표 교과(첫 상위 분류) 짧은 이름. */
export function mainSubjectLabel(p: Practice): string | null {
  const c = p.categoryIds.map((id) => getCategory(id)).find((c) => c && !c.parentId)
  return c ? (c.shortName ?? c.name) : null
}

/** 대표 사진 — 없으면 중립 플레이스홀더. 부모는 relative + aspect 지정. */
export function PracticeCover({ practice }: { practice: Practice }) {
  if (practice.coverUrl)
    return (
      <img
        src={practice.coverUrl}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />
    )
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-surface text-muted-foreground">
      <NotebookPen className="size-7" aria-hidden />
    </div>
  )
}

export function OwnerAvatar({ name, url, size = "size-5" }: { name: string; url: string | null; size?: string }) {
  return (
    <span
      className={cn(
        `flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full border text-[10px] font-medium`,
        url ? AVATAR_PHOTO : avatarTone(name),
      )}
    >
      {url ? (
        <img src={url} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        (name || "?").charAt(0).toUpperCase()
      )}
    </span>
  )
}

/** 작성자와 협력수업 공동 작성자(89) 이름·사진 — 사진은 겹쳐서, 이름은 ' · '로 잇는다. */
export function practiceAuthors(p: Practice): { name: string; url: string | null }[] {
  return [
    { name: p.ownerNickname ?? "선생님", url: p.ownerAvatarUrl },
    ...p.coauthors.map((c) => ({ name: c.nickname, url: c.avatarUrl })),
  ]
}

function AuthorLine({ practice }: { practice: Practice }) {
  const authors = practiceAuthors(practice)
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="flex shrink-0 -space-x-1.5">
        {authors.map((a, i) => (
          <span key={i} className="rounded-full ring-2 ring-card">
            <OwnerAvatar name={a.name} url={a.url} />
          </span>
        ))}
      </span>
      <span className="truncate">{authors.map((a) => a.name).join(" · ")}</span>
    </span>
  )
}

/** '협력수업' 꼬리표 */
export function CoteachBadge() {
  return (
    <span className="shrink-0 whitespace-nowrap rounded-full bg-brand-muted px-2.5 py-0.5 text-xs font-bold text-brand-muted-foreground">
      {planText.coauthors.badge}
    </span>
  )
}

/**
 * 수업실천사례 카드 — 자료 카드와 달리 '어느 교과·학년의 누구 수업'이 먼저 보이게(2026-12-03 나안).
 * 맨 위 대상(초록 채운 꼬리표)·교과(초록 굵은 글씨)·협력수업·교사 전용 / 제목 / 안쪽 여백을 둔 16:9 사진 위에
 * 실천 선생님 이름표 / 맨 아래 올린 때·조회·좋아요·댓글·첨부 수.
 * 볼 권한 없는 교사 전용 사례는 사진 오른쪽 위에 진한 '인증교사 전용' 꼬리표(사진은 가리지 않음).
 */
export function PracticeCard({ practice }: { practice: Practice }) {
  const label = mainSubjectLabel(practice)
  const teachersOnly = practice.visibility === "teachers" && !practice.locked
  const authors = practiceAuthors(practice)

  return (
    <Link
      to={`/practices/${practice.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-[border-color,box-shadow,translate] duration-200 hover:border-primary/50 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:hover:-translate-y-1"
    >
      <div className="flex flex-col gap-1.5 px-4 pt-4 pb-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          {practice.target && (
            <span className="shrink-0 whitespace-nowrap rounded-md bg-primary px-2 py-0.5 text-sm font-bold text-primary-foreground">
              {practice.target}
            </span>
          )}
          {label && <span className="min-w-0 truncate text-base font-bold text-primary">{label}</span>}
          {practice.coauthors.length > 0 && <CoteachBadge />}
          {teachersOnly && (
            <span className="ml-auto inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs text-muted-foreground">
              <Lock className="size-3" aria-hidden />
              교사 전용
            </span>
          )}
        </div>
        <h3 className="line-clamp-2 text-lg font-bold leading-snug tracking-tight decoration-2 underline-offset-4 transition-colors group-hover:underline">
          {practice.title}
        </h3>
      </div>

      <div className="relative mx-3 mt-auto aspect-video overflow-hidden rounded-lg bg-surface sm:mx-4">
        <div className="h-full w-full transition-transform duration-300 motion-safe:group-hover:scale-[1.03]">
          <PracticeCover practice={practice} />
        </div>
        {practice.locked && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-foreground px-2.5 py-1 text-sm font-bold text-background shadow-sm">
            <Lock className="size-3.5" aria-hidden />
            인증교사 전용
          </span>
        )}
        <span className="absolute bottom-2.5 left-2.5 flex max-w-[calc(100%-1.25rem)] items-center gap-2 rounded-full bg-card py-1 pl-1 pr-3 shadow-sm">
          <span className="flex shrink-0 -space-x-2">
            {authors.map((a, i) => (
              <span key={i} className="rounded-full ring-2 ring-card">
                <OwnerAvatar name={a.name} url={a.url} size="size-7" />
              </span>
            ))}
          </span>
          <span className="truncate text-sm font-medium">{authors.map((a) => a.name).join(" · ")}</span>
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-muted-foreground sm:px-5">
        <span className="shrink-0 whitespace-nowrap">{relativeTime(practice.createdAt)}</span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1" title="조회수">
            <Eye className="size-3.5" aria-hidden />
            {practice.viewCount}
          </span>
          <span className="inline-flex items-center gap-1" title="좋아요">
            <Heart className="size-3.5" aria-hidden />
            {practice.likeCount}
          </span>
          <span className="inline-flex items-center gap-1" title="댓글">
            <MessageCircle className="size-3.5" aria-hidden />
            {practice.commentCount}
          </span>
          {practice.fileCount > 0 && (
            <span className="inline-flex items-center gap-1" title="첨부파일">
              <Paperclip className="size-3.5" aria-hidden />
              {practice.fileCount}
            </span>
          )}
        </span>
      </div>
    </Link>
  )
}

/** 목록 보기 한 줄 — 작은 사진 · 대상(채운 꼬리표)·교과 · 제목/요약 · 작성자 · 날짜. 카드와 같은 표시 방식. */
export function PracticeRow({ practice }: { practice: Practice }) {
  const label = mainSubjectLabel(practice)
  return (
    <Link
      to={`/practices/${practice.id}`}
      className="group flex items-center gap-4 px-2 py-3 transition-colors hover:bg-accent/60 sm:px-3"
    >
      <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-surface sm:w-32">
        <PracticeCover practice={practice} />
        {practice.locked && (
          <span className="absolute right-1 top-1 rounded bg-foreground p-1 text-background" title="인증교사 전용">
            <Lock className="size-3" aria-hidden />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          {practice.status === "hidden" && (
            <span className="rounded border border-border px-1.5 text-foreground">숨김</span>
          )}
          {practice.target && (
            <span className="shrink-0 whitespace-nowrap rounded bg-primary px-1.5 py-0.5 font-bold text-primary-foreground">
              {practice.target}
            </span>
          )}
          {label && <span className="min-w-0 truncate text-sm font-bold text-primary">{label}</span>}
          {practice.coauthors.length > 0 && <CoteachBadge />}
          {practice.visibility === "teachers" && (
            <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap" title="교사 전용">
              <Lock className="size-3" aria-hidden />
              <span className="sr-only sm:not-sr-only">교사 전용</span>
            </span>
          )}
        </div>
        <p className="mt-1 truncate font-bold decoration-2 underline-offset-4 group-hover:text-primary group-hover:underline">{practice.title}</p>
        <p className="truncate text-sm text-muted-foreground">{practice.summary}</p>
      </div>
      <div className="hidden max-w-[14rem] shrink-0 flex-col items-end gap-1 text-xs text-muted-foreground sm:flex">
        <AuthorLine practice={practice} />
        <span className="flex items-center gap-3">
          {practice.fileCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <Paperclip className="size-3.5" aria-hidden />
              {practice.fileCount}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Eye className="size-3.5" aria-hidden />
            {practice.viewCount}
          </span>
          <span className="tabular-nums">{formatDate(practice.createdAt)}</span>
        </span>
      </div>
    </Link>
  )
}
