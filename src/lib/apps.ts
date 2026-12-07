import { supabase } from "@/lib/supabase"
import { getCategory, type CategoryType } from "@/config/categories"

/**
 * 데이터 접근 일원화 지점.
 * 읽기는 뷰 apps_catalog(잠금 마스킹), 쓰기는 apps 테이블(RLS).
 * 화면·컴포넌트는 이 함수들의 반환 모양(App)만 의존하므로 그대로 둔다(BUILD.md 7).
 */

/** 앱 공개 상태. 'hidden' 은 삭제 대신 숨김(본인·관리자만 조회). */
export type AppStatus = "published" | "hidden"

/** 공개 범위. 'teachers' = 인증교사(·작성자·운영진)만 내용 열람 (26_app_visibility.sql). */
export type AppVisibility = "public" | "teachers"

/**
 * 읽기 대상 — 뷰 apps_catalog. 권한 없는 사람에게 교사 전용 자료의
 * app_url·description 을 비워서 주고 locked=true 를 붙인다(잠금 카드).
 * 쓰기(insert/update)는 원본 apps 테이블로 한다.
 */
const CATALOG = "apps_catalog"

/** 활용사례 종류(35). field = 현장 활용 사례, expected = 예상되는 현장 변화, "" = 미입력. */
export type UseCaseType = "" | "field" | "expected"

/** 앱 한 건의 모양. DB 컬럼(snake_case)을 이 camelCase 모양으로 변환해 쓴다. */
export type App = {
  isSeedling: boolean
  id: string
  title: string
  appUrl: string // 새 탭 실행 대상
  thumbnailUrl: string
  authorName: string
  description: string // 블로그형 소개 본문
  categoryIds: string[] // categories.ts 의 id 참조
  viewCount: number
  likeCount: number
  bookmarkCount: number
  createdAt: string
  ownerId: string | null // 등록자(profiles.id). 시드앱은 null.
  status: AppStatus
  sortOrder: number | null // 과목 페이지 수동 정렬값(미지정=null → 최신순으로 뒤)
  visibility: AppVisibility
  locked: boolean // true = 교사 전용인데 볼 권한 없음(appUrl·description 이 비어 있음)
  ownerAvatarUrl: string | null // 작성자 프로필 사진(뷰에서 조인, 28). 없으면 null
  summary: string // 한줄 소개(최대 SUMMARY_MAX 자, 29). 잠긴 자료에서도 공개
  commentCount: number // 삭제 안 된 댓글 수(트리거 집계, 30)
  achievementStandards: string // 관련 성취기준(선택, 35). 잠긴 자료는 ''
  educationalIntent: string // 교육적 의도(35). 잠긴 자료는 ''
  useCaseType: UseCaseType // 활용사례 종류(35)
  useCase: string // 활용사례 본문(35). 잠긴 자료는 ''
  achievementCodes: string[] // 관련 성취기준 코드, 순서 있음(36). 잠긴 자료는 []
  previewUrl: string | null // 카드 미리보기 영상 공개 주소(선택, 53). 잠긴 자료·없으면 null
  reviewStatus: ReviewStatus // 게시 상태(68). approved 만 공개 목록에 보인다
  verificationStatus: VerificationStatus // 검증 마크(68)
}

/** 게시 상태(68): 점검 대기 · 자동 보류 · 보완 요청 · 공개 · 게시 중단 */
export type ReviewStatus = "pending" | "held" | "changes_requested" | "approved" | "suspended"
/** 검증 마크(68): 점검 미확인 · 자동 점검 확인 · 검토 중 · 재검증 필요 */
export type VerificationStatus = "unverified" | "verified" | "reviewing" | "reverify"

/** DB row(snake_case) → App(camelCase) 변환. */
export type AppRow = {
  is_seedling?: boolean
  id: string
  title: string
  app_url: string
  thumbnail_url: string
  author_name: string
  description: string
  category_ids: string[]
  view_count: number
  like_count: number
  bookmark_count: number
  created_at: string
  owner_id: string | null
  status: AppStatus
  sort_order: number | null
  visibility?: AppVisibility // 26 미적용 DB 대비 optional
  locked?: boolean // 뷰에만 있음(원본 테이블 쓰기 결과엔 없음 → false)
  owner_avatar_url?: string | null // 뷰에만 있음(28)
  summary?: string // 29 미적용 DB 대비 optional
  comment_count?: number // 30 미적용 DB 대비 optional
  achievement_standards?: string // 35 미적용 DB 대비 optional
  educational_intent?: string
  use_case_type?: UseCaseType
  use_case?: string
  achievement_codes?: string[] // 36 미적용 DB 대비 optional
  preview_url?: string | null // 53 미적용 DB 대비 optional
  review_status?: ReviewStatus // 68 미적용 DB 대비 optional
  verification_status?: VerificationStatus
}

