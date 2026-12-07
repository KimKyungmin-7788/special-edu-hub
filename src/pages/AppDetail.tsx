import { useEffect, useState } from "react"
import { Link, useNavigate, useLocation, useParams } from "react-router-dom"
import {
  ArrowLeft,
  Download,
  FileText,
  LoaderCircle,
  ExternalLink,
  Eye,
  Heart,
  Bookmark,
  Share2,
  Pencil,
  Trash2,
  Check,
  Lock,
  Sprout,
  School,
  Lightbulb,
  FolderInput,
  type LucideIcon,
} from "lucide-react"
import { seedling } from "@/config/seedling"
import { getCategory } from "@/config/categories"
import { AppThumbnail } from "@/components/app/AppThumbnail"
import { RichTextViewer } from "@/components/app/RichTextViewer"
import { StandardsInfoBlock } from "@/components/app/StandardsInfoBlock"
import { DetailSection } from "@/components/app/DetailSection"
import { SafetyCard } from "@/components/app/SafetyCard"
import { LicenseLine } from "@/components/app/LicenseFields"
import { VerifyMarkDetail } from "@/components/app/VerifyMark"
import { ReviewNotice } from "@/components/app/ReviewNotice"
import { CheckReport } from "@/components/app/CheckReport"
import { getSafety, isEmptySafety, type Safety } from "@/lib/safety"
import { CommentSection } from "@/components/comment/CommentSection"
import { PracticeRow } from "@/components/practice/PracticeCard"
import { getPracticesByApp, type Practice } from "@/lib/practices"
import { ProfileTrigger } from "@/components/profile/ProfileTrigger"
import { PromoLinks } from "@/components/profile/PromoLinks"
import { appFileDownloadUrl, deleteApp, getApp, getAppFiles, displayTitle, type App, type AppFile } from "@/lib/apps"
import { fileSizeLabel } from "@/components/app/AppFileField"
import { getProfile, type Profile } from "@/lib/profile"
import { useAuth } from "@/lib/auth"
import {
  toggleLike,
  toggleBookmark,
  getMyLikedIds,
  getMyBookmarkedIds,
  incrementView,
} from "@/lib/engagement"
import { usePageTitle } from "@/lib/usePageTitle"
import { avatarTone, AVATAR_PHOTO } from "@/lib/avatarTone"
import { cn } from "@/lib/utils"

/**
 * 앱 상세 — 제목·개발자·소개 본문·조회수·"앱 열기"(새 탭)·댓글(CommentSection).
 * 좋아요/담기/공유는 모양만(준비 중) — 동작 없음(CLAUDE.md 규칙 4).
 * 앱 실행은 iframe 금지, 새 탭 링크(target="_blank" rel="noopener").
 */
