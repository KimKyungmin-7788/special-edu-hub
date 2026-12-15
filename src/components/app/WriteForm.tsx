import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react"
import { Link, useNavigate } from "react-router-dom"
import { Crop, ImagePlus, Search, Sparkles, X } from "lucide-react"
import {
  getCategory,
  getSubcategories,
  subjectCategories,
  workCategories,
} from "@/config/categories"
import {
  createApp,
  getAppFiles,
  removeAppFile,
  removePreview,
  updateApp,
  uploadAppFile,
  uploadPreview,
  uploadThumbnail,
  THUMBNAIL_MIME,
  type App,
  type AppFile,
  type AppVisibility,
  type UseCaseType,
  SUMMARY_MAX,
  charCount,
} from "@/lib/apps"
import { SubcategorySelect } from "@/components/app/SubcategorySelect"
import { AppFileField, type FileItem } from "@/components/app/AppFileField"
import { AppPreviewField } from "@/components/app/AppPreviewField"
import { RichTextEditor } from "@/components/app/RichTextEditor"
import { ThumbnailCropper } from "@/components/app/ThumbnailCropper"
import { StandardsFinderModal } from "@/components/app/StandardsFinderModal"
import { SelectedStandards } from "@/components/app/SelectedStandards"
import { StandardsManualModal } from "@/components/app/StandardsManualModal"
import { SafetyFields } from "@/components/app/SafetyFields"
import { LicenseFields } from "@/components/app/LicenseFields"
import { useAuth } from "@/lib/auth"
import { useAutoDraft } from "@/lib/writingDrafts"
import { DraftResume, DraftStatus } from "@/components/common/DraftResume"
import { safetyText } from "@/config/safety"
import { EMPTY_SAFETY, getSafety, requestSafetyCheck, sameSafety, saveSafety, type Safety } from "@/lib/safety"
import {
  CharCounter,
  FormField,
  FormPanel,
  SelectBox,
  fieldInput,
  fieldTextarea,
} from "@/components/form/FormParts"

const VISIBILITY_OPTIONS: { value: AppVisibility; label: string }[] = [
  { value: "public", label: "전체 공개" },
  { value: "teachers", label: "인증교사만" },
]

/** 활용사례 안내 — '예상되는 현장 변화'는 2026-10-05 폼에서 뺐다(기존 자료의 값은 그대로 둔다). */
const USE_CASE_HINT =
  "수업이나 업무에서 실제로 써 보니 어땠는지, 학생 반응과 함께 구체적으로 적어 주세요."

const INTENT_MAX = 1000
const USE_CASE_MAX = 2000
const THUMB_MAX_BYTES = 2 * 1024 * 1024 // 2MB — 올라가는 결과물 한도(버킷·lib 와 동일)
const THUMB_SOURCE_MAX_BYTES = 20 * 1024 * 1024 // 원본 사진 한도 — 자르기 창에서 1280×720 으로 줄인 뒤 올린다

/** 글자 수 제한까지만 받는다(유니코드 기준). */
const clip = (text: string, max: number) => Array.from(text).slice(0, max).join("")

/** 작성 중인 자료(86)에 저장하는 칸. 썸네일·자료 파일·미리보기 영상처럼 아직 올리지 않은 파일은 저장하지 않는다. */
type AppDraft = {
  primaryId: string; subIds: string[]; relatedId: string; relatedSubIds: string[]
  title: string; appUrl: string; summary: string; achievementCodes: string[]
  intent: string; useCase: string; content: string; visibility: AppVisibility; safety: Safety
}
const appHasContent = (d: AppDraft) =>
  [d.title, d.appUrl, d.summary, d.intent, d.useCase].some((v) => v.trim() !== "") ||
  d.content.replace(/<[^>]*>/g, "").trim() !== "" || /<img/i.test(d.content) || d.achievementCodes.length > 0