export function mapRow(row: AppRow): App {
  return {
    isSeedling: row.is_seedling ?? false,
    id: row.id,
    title: row.title,
    appUrl: row.app_url,
    thumbnailUrl: row.thumbnail_url,
    authorName: row.author_name,
    description: row.description,
    categoryIds: row.category_ids ?? [],
    viewCount: row.view_count,
    likeCount: row.like_count,
    bookmarkCount: row.bookmark_count,
    createdAt: row.created_at,
    ownerId: row.owner_id ?? null,
    status: row.status,
    sortOrder: row.sort_order ?? null,
    visibility: row.visibility ?? "public",
    locked: row.locked ?? false,
    ownerAvatarUrl: row.owner_avatar_url ?? null,
    summary: row.summary ?? "",
    commentCount: row.comment_count ?? 0,
    achievementStandards: row.achievement_standards ?? "",
    educationalIntent: row.educational_intent ?? "",
    useCaseType: row.use_case_type ?? "",
    useCase: row.use_case ?? "",
    achievementCodes: row.achievement_codes ?? [],
    previewUrl: row.preview_url ?? null,
    reviewStatus: row.review_status ?? "approved",
    verificationStatus: row.verification_status ?? "unverified",
  }
}

/**
 * 과목 페이지 정렬 비교자 — 수동 순서(sort_order) 우선, 미지정은 뒤로(최신순).
 * 운영진이 정한 순서를 앞에 두고, 아직 순서 없는 앱은 created_at 내림차순으로 이어 붙인다.
 */
function byManualOrder(a: App, b: App): number {
  const ao = a.sortOrder
  const bo = b.sortOrder
  if (ao != null && bo != null) return ao - bo
  if (ao != null) return -1 // 순서 지정된 것이 앞
  if (bo != null) return 1
  return a.createdAt < b.createdAt ? 1 : -1 // 둘 다 미지정 → 최신순
}

/** 전체 앱 목록 (최신순). 공개(published)만 — RLS 와 별개로 명시적 이중 안전. */
export async function getApps(includeSeedling = false): Promise<App[]> {
  const { data, error } = await supabase
    .from(CATALOG)
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false })

  if (error) {
    console.error("[apps] getApps 실패:", error.message)
    return []
  }
  return (data as AppRow[]).map(mapRow).filter((app) => includeSeedling || !app.isSeedling)
}

/** 새싹자료 목록. 기존 카탈로그의 공개 범위·잠금 처리를 그대로 따른다. */
export async function getSeedlingApps(): Promise<App[]> {
  const { data, error } = await supabase
    .from(CATALOG)
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false })
  if (error) throw error
  // 61 적용 전에는 구분 칸이 없어 빈 목록으로 표시한다.
  return (data as AppRow[]).map(mapRow).filter((app) => app.isSeedling)
}

/** id 로 단일 앱. */
export async function getApp(id: string): Promise<App | undefined> {
  const { data, error } = await supabase
    .from(CATALOG)
    .select("*")
    .eq("id", id)
    .maybeSingle()

  if (error) {
    console.error("[apps] getApp 실패:", error.message)
    return undefined
  }
  return data ? mapRow(data as AppRow) : undefined
}

/** 여러 id 의 앱(주어진 id 순서 유지) — 마이페이지 담기/좋아요 목록용. 공개 상태만. */
export async function getAppsByIds(ids: string[]): Promise<App[]> {
  if (ids.length === 0) return []
  const { data, error } = await supabase
    .from(CATALOG)
    .select("*")
    .in("id", ids)
    .eq("status", "published")

  if (error) {
    console.error("[apps] getAppsByIds 실패:", error.message)
    return []
  }
  const byId = new Map((data as AppRow[]).map((r) => [r.id, mapRow(r)]))
  return ids.map((id) => byId.get(id)).filter((a): a is App => !!a)
}