export function AppDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAdmin } = useAuth()
  const [app, setApp] = useState<App | undefined>()
  const [files, setFiles] = useState<AppFile[]>([]) // 자료 파일(51). 잠긴 자료면 빈 배열
  const [safety, setSafety] = useState<Safety | null>(null) // 안전 확인 정보(67). 없으면 null
  const [fileError, setFileError] = useState("")
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null)
  usePageTitle(app ? displayTitle(app) : undefined)
  const [owner, setOwner] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  // 좋아요·담기 상태/카운트(로컬). app 로드 시 초기화.
  const [liked, setLiked] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [bookmarkCount, setBookmarkCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [shareCopied, setShareCopied] = useState(false)
  // 이 자료를 활용한 수업실천사례(PRD §13.2 역링크)
  const [practices, setPractices] = useState<Practice[]>([])

  // "목록으로" — 직전 페이지로. 직접 진입(앱 내 이력 없음)이면 인기로.
  function goBack() {
    if (app?.isSeedling) navigate("/seedling")
    else if (location.key !== "default") navigate(-1)
    else navigate("/apps/subject")
  }

  useEffect(() => {
    let active = true
    setLoading(true)
    setOwner(null)
    setPractices([])
    setFiles([])
    setSafety(null)
    getSafety(id ?? "").then((v) => {
      if (active) setSafety(v)
    })
    getAppFiles(id ?? "").then((list) => {
      if (active) setFiles(list)
    })
    getPracticesByApp(id ?? "").then((list) => {
      if (active) setPractices(list)
    })
    getApp(id ?? "").then((data) => {
      if (!active) return
      setApp(data)
      setLoading(false)
      // 등록자(owner) 프로필 — 홍보 링크·프로필 모달용. 시드앱은 owner 없음.
      if (data?.ownerId) {
        getProfile(data.ownerId).then((p) => {
          if (active) setOwner(p ?? null)
        })
      }
    })
    return () => {
      active = false
    }
  }, [id])

  // 좋아요·담기 카운트/내 상태 초기화 + 조회수 누적(앱 바뀔 때).
  useEffect(() => {
    if (!app) return
    setLikeCount(app.likeCount)
    setBookmarkCount(app.bookmarkCount)
    setLiked(false)
    setBookmarked(false)
    if (app.locked) return // 잠긴 자료는 조회수·내 상태 불필요
    incrementView(app.id)
    let active = true
    Promise.all([getMyLikedIds(), getMyBookmarkedIds()]).then(([likes, bms]) => {
      if (!active) return
      setLiked(likes.has(app.id))
      setBookmarked(bms.has(app.id))
    })
    return () => {
      active = false
    }
  }, [app?.id])

  // 좋아요/담기 토글 — 낙관적 반영 후 실패 시 원복. 비로그인은 로그인으로.
  async function handleToggleLike() {
    if (!app || busy) return
    if (!user) return navigate("/login")
    const next = !liked
    setLiked(next)
    setLikeCount((c) => c + (next ? 1 : -1))
    setBusy(true)
    try {
      await toggleLike(app.id)
    } catch {
      setLiked(!next)
      setLikeCount((c) => c + (next ? -1 : 1))
    } finally {
      setBusy(false)
    }
  }

  async function handleToggleBookmark() {
    if (!app || busy) return
    if (!user) return navigate("/login")
    const next = !bookmarked
    setBookmarked(next)
    setBookmarkCount((c) => c + (next ? 1 : -1))
    setBusy(true)
    try {
      await toggleBookmark(app.id)
    } catch {
      setBookmarked(!next)
      setBookmarkCount((c) => c + (next ? -1 : 1))
    } finally {
      setBusy(false)
    }
  }

  // 공유 — 지원 브라우저는 네이티브 공유 시트, 아니면 링크 클립보드 복사.
  async function handleShare() {
    if (!app) return
    const url = window.location.href
    const title = displayTitle(app)
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
      } catch {
        // 사용자가 취소한 경우 등 — 무시
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 2000)
    } catch {
      // 클립보드 불가 환경 — 무시
    }
  }

  // 삭제 = 숨김(복구 가능) — 이 프로젝트는 하드 삭제 대신 status='hidden'.
  async function handleDelete() {
    if (!app || deleting) return
    if (
      !window.confirm(
        "이 자료를 완전히 삭제할까요?\n댓글·좋아요·첨부파일·미리보기 영상도 함께 지워지고 되돌릴 수 없어요.\n(잠시 내리기만 하려면 마이페이지 '내 활동'에서 숨기기를 쓰세요.)",
      )
    )
      return
    setDeleteError(null)
    setDeleting(true)
    try {
      await deleteApp(app)
      navigate("/mypage")
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "삭제에 실패했습니다.")
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <p className="text-sm text-muted-foreground">불러오는 중…</p>
      </div>
    )
  }

  if (!app) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          앱을 찾을 수 없습니다
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          요청한 앱(id: {id ?? "?"})이 존재하지 않습니다.
        </p>
        <Link
          to="/apps/subject"
          className="mt-4 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          인기 목록으로
        </Link>
      </div>
    )
  }

  const tags = app.categoryIds
    .map((cid) => getCategory(cid)?.name)
    .filter(Boolean) as string[]

  // 작성자 본인 또는 관리자만 수정 진입(최종 강제는 RLS).
  const canEdit = !!user && (app.ownerId === user.id || isAdmin)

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

      {/* 헤더: 제목 · 개발자 · 조회수 · 태그 */}
      <div className="mt-6">
        {app.isSeedling && (
          <div className="mb-4 rounded-xl bg-brand-soft p-4 text-sm">
            <Link to={seedling.path} className="font-semibold text-primary hover:underline">{seedling.title} · 시작의 기록</Link>
            <p className="mt-2 leading-relaxed text-muted-foreground">{seedling.distinction}</p>
          </div>
        )}
        {/* 공개되지 않은 자료 안내(68) — 작성자·운영진에게만 이 화면이 열린다 */}
        {app.reviewStatus !== "approved" && (
          <div className="mb-4">
            <ReviewNotice app={app} onChecked={() => getApp(app.id).then((data) => data && setApp(data))} />
          </div>
        )}
        <h1 className="text-3xl font-semibold tracking-tight">{displayTitle(app)}</h1>
        {app.summary && (
          <p className="mt-2 text-base text-muted-foreground">{app.summary}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {app.ownerId ? (
            // 등록자 연결: 아바타+이름 클릭 → 프로필 미리보기 모달
            <ProfileTrigger
              userId={app.ownerId}
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <AuthorAvatar
                name={app.authorName || owner?.nickname || "개발자"}
                avatarUrl={owner ? owner.avatarUrl : app.ownerAvatarUrl}
              />
              {app.authorName || owner?.nickname || "개발자"}
            </ProfileTrigger>
          ) : (
            // 시드앱 등 owner 없는 경우는 아바타(이니셜)+텍스트만(의도된 동작)
            <span className="inline-flex items-center gap-1.5">
              <AuthorAvatar name={app.authorName} avatarUrl={null} />
              {app.authorName}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Eye className="size-4" aria-hidden />
            조회 {app.viewCount}
          </span>
          {/* 검증 마크(68) — 앱 링크가 있는 자료만. 같은 줄 오른쪽 끝, 누르면 작은 설명 팝업 */}
          {!app.locked && app.appUrl && (
            <span className="ml-auto">
              <VerifyMarkDetail status={app.verificationStatus} />
            </span>
          )}
        </div>

        {/* 개발자 홍보 링크 — 등록자가 입력한 것만(블로그·인스타·유튜브·사이트) */}
        {owner && <PromoLinks profile={owner} className="mt-3" />}

        {(tags.length > 0 || app.visibility === "teachers") && (
          <ul className="mt-3 flex flex-wrap gap-1">
            {app.visibility === "teachers" && (
              <li className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs text-foreground">
                <Lock className="size-3" aria-hidden />
                교사 전용
              </li>
            )}
            {tags.map((t) => (
              <li
                key={t}
                className="rounded-md border border-border bg-card px-2 py-0.5 text-xs text-secondary-foreground"
              >
                {t}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 썸네일 */}
      <div className="relative mt-6 aspect-video overflow-hidden rounded-lg border bg-surface">
        <AppThumbnail app={app} />
      </div>

      {/* 액션 카드: 앱 열기·수정·좋아요·담기·공유 + 그 아래 이용 조건 줄 */}
      <div className="mt-6 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        {!app.locked && app.appUrl && (
          <a
            href={app.appUrl}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <ExternalLink className="size-4" aria-hidden />앱 열기
          </a>
        )}

        {/* 수정 — 작성자 본인·관리자만 */}
        {canEdit && (
          <Link
            to={`/edit/${app.id}`}
            replace
            className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm font-medium hover:bg-accent"
          >
            <Pencil className="size-4" aria-hidden />
            수정
          </Link>
        )}

        {/* 새싹자료 → 일반 자료방 옮기기 — 작성자 본인·관리자만 */}
        {canEdit && app.isSeedling && (
          <Link
            to={`/edit/${app.id}?move=general`}
            replace
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border bg-card px-4 py-2 text-sm font-medium hover:bg-accent"
          >
            <FolderInput className="size-4" aria-hidden />
            자료방으로 옮기기
          </Link>
        )}

        {/* 좋아요·담기 — 잠긴 자료에선 숨김 */}
        {!app.locked && (
          <>
            {/* 좋아요 — 토글(로그인 필요) */}
            <button
              type="button"
              onClick={handleToggleLike}
              disabled={busy}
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

            {/* 담기(북마크) — 토글(로그인 필요) */}
            <button
              type="button"
              onClick={handleToggleBookmark}
              disabled={busy}
              aria-pressed={bookmarked}
              title={user ? "담기" : "로그인이 필요합니다"}
              className={
                "inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm transition-colors disabled:opacity-60 " +
                (bookmarked
                  ? "border-foreground/30 bg-accent text-foreground"
                  : "bg-card text-muted-foreground hover:bg-accent")
              }
            >
              <Bookmark
                className={"size-4" + (bookmarked ? " fill-current" : "")}
                aria-hidden
              />
              {bookmarkCount}
            </button>
          </>
        )}

        {/* 공유 — 네이티브 공유 시트 / 미지원 시 링크 복사 */}
        <button
          type="button"
          onClick={handleShare}
          title="공유"
          className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {shareCopied ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <Share2 className="size-4" aria-hidden />
          )}
          {shareCopied ? "링크 복사됨" : "공유"}
        </button>
      </div>

      {/* 이용 조건(75) + 처음 등록한 날 — 고른 적 없으면 허락받고 사용 */}
      {!app.locked && (
        <div className="mt-4">
          <LicenseLine license={safety?.license ?? null} createdAt={app.createdAt} />
        </div>
      )}
      </div>

      {/* 안전 확인 정보 — 등록 교사가 입력한 자료만 */}
      {!app.locked && app.appUrl && safety && !isEmptySafety(safety) && (
        <div className="mt-6">
          <SafetyCard safety={safety} />
        </div>
      )}

      {/* 자동 점검 결과(KERIS 필수기준별) — 작성자·운영진에게만 */}
      {canEdit && app.appUrl && (
        <div className="mt-6">
          <CheckReport appId={app.id} refreshKey={`${app.reviewStatus}-${app.verificationStatus}`} />
        </div>
      )}

      {/* 자료 파일 — 카드 전체를 누르면 1분짜리 서명 주소로 내려받는다. */}
      {!app.locked && files.length > 0 && (
        <section className="mt-6" aria-labelledby="app-files-heading">
          <h2 id="app-files-heading" className="mb-3 text-sm font-semibold">첨부파일</h2>
          <ul className="flex flex-wrap gap-2">
            {files.map((file) => (
              <li key={file.path} className="w-full min-w-0 max-w-xs">
                <button
                  type="button"
                  disabled={downloadingFile !== null}
                  aria-label={`${file.name} 다운로드`}
                  aria-busy={downloadingFile === file.path}
                  title={file.name}
                  onClick={async () => {
                    setFileError("")
                    setDownloadingFile(file.path)
                    try {
                      window.location.href = await appFileDownloadUrl(file)
                    } catch {
                      setFileError("파일을 받지 못했어요. 잠시 뒤 다시 시도해 주세요.")
                    } finally {
                      setDownloadingFile(null)
                    }
                  }}
                  className="group flex h-full w-full items-center gap-2 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-60"
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand-soft text-primary">
                      <FileText className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 break-all text-xs font-semibold">{file.name}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {file.name.includes(".") ? file.name.split(".").pop()?.toUpperCase() : "파일"} · {fileSizeLabel(file.size)}
                      </span>
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 flex-col items-center gap-1 text-xs font-medium text-primary">
                    {downloadingFile === file.path ? <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
                    {downloadingFile === file.path ? "준비 중" : "다운로드"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {fileError && <p role="alert" className="mt-2 text-sm text-destructive">{fileError}</p>}
        </section>
      )}

      {/* 잠금 안내 — 교사 전용인데 볼 권한 없음 (본문·댓글 대신) */}
      {app.locked ? (
        <LockedNotice loggedIn={!!user} from={location.pathname} />
      ) : (
        <>
          {/* 교육적 의도 · 활용사례 · 관련 성취기준(35·36) — 입력된 것만, 같은 카드 모양 */}
          <div className="mt-8 grid gap-4 border-t pt-8">
            {app.educationalIntent && (
              <InfoBlock icon={Sprout} title={app.isSeedling ? "나의 시작 이야기" : "교육적 의도"} body={app.educationalIntent} />
            )}
            {app.useCase && (
              <InfoBlock
                icon={app.useCaseType === "expected" ? Lightbulb : School}
                title={app.isSeedling ? "더 해보고 싶은 것 · 도움받고 싶은 점" : app.useCaseType === "expected" ? "예상되는 현장 변화" : "현장 활용 사례"}
                body={app.useCase}
              />
            )}
            {(app.achievementCodes.length > 0 || app.achievementStandards) && (
              <StandardsInfoBlock codes={app.achievementCodes} memo={app.achievementStandards} />
            )}

          </div>

          {/* 개발자 소개 글(블로그형) — HTML 정화 후 렌더.
              위 요약 카드들과 구분되게 "본문 글" 모양: 사이트 공통 초록 막대 제목 + 넓은 여백의 글 카드 */}
          {(!app.isSeedling || Boolean(app.description.trim())) && (
          <section className="mt-10">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold tracking-tight">
              <span aria-hidden className="h-4 w-1 rounded-full bg-primary" />
              이런 학습자료예요
            </h2>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
              {app.description.trim() ? (
                <RichTextViewer html={app.description} />
              ) : (
                <p className="text-sm text-muted-foreground">소개 내용이 없습니다.</p>
              )}
            </div>
          </section>
          )}

          {/* 작성자(또는 관리자) 전용 — 글 하단 수정·삭제 */}
          {canEdit && (
            <div className="mt-8 border-t pt-6">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Link
                  to={`/edit/${app.id}`}
                  replace
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-accent"
                >
                  <Pencil className="size-4" aria-hidden />
                  수정
                </Link>
                {app.isSeedling && (
                  <Link
                    to={`/edit/${app.id}?move=general`}
                    replace
            replace
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-accent"
                  >
                    <FolderInput className="size-4" aria-hidden />
                    자료방으로 옮기기
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex items-center gap-1.5 rounded-md border border-destructive/40 bg-card px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-60"
                >
                  <Trash2 className="size-4" aria-hidden />
                  {deleting ? "삭제 중…" : "삭제"}
                </button>
              </div>
              {deleteError && (
                <p role="alert" className="mt-2 text-right text-sm text-destructive">
                  {deleteError}
                </p>
              )}
            </div>
          )}

          {/* 이 자료를 활용한 수업 사례 */}
          {practices.length > 0 && (
            <section className="mt-10 border-t pt-8">
              <h2 className="text-lg font-semibold tracking-tight">
                이 자료를 활용한 수업 사례{" "}
                <span className="text-muted-foreground">{practices.length}</span>
              </h2>
              <ul className="mt-3 divide-y divide-border border-y border-border">
                {practices.map((p) => (
                  <li key={p.id}>
                    <PracticeRow practice={p} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 댓글 (PRD 4단계) */}
          {app.isSeedling && (
            <aside className="mt-8 rounded-xl bg-brand-soft p-5 text-sm leading-relaxed">
              <h2 className="font-semibold text-primary">응원과 경험을 나눠 주세요</h2>
              <p className="mt-2 text-muted-foreground">{seedling.feedbackHint}</p>
            </aside>
          )}
          <CommentSection target={{ kind: "app", id: app.id }} />
        </>
      )}
    </div>
  )
}

/** 제목 + 여러 줄 글(줄바꿈 보존) 상자. */
function InfoBlock({ icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <DetailSection icon={icon} title={title}>
      <p className="whitespace-pre-wrap text-base leading-relaxed">{body}</p>
    </DetailSection>
  )
}

/** 교사 전용 자료 잠금 안내 — 비로그인은 로그인, 로그인했으면 교사인증센터로. */
function LockedNotice({ loggedIn, from }: { loggedIn: boolean; from: string }) {
  return (
    <section className="mt-8 border-t pt-8">
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card px-6 py-10 text-center">
        <Lock className="size-6 text-muted-foreground" aria-hidden />
        <p className="text-base font-semibold">인증교사만 열람할 수 있는 자료입니다</p>
        <p className="text-sm text-muted-foreground">
          {loggedIn
            ? "교사인증을 받으면 앱 열기·소개 글·댓글을 이용할 수 있어요."
            : "로그인 후 교사인증을 받으면 앱 열기·소개 글·댓글을 이용할 수 있어요."}
        </p>
        {loggedIn ? (
          <Link
            to="/verify"
            className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            교사인증센터로 가기
          </Link>
        ) : (
          <Link
            to="/login"
            state={{ from }}
            className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            로그인하기
          </Link>
        )}
      </div>
    </section>
  )
}

/** 작성자 원형 아바타 — 이미지 있으면 사진, 없으면 이름 이니셜. */
function AuthorAvatar({
  name,
  avatarUrl,
}: {
  name: string
  avatarUrl: string | null
}) {
  const initial = (name || "?").charAt(0).toUpperCase()
  return (
    <span
      className={cn(
        "flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full border text-[10px] font-medium",
        avatarUrl ? AVATAR_PHOTO : avatarTone(name),
      )}
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="size-full object-cover" />
      ) : (
        initial
      )}
    </span>
  )
}