/**
 * 자료 등록/수정 폼 (2026-09-29 개편).
 * 순서: 앱 이름 → 앱 링크 → 한줄 설명(+성취기준 찾기) → 카테고리(교과·하위 주제·관련 성취기준·연관 교과)
 *       → 교육적 의도(필수) → 활용사례(선택) → 자세한 설명 → 썸네일 → 공개 범위.
 * 관련 성취기준은 검색 모달·직접 입력 모달로 고른 코드 목록만 받는다(35의 자유 입력 메모 칸은 뺐다 —
 * 기존 메모 값은 수정 때 건드리지 않고 상세 페이지에는 그대로 보인다).
 * 교과는 진입 경로(categoryId)에서 미리 골라져 오지만 폼에서 바꿀 수 있다.
 * 저장되는 category_ids = [교과, ...하위 주제, (연관 교과, ...그 하위 주제)] — 첫 번째가 대표.
 * 작성자 이름은 계정 닉네임(defaultAuthorName)을 자동으로 쓴다(수정 때는 기존 이름 유지).
 * app 이 주어지면 수정 모드. 제출 성공 시 해당 글(/app/:id)로 이동.
 */
export function WriteForm({
  categoryId,
  defaultAuthorName = "",
  isSeedling: seedlingMode = false,
  app,
  moveToGeneral = false,
  initialCodes = [],
}: {
  categoryId: string
  defaultAuthorName?: string
  isSeedling?: boolean
  /** 주어지면 수정 모드. */
  app?: App
  /** 새싹자료를 일반 자료방으로 옮기기: 일반 자료 칸으로 보여 주고, 저장하면 새싹 구분을 푼다. */
  moveToGeneral?: boolean
  /** 새 글에 미리 골라 둘 성취기준 코드(빈칸 지도의 '이 성취기준으로 자료 올리기'에서 ?code=) */
  initialCodes?: string[]
}) {
  const navigate = useNavigate()
  const isEdit = app != null
  const moving = moveToGeneral && !!app?.isSeedling
  const isSeedling = moving ? false : (app?.isSeedling ?? seedlingMode)

  // ── 카테고리 ──
  const [primaryId, setPrimaryId] = useState(categoryId)
  const primary = getCategory(primaryId)
  const hasSubs = getSubcategories(primaryId).length > 0
  const [subIds, setSubIds] = useState<string[]>(
    app ? app.categoryIds.filter((id) => getCategory(id)?.parentId === categoryId) : [],
  )
  const canRelate = primary?.type === "subject"
  const relatedOptions = subjectCategories.filter((c) => c.id !== primaryId)
  const [relatedId, setRelatedId] = useState<string>(
    () =>
      app?.categoryIds.find(
        (id) => id !== categoryId && subjectCategories.some((c) => c.id === id),
      ) ?? "",
  )
  const [relatedSubIds, setRelatedSubIds] = useState<string[]>(
    app && relatedId
      ? app.categoryIds.filter((id) => getCategory(id)?.parentId === relatedId)
      : [],
  )
  const related = relatedId ? getCategory(relatedId) : undefined

  function changePrimary(id: string) {
    setPrimaryId(id)
    setSubIds([])
    if (id === relatedId || getCategory(id)?.type !== "subject") {
      setRelatedId("")
      setRelatedSubIds([])
    }
  }

  function changeRelated(id: string) {
    setRelatedId(id)
    setRelatedSubIds([])
  }

  // "목록"/"취소" → 수정이면 해당 글로, 등록이면 고른 교과 목록으로.
  const listTo = isEdit
    ? `/app/${app.id}`
    : isSeedling
      ? "/seedling"
      : primary?.type === "work"
      ? "/apps/work"
      : `/apps/subject/${primaryId}`

  // ── 내용 ──
  const [title, setTitle] = useState(app?.title ?? "")
  const [appUrl, setAppUrl] = useState(app?.appUrl ?? "")
  // 자료 파일(51): savedFiles = 이미 올린 것, files = 칸에 보이는 목록(올린 것 + 새로 고른 File). filesChanged 일 때만 저장에 반영한다.
  const [savedFiles, setSavedFiles] = useState<AppFile[]>([])
  const [files, setFiles] = useState<FileItem[]>([])
  const [filesChanged, setFilesChanged] = useState(false)
  useEffect(() => {
    if (app)
      getAppFiles(app.id).then((list) => {
        setSavedFiles(list)
        setFiles((cur) => [...list, ...cur.filter((f) => f instanceof File)]) // 불러오기 전에 고른 파일은 살린다
      })
  }, [app])
  // 안전 확인 정보(67, 선택): savedSafety = 이미 저장된 것, safety = 칸에 보이는 값. 바뀐 경우에만 새 줄로 저장한다.
  const [savedSafety, setSavedSafety] = useState<Safety>(EMPTY_SAFETY)
  const [safety, setSafety] = useState<Safety>(EMPTY_SAFETY)
  useEffect(() => {
    if (app)
      getSafety(app.id).then((v) => {
        if (!v) return
        setSavedSafety(v)
        setSafety(v)
      })
  }, [app])
  const [summary, setSummary] = useState(app?.summary ?? "")
  const [achievementCodes, setAchievementCodes] = useState<string[]>(app?.achievementCodes ?? initialCodes)
  const [finderOpen, setFinderOpen] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [intent, setIntent] = useState(app?.educationalIntent ?? "")
  // 새 글은 항상 '현장 활용 사례'. 예전에 '예상되는 현장 변화'로 쓴 자료는 수정해도 그 종류를 유지.
  const useCaseType: Exclude<UseCaseType, ""> =
    app?.useCaseType === "expected" ? "expected" : "field"
  const [useCase, setUseCase] = useState(app?.useCase ?? "")
  const [content, setContent] = useState(app?.description ?? "")
  const [visibility, setVisibility] = useState<AppVisibility>(app?.visibility ?? "public")

  // ── 썸네일 ──
  const [thumbFile, setThumbFile] = useState<File | null>(null)
  // 수정 모드 초기 미리보기 = 기존 썸네일(원격 URL). blob: 이 아니면 "유지"로 본다.
  const [thumbPreview, setThumbPreview] = useState<string | null>(
    app?.thumbnailUrl ? app.thumbnailUrl : null,
  )
  const [thumbError, setThumbError] = useState<string | null>(null)
  // 미리보기 영상(53): 새 파일 · 기존 주소 · 없음
  const [preview, setPreview] = useState<File | string | null>(app?.previewUrl ?? null)
  // 자르기 창에 띄울 원본(열림 = 값 있음) / 마지막으로 고른 원본(다시 맞추기용)
  const [cropSource, setCropSource] = useState<File | null>(null)
  const [thumbSource, setThumbSource] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // ── 작성 중인 자료(86): 새로 등록할 때만 자동 임시 저장, 다시 들어오면 카드로 이어 쓰기 ──
  const { session } = useAuth()
  const [editorKey, setEditorKey] = useState(0)
  const draft = useAutoDraft<AppDraft>({
    kind: "app", scope: isSeedling ? "seedling" : "", enabled: !isEdit && !!session, paused: submitting,
    data: { primaryId, subIds, relatedId, relatedSubIds, title, appUrl, summary, achievementCodes, intent, useCase, content, visibility, safety },
    title, hasContent: appHasContent,
  })
  async function openDraft(d: Parameters<typeof draft.open>[0]) {
    const x = await draft.open(d)
    setPrimaryId(x.primaryId); setSubIds(x.subIds); setRelatedId(x.relatedId); setRelatedSubIds(x.relatedSubIds)
    setTitle(x.title); setAppUrl(x.appUrl); setSummary(x.summary); setAchievementCodes(x.achievementCodes)
    setIntent(x.intent); setUseCase(x.useCase); setContent(x.content); setVisibility(x.visibility); setSafety({ ...EMPTY_SAFETY, ...x.safety })
    setEditorKey((k) => k + 1)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }
  const previewRef = useRef<string | null>(null)

  function acceptImage(file: File | null) {
    setThumbError(null)
    if (!file) return
    if (!THUMBNAIL_MIME.includes(file.type)) {
      setThumbError("이미지(PNG·JPG·WebP·GIF) 파일만 넣을 수 있습니다.")
      return
    }
    if (file.size > THUMB_SOURCE_MAX_BYTES) {
      setThumbError("사진은 20MB 이하만 넣을 수 있습니다.")
      return
    }
    // 바로 올리지 않고 자르기 창으로 → 16:9 · 1280×720 으로 맞춘 결과를 쓴다.
    setThumbSource(file)
    setCropSource(file)
  }

  function applyCropped(result: File) {
    setCropSource(null)
    if (result.size > THUMB_MAX_BYTES) {
      setThumbError("변환한 썸네일이 2MB를 넘어요. 다른 사진으로 시도해 주세요.")
      return
    }
    const url = URL.createObjectURL(result)
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = url
    setThumbFile(result)
    setThumbPreview(url)
  }

  function clearThumb() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = null
    setThumbFile(null)
    setThumbPreview(null)
    setThumbSource(null)
    setThumbError(null)
  }

  // 스크린샷 붙여넣기(Ctrl·⌘+V) — 클립보드 이미지를 썸네일로. 입력 칸·에디터 안에서는 제외.
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null
      if (target?.closest("[contenteditable=true], input, textarea")) return
      const items = e.clipboardData?.items
      if (!items) return
      for (const it of items) {
        if (it.type.startsWith("image/")) {
          const f = it.getAsFile()
          if (f) {
            e.preventDefault()
            acceptImage(f)
          }
          return
        }
      }
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [])

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    },
    [],
  )

  function handleDrop(e: DragEvent) {
    e.preventDefault()
    acceptImage(e.dataTransfer.files?.[0] ?? null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitError(null)

    if (title.trim() === "") return setSubmitError(isSeedling ? "자료 이름을 입력하세요." : "앱 이름을 입력하세요.")
    if (appUrl.trim() === "" && files.length === 0)
      return setSubmitError("앱 링크나 자료 파일 중 하나는 넣어 주세요.")
    if (!isSeedling && summary.trim() === "") return setSubmitError("한줄 설명을 입력하세요.")
    if (!primary) return setSubmitError("교과를 선택하세요.")
    if (!isSeedling && hasSubs && subIds.length === 0)
      return setSubmitError(
        primary.monthly ? "해당하는 달을 한 개 이상 선택하세요." : "하위 주제를 한 개 이상 선택하세요.",
      )
    if (intent.trim() === "") return setSubmitError(isSeedling ? "만들게 된 계기와 시작 이야기를 짧게 남겨 주세요." : "교육적 의도를 입력하세요.")
    // 이용 조건(75): 새로 등록할 때는 꼭 고른다. 예전 자료 수정은 고르지 않아도 저장된다(상세에선 허락받고 사용).
    if (!app && !safety.license) return setSubmitError(safetyText.license.required)

    setSubmitting(true)
    try {
      // 썸네일: 새 파일이면 업로드 / 기존 원격 URL 이면 유지 / 비웠으면 "".
      let thumbnailUrl = ""
      if (thumbFile) thumbnailUrl = await uploadThumbnail(thumbFile)
      else if (thumbPreview && !thumbPreview.startsWith("blob:")) thumbnailUrl = thumbPreview
      // 새로 고른 파일만 올리고, 이미 올린 파일은 그대로 담는다
      const nextFiles = filesChanged
        ? await Promise.all(files.map((f) => (f instanceof File ? uploadAppFile(f) : f)))
        : undefined
      // 미리보기 영상: 바뀐 경우에만 올리고 저장한다(53 적용 전 DB 에서도 다른 칸 저장이 막히지 않게)
      const oldPreview = app?.previewUrl ?? null
      const previewChanged = preview !== oldPreview
      const nextPreview = preview instanceof File ? await uploadPreview(preview) : preview

      const payload = {
        title,
        appUrl,
        summary: isSeedling ? summary.trim() || clip(title.trim(), SUMMARY_MAX) : summary,
        thumbnailUrl,
        description: content,
        categoryIds: [
          primaryId,
          ...subIds,
          ...(canRelate && relatedId ? [relatedId, ...relatedSubIds] : []),
        ],
        visibility,
        achievementCodes,
        educationalIntent: intent,
        useCaseType,
        useCase,
        ...(nextFiles ? { files: nextFiles } : {}),
        ...(previewChanged ? { previewUrl: nextPreview } : {}),
      }
      const saved = app
        ? await updateApp(app.id, moving ? { ...payload, isSeedling: false } : payload) // 작성자 이름은 그대로 둔다
        : await createApp({ ...payload, isSeedling, authorName: defaultAuthorName, achievementStandards: "" })
      // 뺀 이전 파일은 저장소에서 정리(실패해도 무시)
      if (nextFiles)
        savedFiles
          .filter((f) => !nextFiles.some((n) => n.path === f.path))
          .forEach((f) => removeAppFile(f.path).catch(() => {}))
      if (previewChanged && oldPreview) removePreview(oldPreview).catch(() => {})
      // 안전 확인 정보는 선택 입력 — 저장에 실패해도 자료 등록은 끝난 것으로 둔다
      if (!sameSafety(safety, savedSafety))
        await saveSafety(saved.id, safety).catch((e) => console.error("[safety] 저장 실패:", e))
      // 자동 점검(68): 새로 등록했거나 앱 주소·학생 정보 저장 입력을 바꿨으면 점검을 요청한다 — 걸린 것이 없으면 바로 공개된다.
      // (저장 입력은 점검 결과와 대조하므로 바뀌면 다시 본다.) 요청에 실패해도 등록은 끝난 것이고, 상세 화면의 "다시 점검"으로 다시 할 수 있다.
      if (appUrl.trim() && (!app || appUrl.trim() !== app.appUrl.trim() || safety.studentData !== savedSafety.studentData))
        await requestSafetyCheck(saved.id, app ? "edit" : "register").catch((e) => console.error("[safety] 점검 요청 실패:", e))
      if (!app) await draft.clear()
      // replace: 폼 페이지를 히스토리에서 치워, 상세에서 "목록으로"가 폼으로 되돌아가지 않게.
      navigate(`/app/${saved.id}`, { replace: true })
    } catch (err) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "오류가 발생했습니다."
      setSubmitError(msg)
      setSubmitting(false)
    }
  }


  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {!isEdit && <DraftResume drafts={draft.others} onOpen={openDraft} onDiscard={draft.discard} disabled={submitting} />}
      {/* ── 1. 기본 정보 ── */}
      <FormPanel title="기본 정보">
        <FormField label={isSeedling ? "자료 이름" : "앱 이름"} htmlFor="app-title" required>
          <input
            id="app-title"
            className={fieldInput}
            placeholder="예: 날짜 저요저요!"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            disabled={submitting}
          />
        </FormField>

        <FormField
          label="앱 링크"
          htmlFor="app-url"
          hint="앱은 새 탭으로 열립니다. https:// 로 시작하는 전체 주소를 넣어 주세요. 앱 링크와 자료 파일 중 하나 이상은 꼭 넣어 주세요."
        >
          <input
            id="app-url"
            className={fieldInput}
            type="url"
            placeholder="https://..."
            value={appUrl}
            onChange={(e) => setAppUrl(e.target.value)}
            disabled={submitting}
          />
        </FormField>

        <FormField
          label="자료 파일"
          htmlFor="app-file"
          optional
          hint="PDF·한글·파워포인트·워드·엑셀·zip·TTF, 파일마다 10MB 이하, 3개까지. 학생 얼굴·이름이 나오는 파일은 올리지 말아 주세요."
        >
          <AppFileField
            value={files}
            onChange={(v) => {
              setFiles(v)
              setFilesChanged(true)
            }}
            disabled={submitting}
          />
        </FormField>

        <FormField label="한줄 설명" htmlFor="app-summary" required={!isSeedling} optional={isSeedling} hint={isSeedling ? "목록 카드에 보여 줄 소개예요. 비워 두면 자료 이름을 사용해요." : "목록 카드에서 제목 아래에 보이고, 관련 성취기준을 찾을 때도 쓰여요."}>
          <input
            id="app-summary"
            className={fieldInput}
            placeholder="한 문장으로: 누가, 무엇에 쓰나요?"
            value={summary}
            onChange={(e) => setSummary(clip(e.target.value, SUMMARY_MAX))}
            required={!isSeedling}
            disabled={submitting}
          />
          <CharCounter count={charCount(summary)} max={SUMMARY_MAX} />
          {/* 성취기준 찾기 안내 — 버튼만 두면 작성자가 못 알아채서, 무엇을 해 주는지 문장으로 보여 준다. */}
          {!isSeedling && <div className="mt-2 flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Sparkles className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                이 한줄 설명으로 관련 성취기준을 찾아 드려요
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {achievementCodes.length > 0
                  ? `지금 ${achievementCodes.length}개 골랐어요. 아래 '카테고리'에서 순서를 정리할 수 있어요.`
                  : "기본 교육과정 성취기준 가운데 비슷한 것을 골라 보여 줘요. 설명을 쓴 뒤 눌러 보세요."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFinderOpen(true)}
              disabled={submitting}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              <Search className="size-4" aria-hidden /> 성취기준 찾기
            </button>
          </div>}
        </FormField>
      </FormPanel>

      {/* ── 2. 카테고리 ── */}
      <FormPanel title="카테고리" hint={isSeedling ? "새싹자료방에서 이 교과로 찾아볼 수 있어요. 처음 고른 교과를 그대로 두어도 됩니다." : "고른 교과 목록에 이 자료가 보여요."}>
        <FormField label="교과" htmlFor="app-primary" required>
          <SelectBox
            id="app-primary"
            value={primaryId}
            onChange={(e) => changePrimary(e.target.value)}
            disabled={submitting}
          >
            {!primary && <option value="">교과를 고르세요</option>}
            <optgroup label="교과">
              {subjectCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="업무">
              {workCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </optgroup>
          </SelectBox>
        </FormField>

        {!isSeedling && hasSubs && (
          <FormField
            label={primary?.monthly ? "해당 월" : "하위 주제"}
            required
            hint={
              primary?.monthly
                ? "이 자료를 쓰는 달을 고르세요. 여러 달에 걸치면 모두 고르세요."
                : "한 개 이상 고르세요. 여러 개 고를 수 있어요."
            }
          >
            <SubcategorySelect
              parentId={primaryId}
              value={subIds}
              onChange={setSubIds}
              disabled={submitting}
            />
          </FormField>
        )}

        {!isSeedling && (
        <FormField
          label="관련 성취기준"
          optional
          hint="2022 개정 특수교육 기본 교육과정에서 찾아 고르고, 중요한 순서대로 정리하세요."
        >
          <SelectedStandards
            codes={achievementCodes}
            onChange={setAchievementCodes}
            onOpenFinder={() => setFinderOpen(true)}
            onOpenManual={() => setManualOpen(true)}
            disabled={submitting}
          />
        </FormField>
        )}

        {!isSeedling && canRelate && (
          <FormField
            label="연관 교과"
            htmlFor="app-related"
            optional
            hint="다른 교과에도 쓸 수 있다면 하나 더 고르세요. 그 교과 목록에도 함께 보여요."
          >
            <SelectBox
              id="app-related"
              value={relatedId}
              onChange={(e) => changeRelated(e.target.value)}
              disabled={submitting}
            >
              <option value="">없음</option>
              {relatedOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectBox>
            {related && getSubcategories(related.id).length > 0 && (
              <div className="mt-1 rounded-xl border border-border bg-surface p-4">
                <p className="mb-3 text-sm text-muted-foreground">
                  {related.name} 하위 주제 (선택)
                </p>
                <SubcategorySelect
                  parentId={related.id}
                  value={relatedSubIds}
                  onChange={setRelatedSubIds}
                  disabled={submitting}
                />
              </div>
            )}
          </FormField>
        )}
      </FormPanel>

      {/* ── 3. 수업에서의 쓰임 ── */}
      <FormPanel title={isSeedling ? "나의 시작 이야기" : "수업에서의 쓰임"}>
        <FormField
          label={isSeedling ? "만들게 된 계기" : "교육적 의도"}
          hint={isSeedling ? "왜 만들었나요? 어디까지 해봤나요? 한두 문장으로 편하게 남겨 주세요." : undefined}
          htmlFor="app-intent"
          required
        >
          <textarea
            id="app-intent"
            rows={4}
            className={fieldTextarea}
            placeholder={isSeedling ? "예: 우리 반 학생들과 숫자 세기를 해보고 싶어 처음 만들어 봤어요. 버튼을 누르면 숫자가 바뀌는 것까지 해봤어요." : "이 자료로 학생이 무엇을 배우고, 무엇을 할 수 있게 되길 바라나요?"}
            value={intent}
            onChange={(e) => setIntent(clip(e.target.value, INTENT_MAX))}
            required
            disabled={submitting}
          />
          <CharCounter count={charCount(intent)} max={INTENT_MAX} />
        </FormField>

        <FormField label={isSeedling ? "더 해보고 싶은 것 · 도움받고 싶은 점" : "활용사례"} optional>
          <textarea
            aria-label={isSeedling ? "더 해보고 싶은 것 · 도움받고 싶은 점" : "활용사례 내용"}
            rows={5}
            placeholder={isSeedling ? "다음에는 어떤 기능을 붙여 보고 싶나요? 막힌 부분이나 함께 나누고 싶은 고민이 있나요? 비워 두어도 괜찮아요." : USE_CASE_HINT}
            className={fieldTextarea}
            value={useCase}
            onChange={(e) => setUseCase(clip(e.target.value, USE_CASE_MAX))}
            disabled={submitting}
          />
          <CharCounter count={charCount(useCase)} max={USE_CASE_MAX} />
        </FormField>
      </FormPanel>

      {/* ── 4. 자세한 설명 ── */}
      {(!isSeedling || Boolean(app?.description)) && (
      <FormPanel title="자세한 설명">
        <div className="text-base">
          <RichTextEditor
            key={editorKey}
            value={content}
            onChange={setContent}
            placeholder={"어떻게 사용하는지, 어떤 방식으로 운영하면 효과적인지 TIP과 다양한 정보를 자유롭게 적어주세요.\n사진과 링크도 넣을 수 있어요."}
          />
        </div>
      </FormPanel>
      )}

      {/* ── 5. 썸네일 ── */}
      <FormPanel
        title="썸네일"
        hint="넣으면 목록에서 훨씬 잘 보여요(선택이지만 권장). 스크린샷을 복사해 붙여넣기(Ctrl·⌘+V) 하거나 파일을 끌어다 놓아도 됩니다. 목록 카드와 같은 16:9(1280×720)로 맞춰 올려요. PNG·JPG·WebP·GIF / 최대 20MB."
      >
        <div className="flex flex-col gap-2">
          {thumbPreview ? (
            <div className="relative aspect-video w-full max-w-md overflow-hidden rounded-xl border border-border">
              <img src={thumbPreview} alt="썸네일 미리보기" className="h-full w-full object-cover" />
              {thumbSource && (
                <button
                  type="button"
                  onClick={() => setCropSource(thumbSource)}
                  disabled={submitting}
                  className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-background/90 px-2 py-1 text-xs font-medium text-foreground shadow-sm hover:bg-background disabled:opacity-50"
                >
                  <Crop className="size-3.5" aria-hidden />
                  다시 맞추기
                </button>
              )}
              <button
                type="button"
                onClick={clearThumb}
                disabled={submitting}
                aria-label="썸네일 제거"
                className="absolute right-2 top-2 rounded-md bg-background/90 p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              disabled={submitting}
              className="flex aspect-video w-full max-w-md flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-background text-muted-foreground transition-colors hover:border-foreground/30 disabled:opacity-50"
            >
              <ImagePlus className="size-8" aria-hidden />
              <span className="text-base">클릭해서 선택 · 끌어다 놓기 · 붙여넣기</span>
            </button>
          )}

          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              acceptImage(e.target.files?.[0] ?? null)
              e.target.value = "" // 같은 파일을 다시 골라도 자르기 창이 뜨게
            }}
            disabled={submitting}
          />
          {thumbError && <p className="text-sm text-destructive">{thumbError}</p>}
          <ThumbnailCropper
            file={cropSource}
            onCancel={() => setCropSource(null)}
            onDone={applyCropped}
          />
        </div>
      </FormPanel>

      {/* ── 5-1. 미리보기 영상 ── */}
      {(!isSeedling || Boolean(app?.previewUrl)) && (
      <FormPanel
        title="미리보기 영상 (선택)"
        hint="목록 카드에 마우스를 올리면 썸네일 자리에서 소리 없이 반복 재생돼요. 앱 화면을 짧게 녹화해 올려 주세요(윈도우 Win+Shift+R, 맥 Shift+⌘+5). 학생 얼굴·이름이 나오는 화면은 올리지 마세요."
      >
        <AppPreviewField value={preview} onChange={setPreview} disabled={submitting} />
      </FormPanel>
      )}

      {/* ── 안전 확인 정보(선택) — 앱 링크가 있을 때만 ── */}
      {appUrl.trim() !== "" && <SafetyFields value={safety} onChange={setSafety} disabled={submitting} />}

      {/* ── 이용 조건(75) — 다른 선생님이 이 자료를 쓸 수 있는 조건. 새 등록은 필수 ── */}
      <LicenseFields
        value={safety.license}
        onChange={(license) => setSafety({ ...safety, license })}
        includesOthers={appUrl.trim() !== "" && safety.copyright === "includes_others"}
        disabled={submitting}
      />

      {/* ── 6. 공개 범위 ── */}
      <FormPanel
        title="공개 범위"
        hint="'인증교사만'으로 하면 인증 안 한 방문자에게는 제목·썸네일만 보이고, 앱 열기·본문·댓글은 잠깁니다."
      >
        <fieldset className="flex flex-wrap gap-x-8 gap-y-3 text-base">
          <legend className="sr-only">공개 범위</legend>
          {VISIBILITY_OPTIONS.map((opt) => (
            <label key={opt.value} className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="visibility"
                value={opt.value}
                checked={visibility === opt.value}
                onChange={() => setVisibility(opt.value)}
                disabled={submitting}
                className="size-4"
              />
              {opt.label}
            </label>
          ))}
        </fieldset>
      </FormPanel>

      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {submitError}
        </div>
      )}

      {/* 하단 액션: 좌측 목록/취소 · 우측 등록 */}
      <div className="flex items-center justify-between">
        <Link
          to={listTo}
          replace
          className="rounded-xl border border-border bg-card px-6 py-3 text-base font-medium text-foreground hover:bg-accent"
        >
          {isEdit ? "취소" : "목록"}
        </Link>
        {!isEdit && <span className="ml-auto mr-4"><DraftStatus savedAt={draft.savedAt} saveError={draft.saveError} /></span>}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-primary px-8 py-3 text-base font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? (isEdit ? "저장 중…" : "등록 중…") : moving ? "자료방으로 옮기기" : isEdit ? "수정 저장" : isSeedling ? "시작의 기록 남기기" : "등록하기"}
        </button>
      </div>

      <StandardsFinderModal
        open={finderOpen}
        onClose={() => setFinderOpen(false)}
        initialApp={summary.trim() || title.trim()}
        selected={achievementCodes}
        onConfirm={setAchievementCodes}
      />
      <StandardsManualModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        selected={achievementCodes}
        onAdd={(code) => setAchievementCodes((prev) => (prev.includes(code) ? prev : [...prev, code]))}
      />
    </form>
  )
}
