import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import {
  ArrowLeft,
  Bookmark,
  Check,
  Download,
  ExternalLink,
  EyeOff,
  FileDown,
  FileText,
  Heart,
  Link2,
  Lock,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react"
import { getCategory, subcategoriesEnabledFor } from "@/config/categories"
import { useAuth } from "@/lib/auth"
import { getAppsByIds, type App } from "@/lib/apps"
import {
  getPractice,
  getPracticeApps,
  setPracticeStatus,
  deletePractice,
  togglePracticeLike,
  togglePracticeBookmark,
  getMyPracticeReactions,
  incrementPracticeView,
  errorText,
  stripEmptySections,
  type Practice,
  type PracticeAppLink,
} from "@/lib/practices"
import { RichTextViewer } from "@/components/app/RichTextViewer"
import { AppCard } from "@/components/app/AppCard"
import { ProfileTrigger } from "@/components/profile/ProfileTrigger"
import { CommentSection } from "@/components/comment/CommentSection"
import { formatBytes } from "@/components/practice/FileListField"
import { PlanView } from "@/components/practice/PlanView"
import { CoteachBadge, OwnerAvatar, PracticeCover, formatDate, printByline } from "@/components/practice/PracticeCard"
import { PracticePrintSheet } from "@/components/practice/PracticePrintSheet"
import { printSheet } from "@/lib/printSheet"
import { usePageTitle } from "@/lib/usePageTitle"

/**
 * /practices/:id — 수업실천사례 상세 (PRD §13, 묶음 P-3).
 * 머리(교과·대상·차시·작성자) → 대표 사진 → 본문 → 이 수업에서 쓴 자료(앱 카드) → 첨부 파일·링크.
 * 교사 전용인데 권한 없으면 본문·자료·첨부 대신 잠금 안내.
 * 좋아요·담기·조회수·댓글(P-5, 34_practice_engagement.sql). 잠긴 사례에선 숨김.
 */
export function PracticeDetail() {
  const { id = "" } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isStaff } = useAuth()
  const [practice, setPractice] = useState<Practice | null | undefined>()
  usePageTitle(practice?.title)
  const [links, setLinks] = useState<PracticeAppLink[]>([])
  const [apps, setApps] = useState<App[]>([])
  const [copied, setCopied] = useState(false)
  const [hiding, setHiding] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [liked, setLiked] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [bookmarkCount, setBookmarkCount] = useState(0)
  const [reacting, setReacting] = useState(false)

  useEffect(() => {
    let active = true
    setPractice(undefined)
    getPractice(id).then((p) => {
      if (!active) return
      setPractice(p)
      if (p) {
        setLikeCount(p.likeCount)
        setBookmarkCount(p.bookmarkCount)
        setLiked(false)
        setBookmarked(false)
      }
      if (p && !p.locked) {
        incrementPracticeView(p.id)
        getMyPracticeReactions().then((r) => {
          if (!active) return
          setLiked(r.liked.has(p.id))
          setBookmarked(r.bookmarked.has(p.id))
        })
        getPracticeApps(p.id).then(async (l) => {
          const a = await getAppsByIds(l.map((x) => x.appId))
          if (!active) return
          setLinks(l)
          setApps(a)
        })
      }
    })
    return () => {
      active = false
    }
  }, [id])

  /** 좋아요/담기 — 먼저 화면에 반영하고, 실패하면 되돌린다. 비로그인은 로그인으로. */
  async function react(kind: "like" | "bookmark") {
    if (!practice || reacting) return
    if (!user) return navigate("/login", { state: { from: location.pathname } })
    const on = kind === "like" ? !liked : !bookmarked
    const apply = (v: boolean) => {
      if (kind === "like") {
        setLiked(v)
        setLikeCount((c) => c + (v ? 1 : -1))
      } else {
        setBookmarked(v)
        setBookmarkCount((c) => c + (v ? 1 : -1))
      }
    }
    apply(on)
    setReacting(true)
    try {
      await (kind === "like" ? togglePracticeLike : togglePracticeBookmark)(practice.id)
    } catch {
      apply(!on)
    } finally {
      setReacting(false)
    }
  }

  function goBack() {
    if (location.key !== "default") navigate(-1)
    else navigate("/practices")
  }

  async function share() {
    const url = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: practice?.title, url })
      } catch {
        // 취소 등 — 무시
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // 클립보드 불가 — 무시
    }
  }

  async function toggleHidden() {
    if (!practice || hiding) return
    const hide = practice.status === "published"
    if (
      hide &&
      !window.confirm("이 사례를 숨길까요?\n목록에서 사라지며, 이 화면에서 다시 공개할 수 있어요.")
    )
      return
    setActionError(null)
    setHiding(true)
    try {
      await setPracticeStatus(practice.id, hide ? "hidden" : "published")
      setPractice({ ...practice, status: hide ? "hidden" : "published" })
    } catch (e) {
      setActionError(errorText(e, "처리하지 못했습니다."))
    } finally {
      setHiding(false)
    }
  }

  async function handleDelete() {
    if (!practice || deleting) return
    if (
      !window.confirm(
        "이 사례를 완전히 삭제할까요?\n댓글·좋아요·첨부파일도 함께 지워지고 되돌릴 수 없어요.\n(잠시 내리기만 하려면 '숨기기'를 쓰세요.)",
      )
    )
      return
    setActionError(null)
    setDeleting(true)
    try {
      await deletePractice(practice)
      navigate("/practices", { replace: true })
    } catch (e) {
      setActionError(errorText(e, "삭제하지 못했습니다."))
      setDeleting(false)
    }
  }

  if (practice === undefined)
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <p className="text-sm text-muted-foreground">불러오는 중…</p>
      </div>
    )

  if (practice === null)
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">사례를 찾을 수 없습니다</h1>
        <p className="mt-3 text-sm text-muted-foreground">숨겨졌거나 없는 사례입니다.</p>
        <Link
          to="/practices"
          className="mt-4 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          수업실천사례 목록으로
        </Link>
      </div>
    )

  const canEdit = !!user && (practice.ownerId === user.id || isStaff)
  const subjects = practice.categoryIds
    .map((cid) => getCategory(cid))
    .filter((c) => !!c)
    .filter((c) => !c.parentId || subcategoriesEnabledFor(c.parentId)) // 하위 주제를 꺼 두면 태그도 숨김(월 분류는 표시)
  const name = practice.ownerNickname ?? "선생님"
  const noteById = new Map(links.map((l) => [l.appId, l.note]))
  const body = stripEmptySections(practice.body) // 예전 글의 빈 소제목도 숨김

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        목록으로
      </button>

      {practice.status === "hidden" && (
        <p className="mt-4 rounded-md border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
          숨긴 사례입니다. 작성자와 운영진에게만 보여요.
        </p>
      )}

      {/* 머리 */}
      <header className="mt-6">
        <ul className="flex flex-wrap gap-1">
          {practice.coauthors.length > 0 && (
            <li className="flex">
              <CoteachBadge />
            </li>
          )}
          {practice.visibility === "teachers" && (
            <li className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs">
              <Lock className="size-3" aria-hidden />
              교사 전용
            </li>
          )}
          {subjects.map((c) => (
            <li
              key={c.id}
              className={
                c.parentId
                  ? "rounded-md border border-border bg-card px-2 py-0.5 text-xs text-secondary-foreground"
                  : "rounded-md bg-brand-muted px-2 py-0.5 text-xs font-semibold text-brand-muted-foreground"
              }
            >
              {c.name}
            </li>
          ))}
        </ul>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">{practice.title}</h1>
        {!practice.plan && <p className="mt-2 text-base text-muted-foreground">{practice.summary}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <ProfileTrigger
            userId={practice.ownerId}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <OwnerAvatar name={name} url={practice.ownerAvatarUrl} size="size-6" />
            {name}
          </ProfileTrigger>
          {practice.coauthors.map((c) => (
            <ProfileTrigger
              key={c.id}
              userId={c.id}
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <OwnerAvatar name={c.nickname} url={c.avatarUrl} size="size-6" />
              {c.nickname}
            </ProfileTrigger>
          ))}
          <span className="tabular-nums">{formatDate(practice.createdAt)}</span>
          {practice.target && <span>대상 {practice.target}</span>}
          {practice.lessonCount != null && <span>{practice.lessonCount}차시</span>}
          <span>조회 {practice.viewCount}</span>
        </div>
      </header>

      <div className="relative mt-6 aspect-video overflow-hidden rounded-lg border bg-surface">
        <PracticeCover practice={practice} />
      </div>

      {/* 동작 */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {!practice.locked && (
          <>
            <button
              type="button"
              onClick={() => react("like")}
              disabled={reacting}
              aria-pressed={liked}
              title={user ? "좋아요" : "로그인이 필요합니다"}
              className={
                "inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm transition-colors disabled:opacity-60 " +
                (liked
                  ? "border-foreground/30 bg-accent text-foreground"
                  : "bg-card text-muted-foreground hover:bg-accent")
              }
            >
              <Heart className={"size-4" + (liked ? " fill-current" : "")} aria-hidden />
              {likeCount}
            </button>
            <button
              type="button"
              onClick={() => react("bookmark")}
              disabled={reacting}
              aria-pressed={bookmarked}
              title={user ? "담기" : "로그인이 필요합니다"}
              className={
                "inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm transition-colors disabled:opacity-60 " +
                (bookmarked
                  ? "border-foreground/30 bg-accent text-foreground"
                  : "bg-card text-muted-foreground hover:bg-accent")
              }
            >
              <Bookmark className={"size-4" + (bookmarked ? " fill-current" : "")} aria-hidden />
              {bookmarkCount}
            </button>
          </>
        )}
        <button
          type="button"
          onClick={share}
          className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {copied ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
          {copied ? "링크 복사됨" : "공유"}
        </button>
        {!practice.locked && (
          <button
            type="button"
            onClick={() => void printSheet(practice.title)}
            className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <FileDown className="size-4" aria-hidden />
            PDF로 저장
          </button>
        )}
        {canEdit && (
          <>
            <Link
              to={`/practices/${practice.id}/edit`}
              className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              <Pencil className="size-4" aria-hidden />
              수정
            </Link>
            <button
              type="button"
              onClick={toggleHidden}
              disabled={hiding}
              className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-60"
            >
              <EyeOff className="size-4" aria-hidden />
              {practice.status === "published" ? "숨기기" : "다시 공개"}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-md border border-destructive/40 bg-card px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-60"
            >
              <Trash2 className="size-4" aria-hidden />
              {deleting ? "삭제 중…" : "삭제"}
            </button>
          </>
        )}
      </div>
      {actionError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {actionError}
        </p>
      )}

      {practice.locked ? (
        <LockedNotice loggedIn={!!user} from={location.pathname} />
      ) : (
        <>
          <section className="mt-8 border-t pt-8">
            {practice.plan ? (
              <PlanView plan={practice.plan} apps={apps} />
            ) : body ? (
              <RichTextViewer html={body} />
            ) : (
              <p className="text-sm text-muted-foreground">본문이 없습니다.</p>
            )}
          </section>

          {apps.length > 0 && (
            <section className="mt-10 border-t pt-8">
              <h2 className="text-lg font-semibold tracking-tight">이 수업에서 쓴 학습자료</h2>
              <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                {apps.map((a) => (
                  <li key={a.id} className="flex flex-col gap-2">
                    <AppCard app={a} />
                    {noteById.get(a.id) && (
                      <p className="px-1 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">이렇게 썼어요</span>{" "}
                        {noteById.get(a.id)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(practice.files.length > 0 || practice.links.length > 0) && (
            <section className="mt-10 border-t pt-8">
              <h2 className="text-lg font-semibold tracking-tight">첨부</h2>
              <ul className="mt-4 flex flex-col divide-y divide-border rounded-lg border border-border">
                {practice.files.map((f) => (
                  <li key={f.path}>
                    <a
                      href={`${f.url}?download=${encodeURIComponent(f.name.normalize("NFC"))}`}
                      rel="noopener"
                      className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-accent/60"
                    >
                      <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{f.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {formatBytes(f.size)}
                      </span>
                      <Download className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </a>
                  </li>
                ))}
                {practice.links.map((l, i) => (
                  <li key={`${l.url}-${i}`}>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener"
                      className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-accent/60"
                    >
                      <Link2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">
                        {l.title || l.url}
                        {l.title && (
                          <span className="ml-2 text-xs text-muted-foreground">{hostOf(l.url)}</span>
                        )}
                      </span>
                      <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <CommentSection target={{ kind: "practice", id: practice.id }} />
          <PracticePrintSheet
            practiceId={practice.id}
            title={practice.title}
            byline={printByline(practice)}
            subject={subjects.filter((c) => !c.parentId).map((c) => c.name).join("·")}
            target={practice.target}
            summary={practice.summary}
            lessonCount={practice.lessonCount != null ? String(practice.lessonCount) : ""}
            plan={practice.plan}
            body={body}
            apps={apps}
          />
        </>
      )}
    </div>
  )
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return ""
  }
}

function LockedNotice({ loggedIn, from }: { loggedIn: boolean; from: string }) {
  return (
    <section className="mt-8 border-t pt-8">
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card px-6 py-10 text-center">
        <Lock className="size-6 text-muted-foreground" aria-hidden />
        <p className="text-base font-semibold">인증교사만 열람할 수 있는 사례입니다</p>
        <p className="text-sm text-muted-foreground">
          {loggedIn
            ? "교사인증을 받으면 본문·학습자료·첨부파일을 볼 수 있어요."
            : "로그인 후 교사인증을 받으면 본문·학습자료·첨부파일을 볼 수 있어요."}
        </p>
        <Link
          to={loggedIn ? "/verify" : "/login"}
          state={loggedIn ? undefined : { from }}
          className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          {loggedIn ? "교사인증센터로 가기" : "로그인하기"}
        </Link>
      </div>
    </section>
  )
}