/**
 * 표시용 제목 — 샘플(시드) 앱은 제목 앞에 "(샘플)" 을 붙인다.
 * 샘플 판별 = 등록자(owner) 없음(시드앱만 owner_id=null). 실제 등록 앱은 그대로.
 * DB 제목은 건드리지 않는다(편집 시 이중 접두어 방지).
 */
export function displayTitle(app: App): string {
  return app.ownerId === null ? `(샘플) ${app.title}` : app.title
}

/**
 * 인기 점수 — 담기(2) + 좋아요(1) 가중합 (트랙 B-4).
 * 담기가 더 강한 관심 신호라 가중치를 높게. (조회수는 어뷰징 여지가 커 제외)
 * 현재 카운트는 시드값 + 실제 누적이 섞여 있다.
 */
export function popularityScore(a: App): number {
  return a.bookmarkCount * 2 + a.likeCount
}

/** 인기 목록 공통 정렬: 인기 점수 내림차순, 동점은 최신순. */
export function comparePopularApps(a: App, b: App): number {
  return popularityScore(b) - popularityScore(a) || b.createdAt.localeCompare(a.createdAt)
}

/** 특정 카테고리(과목·업무 id)에 속한 앱만 (수동 순서 → 최신순). */
export async function getAppsByCategory(categoryId: string): Promise<App[]> {
  const apps = await getApps()
  return apps.filter((a) => a.categoryIds.includes(categoryId)).sort(byManualOrder)
}

/**
 * 특정 등록자(owner)의 공개 앱 목록 (최신순) — 프로필 모달 "작성 글 보기"용.
 * getApps 가 published 만 돌려주므로 남의 숨김앱은 노출되지 않는다.
 */
export async function getAppsByOwner(ownerId: string): Promise<App[]> {
  const apps = await getApps(true)
  return apps.filter((a) => a.ownerId === ownerId)
}

/** 카테고리 타입('subject' | 'work')에 속한 앱만 (수동 순서 → 최신순). */
export async function getAppsByType(type: CategoryType): Promise<App[]> {
  const apps = await getApps()
  return apps
    .filter((a) => a.categoryIds.some((id) => getCategory(id)?.type === type))
    .sort(byManualOrder)
}

/**
 * 과목 목록 수동 재정렬(운영진). orderedIds 순서대로 sort_order 를 0,1,2… 로 저장한다.
 * 현재 sort_order 와 다른 행만 갱신(불필요한 쓰기 최소화). 권한은 RLS(staff)가 강제.
 * 전역 단일 순서 모델 — 같은 앱이 여러 과목에 속하면 마지막 정렬이 우선한다(드문 경우).
 */
export async function reorderApps(orderedApps: App[]): Promise<void> {
  const changed = orderedApps
    .map((app, i) => ({ app, i }))
    .filter(({ app, i }) => app.sortOrder !== i)

  const results = await Promise.all(
    changed.map(({ app, i }) =>
      supabase.from("apps").update({ sort_order: i }).eq("id", app.id),
    ),
  )
  const failed = results.find((r) => r.error)
  if (failed?.error) throw failed.error
}

// ── 쓰기(등록) — 3단계 묶음 F-1 ─────────────────────────────
// 인증교사만 등록 가능(RLS 가 최종 강제). 삭제는 없고 status='hidden' 으로 숨김.

const THUMBNAIL_BUCKET = "app-thumbnails"
export const THUMBNAIL_MAX_BYTES = 2 * 1024 * 1024 // 2MB (버킷 정책과 동일)
export const THUMBNAIL_MIME = ["image/png", "image/jpeg", "image/webp", "image/gif"]

async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  return data.session?.user.id ?? null
}

/** 한줄 소개 최대 글자 수 — DB check(29_app_summary.sql)와 같은 값. */
export const SUMMARY_MAX = 40

/** 글자 수(DB char_length 와 같은 기준 — 유니코드 코드포인트). */
export function charCount(text: string): number {
  return Array.from(text).length
}

/**
 * 카드에 보여 줄 한 문장. 한줄 소개가 비어 있으면(예전 글·선택 입력 시절)
 * 교육적 의도 → 본문 순으로 첫 문장을 대신 쓴다. 화면 표시용일 뿐 DB 는 건드리지 않는다.
 * 잠긴 자료는 의도·본문이 '' 이라 그대로 빈 문자열.
 */
export function cardSummary(app: App): string {
  if (app.summary.trim()) return app.summary
  return firstSentence(app.educationalIntent) || firstSentence(htmlText(app.description))
}

function htmlText(html: string): string {
  if (!html) return ""
  return new DOMParser().parseFromString(html, "text/html").body.textContent ?? ""
}

function firstSentence(text: string): string {
  const t = text.replace(/\s+/g, " ").trim()
  if (!t) return ""
  // 마침표·물음표·느낌표(+공백)에서 끊는다. 없으면 통째로(카드에서 2줄로 잘린다).
  const m = t.match(/^.+?[.!?。](?=\s|$)/)
  return m ? m[0] : t
}

function cleanSummary(text: string): string {
  const s = text.trim()
  if (charCount(s) > SUMMARY_MAX)
    throw new Error(`한줄 소개는 ${SUMMARY_MAX}자 이내로 입력하세요.`)
  return s
}

/** 등록/수정 입력. id·owner_id·status·집계수는 코드/RLS 가 정한다. */
export type AppInput = {
  isSeedling?: boolean
  title: string
  appUrl: string
  thumbnailUrl: string
  authorName: string
  description: string
  categoryIds: string[] // 상위+하위 분류 id 를 함께 넣는다
  visibility: AppVisibility
  summary: string
  achievementStandards: string
  educationalIntent: string
  useCaseType: UseCaseType
  useCase: string
  achievementCodes: string[]
  /** 첨부 파일(51, 최대 APP_FILE_LIMIT 개). undefined = 그대로 */
  files?: AppFile[]
  /** 미리보기 영상 주소(53). undefined = 그대로, null = 빼기 */
  previewUrl?: string | null
}

/** 자료에 단 파일 한 개(50·51). 비공개 버킷 app-files 의 경로와 원래 이름·크기 */
export type AppFile = { path: string; name: string; size: number }

const APP_FILE_BUCKET = "app-files"
export const APP_FILE_MAX_BYTES = 10 * 1024 * 1024 // 10MB (버킷·DB 검사와 동일)
export const APP_FILE_LIMIT = 3 // 자료 하나에 올릴 수 있는 파일 수(51 검사와 동일)
/** 올릴 수 있는 확장자 → 저장할 형식. 한글 파일은 브라우저가 형식을 비워 주는 일이 많아 확장자로 정한다 */
export const APP_FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  hwp: "application/x-hwp",
  hwpx: "application/vnd.hancom.hwpx",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  zip: "application/zip",
  ttf: "font/ttf",
}

/** 파일 올리기 → 경로 app-files/<uid>/<uuid>.<ext>. 자료 저장 전에 부른다 */
export async function uploadAppFile(file: File): Promise<AppFile> {
  const uid = await currentUserId()
  if (!uid) throw new Error("로그인이 필요합니다.")
  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  const contentType = APP_FILE_TYPES[ext]
  if (!contentType) throw new Error("PDF·한글·파워포인트·워드·엑셀·zip·TTF 파일만 올릴 수 있습니다.")
  if (file.size > APP_FILE_MAX_BYTES) throw new Error("파일은 10MB 이하만 올릴 수 있습니다.")

  const path = `${uid}/${crypto.randomUUID()}.${ext}`
  // SDK는 File 업로드 시 옵션보다 파일 자체의 MIME을 사용하므로 함께 맞춘다.
  const uploadFile = new File([file], file.name, { type: contentType })
  const { error } = await supabase.storage
    .from(APP_FILE_BUCKET)
    .upload(path, uploadFile, { contentType, upsert: false })
  if (error) throw error
  return { path, name: file.name.slice(0, 200), size: file.size }
}

/** 파일 지우기(바꾸거나 뺀 뒤 이전 파일 정리). 실패해도 자료 저장에는 영향 없음 */
export async function removeAppFile(path: string) {
  await supabase.storage.from(APP_FILE_BUCKET).remove([path])
}

/** 자료의 파일 목록. 잠긴 자료·51 미적용 DB 는 빈 배열(apps RLS 가 잠금을 판단) */
export async function getAppFiles(id: string): Promise<AppFile[]> {
  const { data, error } = await supabase.from("apps").select("files").eq("id", id).maybeSingle()
  if (error || !Array.isArray(data?.files)) return []
  return data.files as AppFile[]
}

/** 내려받기용 1분짜리 서명 주소(원래 파일 이름으로 받아진다) */
export async function appFileDownloadUrl(file: AppFile): Promise<string> {
  const { data, error } = await supabase.storage
    .from(APP_FILE_BUCKET)
    .createSignedUrl(file.path, 60, { download: file.name })
  if (error) throw error
  return data.signedUrl
}

/**
 * 썸네일 업로드 → 공개 URL 반환. 경로 app-thumbnails/<uid>/<uuid>.<ext>.
 * RLS 가 본인 폴더만 허용하므로 폴더 첫 칸은 반드시 uid.
 */
export async function uploadThumbnail(file: File): Promise<string> {
  const uid = await currentUserId()
  if (!uid) throw new Error("로그인이 필요합니다.")
  if (!THUMBNAIL_MIME.includes(file.type))
    throw new Error("이미지(PNG·JPG·WebP·GIF) 파일만 업로드할 수 있습니다.")
  if (file.size > THUMBNAIL_MAX_BYTES)
    throw new Error("썸네일은 2MB 이하만 업로드할 수 있습니다.")

  const ext = file.name.split(".").pop()?.toLowerCase() || "bin"
  const path = `${uid}/${crypto.randomUUID()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from(THUMBNAIL_BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: false })
  if (uploadError) throw uploadError

  const { data } = supabase.storage.from(THUMBNAIL_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

const PREVIEW_BUCKET = "app-previews"
export const PREVIEW_MAX_BYTES = 5 * 1024 * 1024 // 5MB (53 버킷 정책과 동일)
export const PREVIEW_MAX_SECONDS = 15
const PREVIEW_MIME = ["video/mp4", "video/webm"]

/** 영상 길이(초). 읽지 못하면 NaN */
function videoSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement("video")
    video.preload = "metadata"
    video.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(video.duration) }
    video.onerror = () => { URL.revokeObjectURL(url); resolve(NaN) }
    video.src = url
  })
}

/** 올리기 직전 최종 검사. 문제가 있으면 안내 문구, 괜찮으면 null */
export async function checkPreviewVideo(file: File): Promise<string | null> {
  if (!PREVIEW_MIME.includes(file.type)) return "MP4 또는 WebM 영상만 올릴 수 있어요."
  if (file.size > PREVIEW_MAX_BYTES) return "미리보기 영상은 5MB 이하만 올릴 수 있어요."
  const sec = await videoSeconds(file)
  // 브라우저에서 줄인 WebM 은 길이 정보가 없어 Infinity 로 읽힌다(원본에서 이미 길이를 확인함)
  if (Number.isNaN(sec)) return "영상을 읽지 못했어요. 다른 파일로 해 주세요."
  if (sec !== Infinity && sec > PREVIEW_MAX_SECONDS + 0.5) return `미리보기 영상은 ${PREVIEW_MAX_SECONDS}초 이내로 해 주세요.`
  return null
}

/** 받는 원본 크기 상한(화면 녹화 원본은 15초에 수십 MB). 줄인 뒤 5MB 이하로 올린다 */
export const PREVIEW_SOURCE_MAX_BYTES = 200 * 1024 * 1024
/** 받는 원본 길이 상한. 15초가 넘으면 선생님이 장면(구간)을 골라 이어 붙여 15초 이내로 담는다 */
export const PREVIEW_SOURCE_MAX_SECONDS = 5 * 60
const SHRINK_WIDTH = 640
const SHRINK_BITRATE = 800_000 // 15초 ≈ 1.5MB

/** 원본에서 담을 장면 하나 [시작 초, 끝 초] */
export type PreviewSegment = [number, number]

/** 고른 원본을 받을 수 있는지 보고 길이(초)를 돌려준다. 문제가 있으면 안내 문구를 담아 throw */
export async function inspectPreviewSource(file: File): Promise<number> {
  if (!file.type.startsWith("video/")) throw new Error("영상 파일만 올릴 수 있어요.")
  if (file.size > PREVIEW_SOURCE_MAX_BYTES) throw new Error("영상이 너무 커요(200MB 이하). 더 짧게 녹화해 주세요.")
  const sec = await videoSeconds(file)
  if (!Number.isFinite(sec)) throw new Error("이 영상은 브라우저에서 열 수 없어요. MP4로 다시 저장해 주세요.")
  if (sec > PREVIEW_SOURCE_MAX_SECONDS) throw new Error("영상이 너무 길어요(5분 이내). 더 짧게 녹화해 주세요.")
  return sec
}

/**
 * 원본에서 고른 장면들을 순서대로 이어 올릴 수 있는 미리보기로 만든다. 문제가 있으면 안내 문구를 담아 throw.
 * 장면이 원본 통째(15초 이내)이고 작은 MP4·WebM 이면 그대로, 아니면 브라우저 안에서
 * 가로 640px·낮은 화질로 다시 녹화한다(canvas + MediaRecorder). 담는 길이만큼 걸린다.
 */
export async function preparePreviewVideo(
  file: File,
  duration: number,
  segments: PreviewSegment[],
  onProgress: (ratio: number) => void,
): Promise<File> {
  const total = segments.reduce((sum, [s, e]) => sum + (e - s), 0)
  if (total <= 0) throw new Error("담을 장면을 하나 이상 골라 주세요.")
  if (total > PREVIEW_MAX_SECONDS + 0.5) throw new Error(`고른 장면을 합쳐 ${PREVIEW_MAX_SECONDS}초 이내로 해 주세요.`)
  const whole = segments.length === 1 && segments[0][0] === 0 && segments[0][1] >= duration
  if (whole && PREVIEW_MIME.includes(file.type) && file.size <= PREVIEW_MAX_BYTES) return file

  const out = await shrinkVideo(file, segments, total, onProgress)
  if (out.size > PREVIEW_MAX_BYTES) throw new Error("줄여도 5MB가 넘어요. 더 짧게 골라 주세요.")
  return out
}

/**
 * 장면마다 그 위치로 옮겨 소리 없이 재생하며 작은 캔버스에 그려 녹화하고,
 * 장면 사이에는 녹화를 잠깐 멈춰(pause/resume) 하나의 영상으로 잇는다.
 */
function shrinkVideo(
  file: File,
  segments: PreviewSegment[],
  total: number,
  onProgress: (ratio: number) => void,
): Promise<File> {
  const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"].find(
    (m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m),
  )
  if (!mime) return Promise.reject(new Error("이 브라우저에서는 영상을 줄일 수 없어요. 크롬에서 해 주세요."))

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement("video")
    video.muted = true
    video.playsInline = true
    video.src = url
    const fail = () => { URL.revokeObjectURL(url); reject(new Error("영상을 줄이지 못했어요. 다른 파일로 해 주세요.")) }
    video.onerror = fail

    video.onloadedmetadata = () => {
      const scale = Math.min(1, SHRINK_WIDTH / video.videoWidth)
      const canvas = document.createElement("canvas")
      canvas.width = Math.round((video.videoWidth * scale) / 2) * 2
      canvas.height = Math.round((video.videoHeight * scale) / 2) * 2
      const ctx = canvas.getContext("2d")
      if (!ctx) return fail()

      const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: mime, videoBitsPerSecond: SHRINK_BITRATE })
      const chunks: Blob[] = []
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      recorder.onstop = () => {
        URL.revokeObjectURL(url)
        const type = mime.split(";")[0]
        resolve(new File(chunks, `preview.${type === "video/webm" ? "webm" : "mp4"}`, { type }))
      }

      let index = 0 // 지금 담는 장면
      let done = 0 // 끝낸 장면들의 길이 합
      // 영상 프레임마다 그린다(지원 안 하면 화면 새로 고침마다)
      const next = () =>
        "requestVideoFrameCallback" in video ? video.requestVideoFrameCallback(draw) : requestAnimationFrame(draw)

      const endSegment = () => {
        // 그리기와 ended 이벤트가 겹쳐 두 번 불려도 한 번만 넘어가게(녹화 중일 때만)
        if (recorder.state !== "recording") return
        video.pause()
        const [s, e] = segments[index]
        done += e - s
        index += 1
        if (index >= segments.length) {
          onProgress(1)
          recorder.stop()
        } else {
          recorder.pause()
          startSegment()
        }
      }
      function draw() {
        if (recorder.state !== "recording") return
        const [s, e] = segments[index]
        ctx!.drawImage(video, 0, 0, canvas.width, canvas.height)
        onProgress(Math.min(1, (done + Math.max(0, video.currentTime - s)) / total))
        if (video.ended || video.currentTime >= e) endSegment()
        else next()
      }
      // 장면 시작 위치로 옮긴 뒤 첫 화면을 그리고 녹화를 시작(또는 이어서)한다
      function startSegment() {
        video.onseeked = () => {
          video.onseeked = null
          ctx!.drawImage(video, 0, 0, canvas.width, canvas.height)
          if (recorder.state === "inactive") recorder.start()
          else recorder.resume()
          video.play().then(draw, fail)
        }
        video.currentTime = segments[index][0]
      }
      video.onended = endSegment
      startSegment()
    }
  })
}

/** 미리보기 영상 올리기 → 공개 주소. 경로 app-previews/<uid>/<uuid>.<ext> (53, 본인 폴더만) */
export async function uploadPreview(file: File): Promise<string> {
  const uid = await currentUserId()
  if (!uid) throw new Error("로그인이 필요합니다.")
  const problem = await checkPreviewVideo(file)
  if (problem) throw new Error(problem)
  const path = `${uid}/${crypto.randomUUID()}.${file.type === "video/webm" ? "webm" : "mp4"}`
  const { error } = await supabase.storage
    .from(PREVIEW_BUCKET)
    .upload(path, file, { cacheControl: "3600", contentType: file.type, upsert: false })
  if (error) throw error
  return supabase.storage.from(PREVIEW_BUCKET).getPublicUrl(path).data.publicUrl
}

/** 이전 미리보기 영상 지우기(바꾸거나 뺀 뒤). 공개 주소에서 경로를 뽑는다. 실패해도 자료 저장엔 영향 없음 */
export async function removePreview(publicUrl: string) {
  const marker = `/${PREVIEW_BUCKET}/`
  const i = publicUrl.indexOf(marker)
  if (i < 0) return
  await supabase.storage.from(PREVIEW_BUCKET).remove([publicUrl.slice(i + marker.length)])
}

/** 새 앱 등록. id 는 uuid 자동생성, owner_id=본인, status='published'(RLS 가 인증교사 강제). */
export async function createApp(input: AppInput): Promise<App> {
  const uid = await currentUserId()
  if (!uid) throw new Error("로그인이 필요합니다.")

  const title = input.title.trim()
  const appUrl = input.appUrl.trim()
  if (title === "") throw new Error("제목을 입력하세요.")
  if (appUrl === "" && !input.files?.length) throw new Error("웹앱 주소나 파일 중 하나는 넣어 주세요.")
  if (input.categoryIds.length === 0)
    throw new Error("분류를 한 개 이상 선택하세요.")

  const { data, error } = await supabase
    .from("apps")
    .insert({
      id: crypto.randomUUID(),
      title,
      app_url: appUrl,
      thumbnail_url: input.thumbnailUrl,
      author_name: input.authorName.trim(),
      description: input.description,
      category_ids: input.categoryIds,
      visibility: input.visibility,
      summary: cleanSummary(input.summary),
      achievement_standards: input.achievementStandards.trim(),
      educational_intent: input.educationalIntent.trim(),
      use_case_type: input.useCase.trim() ? input.useCaseType : "",
      use_case: input.useCase.trim(),
      achievement_codes: input.achievementCodes,
      owner_id: uid,
      status: "published",
      ...(input.isSeedling ? { is_seedling: true } : {}),
      ...(input.files?.length ? { files: input.files } : {}),
      ...(input.previewUrl ? { preview_url: input.previewUrl } : {}),
    })
    .select()
    .single()

  // 42501 = 등록 권한 없음(RLS): 교사 인증이 없거나 자료 등록 준수 서약에 동의하지 않음(66)
  if (error?.code === "42501")
    throw new Error("자료를 등록할 권한이 없습니다. 교사 인증과 자료 등록 준수 서약 동의를 확인해 주세요.")
  if (error) throw error
  return mapRow(data as AppRow)
}

/** 본인 앱 내용 수정(RLS: owner_id=본인 또는 관리자). 부분 갱신. */
export async function updateApp(
  id: string,
  patch: Partial<AppInput>,
): Promise<App> {
  const row: Record<string, unknown> = {}
  if (patch.title !== undefined) row.title = patch.title.trim()
  if (patch.appUrl !== undefined) row.app_url = patch.appUrl.trim()
  if (patch.thumbnailUrl !== undefined) row.thumbnail_url = patch.thumbnailUrl
  if (patch.authorName !== undefined) row.author_name = patch.authorName.trim()
  if (patch.description !== undefined) row.description = patch.description
  if (patch.categoryIds !== undefined) row.category_ids = patch.categoryIds
  if (patch.visibility !== undefined) row.visibility = patch.visibility
  if (patch.summary !== undefined) row.summary = cleanSummary(patch.summary)
  if (patch.achievementStandards !== undefined)
    row.achievement_standards = patch.achievementStandards.trim()
  if (patch.educationalIntent !== undefined) row.educational_intent = patch.educationalIntent.trim()
  if (patch.useCase !== undefined) {
    row.use_case = patch.useCase.trim()
    row.use_case_type = patch.useCase.trim() ? (patch.useCaseType ?? "field") : ""
  }
  if (patch.achievementCodes !== undefined) row.achievement_codes = patch.achievementCodes
  if (patch.files !== undefined) row.files = patch.files
  if (patch.previewUrl !== undefined) row.preview_url = patch.previewUrl
  if (patch.isSeedling !== undefined) row.is_seedling = patch.isSeedling

  const { data, error } = await supabase
    .from("apps")
    .update(row)
    .eq("id", id)
    .select()
    .single()

  if (error) throw error
  return mapRow(data as AppRow)
}

/** 썸네일·본문 그림(app-thumbnails 공개 버킷) 지우기. 공개 주소에서 경로를 뽑는다. 본인 폴더만 지워지고 실패해도 무시 */
export async function removeThumbnail(publicUrl: string) {
  const marker = `/${THUMBNAIL_BUCKET}/`
  const i = publicUrl.indexOf(marker)
  if (i < 0) return
  await supabase.storage.from(THUMBNAIL_BUCKET).remove([publicUrl.slice(i + marker.length)])
}

/**
 * 자료 완전 삭제(59, RLS: 작성자 본인 또는 관리자). 댓글·좋아요·담기·알림은 DB 가 함께 지운다.
 * 지운 뒤 저장소 파일(첨부·미리보기 영상·썸네일)도 정리한다(본인 폴더만, 실패해도 삭제는 끝난 것).
 */
export async function deleteApp(app: App): Promise<void> {
  const files = await getAppFiles(app.id)
  const { data, error } = await supabase.from("apps").delete().eq("id", app.id).select("id")
  if (error) throw error
  if (!data?.length) throw new Error("삭제하지 못했어요. 본인이 올린 자료인지 확인해 주세요.")
  await Promise.allSettled([
    ...files.map((f) => removeAppFile(f.path)),
    app.previewUrl ? removePreview(app.previewUrl) : Promise.resolve(),
    removeThumbnail(app.thumbnailUrl),
  ])
}

/** 숨김/복구. 삭제 대신 status 토글(RLS: 본인 또는 관리자). */
export async function setAppStatus(id: string, status: AppStatus): Promise<App> {
  const { data, error } = await supabase
    .from("apps")
    .update({ status })
    .eq("id", id)
    .select()
    .single()

  if (error) throw error
  return mapRow(data as AppRow)
}

/**
 * 전체 앱(숨김 포함, 모든 등록자, 최신순) — 관리자 페이지(/admin)용.
 * status 필터 없이 가져온다. RLS(12_apps_owner.sql)의 is_admin() SELECT 가
 * 관리자에게만 숨김·타인 앱 조회를 허용하므로, 비관리자가 호출하면 published 만 온다.
 */
export async function getAllApps(): Promise<App[]> {
  const { data, error } = await supabase
    .from(CATALOG)
    .select("*")
    .order("created_at", { ascending: false })

  if (error) {
    console.error("[apps] getAllApps 실패:", error.message)
    return []
  }
  return (data as AppRow[]).map(mapRow)
}

/** 내가 등록한 앱(숨김 포함, 최신순) — 마이페이지용. */
export async function getMyApps(): Promise<App[]> {
  const uid = await currentUserId()
  if (!uid) return []

  const { data, error } = await supabase
    .from(CATALOG)
    .select("*")
    .eq("owner_id", uid)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("[apps] getMyApps 실패:", error.message)
    return []
  }
  return (data as AppRow[]).map(mapRow)
}
