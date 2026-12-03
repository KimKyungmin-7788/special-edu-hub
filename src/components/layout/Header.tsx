import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { ChevronDown, LogOut, Menu, Settings, User, X } from "lucide-react"
import { site } from "@/config/site"
import { SiteLogo } from "@/config/logo"
import { CONTAINER, WIDE_CONTAINER } from "@/config/layout"
import { training } from "@/config/training"
import { Nav, NewsDot } from "@/components/layout/Nav"
import { useNavNews } from "@/lib/navNews"
import { WriteButton } from "@/components/app/WriteButton"
import { useAuth } from "@/lib/auth"
import { cn } from "@/lib/utils"
import { avatarTone, AVATAR_PHOTO } from "@/lib/avatarTone"
import { NotificationBell } from "@/components/notification/NotificationBell"

/**
 * 상단 고정 헤더.
 *  넓은 화면(xl↑): [로고·누리집명] [주 메뉴(밑줄 강조)] ··· [관리 · 계정 메뉴]
 *  좁은 화면     : [로고·누리집명] ··· [로그인/아바타] [☰] → 아래로 펼쳐지는 메뉴 패널
 * 넓은 화면에서 주 메뉴가 칸을 넘치면(윈도우 글꼴이 더 넓음·로그인 버튼 등) 모양은 그대로 두고
 * 단계적으로 촘촘하게 만든다 → useHeaderDensity 참고.
 * 인증 영역은 세션 상태로 분기:
 *   로딩 중 → 비움(깜빡임 방지) / 비로그인 → 로그인·회원가입
 *   로그인 → [글쓰기] + 아바타+닉네임 드롭다운(마이페이지·관리·로그아웃)
 */
export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const hasNews = useNavNews().size > 0
  const { pathname } = useLocation()
  // 넓은 작업 화면(열린연수방)에서는 헤더도 본문 폭에 맞춘다
  const container = pathname.startsWith(training.basePath)
    ? WIDE_CONTAINER
    : CONTAINER
  const { navBoxRef, rightRef, density } = useHeaderDensity(container)

  // 페이지가 바뀌면 모바일 메뉴 닫기
  useEffect(() => setMenuOpen(false), [pathname])

  // 넓은 화면으로 바뀌면 모바일 메뉴 닫기 / ESC 닫기
  useEffect(() => {
    if (!menuOpen) return
    const mq = window.matchMedia("(min-width: 1280px)")
    const onChange = () => mq.matches && setMenuOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false)
    mq.addEventListener("change", onChange)
    window.addEventListener("keydown", onKey)
    return () => {
      mq.removeEventListener("change", onChange)
      window.removeEventListener("keydown", onKey)
    }
  }, [menuOpen])

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div
        className={cn(
          container,
          "flex h-16 items-center",
          density >= 3 ? "gap-3" : "gap-6",
        )}
      >
        <Brand hideWordmark={density >= 4} />

        <div ref={navBoxRef} className="hidden h-full min-w-0 flex-1 xl:block">
          <Nav variant="bar" density={density} />
        </div>

        <div
          ref={rightRef}
          className="ml-auto flex shrink-0 items-center gap-1"
        >
          <AuthArea />
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "메뉴 닫기" : "메뉴 열기"}
            className="relative -mr-2 ml-1 flex size-10 items-center justify-center rounded-md text-foreground hover:bg-accent xl:hidden"
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            {hasNews && !menuOpen && <NewsDot className="absolute right-1.5 top-1.5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full max-h-[calc(100svh-4rem)] overflow-y-auto border-b bg-background shadow-sm xl:hidden"
        >
          <div className={cn(container, "py-3")}>
            <Nav variant="list" onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      )}
    </header>
  )
}

/** 촘촘함 최대 단계(Nav density 1·2 + 헤더 간격 3 + 로고 옆 글자 숨김 4). 오른쪽 영역 크기는 바꾸지 않는다(재측정 반복 방지). */
const MAX_DENSITY = 4

/**
 * 넓은 화면에서 주 메뉴가 제 칸에 다 들어가도록 촘촘함 단계를 고른다.
 * 창 크기·오른쪽(로그인) 영역 크기·글꼴 로딩·헤더 폭(layout)이 바뀌면 0 부터 다시 재고,
 * 넘치는 동안 한 단계씩 올린다(그리기 전에 끝나 깜빡이지 않음).
 * 메뉴 칸이 화면에 없으면(xl 미만, 폭 0) 넘치지 않는 것으로 본다.
 */
function useHeaderDensity(layout: string) {
  const navBoxRef = useRef<HTMLDivElement>(null)
  const rightRef = useRef<HTMLDivElement>(null)
  const [density, setDensity] = useState(0)
  const [measure, setMeasure] = useState(0)

  useEffect(() => {
    const reset = () => {
      setDensity(0)
      setMeasure((m) => m + 1)
    }
    window.addEventListener("resize", reset)
    const ro = new ResizeObserver(reset)
    if (rightRef.current) ro.observe(rightRef.current)
    void document.fonts?.ready.then(reset)
    return () => {
      window.removeEventListener("resize", reset)
      ro.disconnect()
    }
  }, [])

  // 페이지에 따라 헤더 폭이 바뀌면(바이브코딩 ↔ 일반) 다시 잰다
  useLayoutEffect(() => {
    setDensity(0)
    setMeasure((m) => m + 1)
  }, [layout])

  useLayoutEffect(() => {
    const box = navBoxRef.current
    const list = box?.querySelector("ul")
    if (!box || !list || density >= MAX_DENSITY) return
    if (list.scrollWidth > box.clientWidth + 1) setDensity((d) => d + 1)
  }, [density, measure])

  return { navBoxRef, rightRef, density }
}

/** 로고 + 2줄 워드마크(config 단일 소스 — 윗줄 eyebrow, 아랫줄 title, 없으면 name). */
function Brand({ hideWordmark = false }: { hideWordmark?: boolean }) {
  const { eyebrow } = site.headerBrand
  const title = site.headerBrand.title || site.name
  return (
    <Link
      to="/"
      className="flex min-w-0 items-center gap-2.5 rounded-md xl:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      aria-label={`${[eyebrow, title].filter(Boolean).join(" ")} 홈`}
    >
      <SiteLogo className="size-9 shrink-0" />
      <span
        className={cn(
          "flex min-w-0 flex-col justify-center gap-0.5",
          hideWordmark && "xl:sr-only",
        )}
      >
        {eyebrow && (
          <span className="truncate text-[11px] leading-none font-medium tracking-tight text-muted-foreground sm:text-xs">
            {eyebrow}
          </span>
        )}
        <span className="truncate text-sm leading-tight font-semibold tracking-tight text-foreground sm:text-[15px]">
          {title}
        </span>
      </span>
    </Link>
  )
}

/** 헤더 우측 인증 영역 — 세션 상태로 분기. */
function AuthArea() {
  const { user, profile, isStaff, loading, signOut } = useAuth()

  // 최초 세션 확인 전에는 비워 둔다(로그인/로그아웃 깜빡임 방지).
  if (loading) {
    return <div className="h-9 w-px" aria-hidden="true" />
  }

  if (!user) {
    return (
      <div className="flex items-center gap-1.5">
        <Link
          to="/login"
          className="rounded-md px-3 py-2 text-sm font-medium text-foreground/80 hover:bg-accent hover:text-foreground"
        >
          로그인
        </Link>
        <Link
          to="/signup"
          className="hidden rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 sm:inline-block"
        >
          회원가입
        </Link>
      </div>
    )
  }

  // 표시 이름: 닉네임 우선, 없으면 이메일 앞부분(이메일 전체는 노출하지 않음).
  const displayName =
    profile?.nickname?.trim() || user.email?.split("@")[0] || "사용자"

  return (
    <div className="flex items-center gap-1">
      {isStaff && (
        <Link
          to="/admin"
          className="hidden items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-foreground/80 hover:bg-accent hover:text-foreground md:flex"
        >
          <Settings className="size-4" aria-hidden />
          관리
        </Link>
      )}
      <NotificationBell userId={user.id} />
      <WriteButton className="mr-1 h-9 px-3" />
      <AccountMenu
        displayName={displayName}
        avatarUrl={profile?.avatarUrl ?? null}
        verified={!!profile?.isTeacherVerified}
        isStaff={isStaff}
        onSignOut={() => void signOut()}
      />
    </div>
  )
}

function Avatar({
  name,
  url,
  className,
}: {
  name: string
  url: string | null
  className?: string
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full border text-xs font-semibold",
        url ? AVATAR_PHOTO : avatarTone(name),
        className,
      )}
    >
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        name.charAt(0).toUpperCase()
      )}
    </span>
  )
}

/** 아바타 버튼 → 드롭다운(마이페이지 · 관리 · 로그아웃). 바깥 클릭·ESC 로 닫힘. */
function AccountMenu({
  displayName,
  avatarUrl,
  verified,
  isStaff,
  onSignOut,
}: {
  displayName: string
  avatarUrl: string | null
  verified: boolean
  isStaff: boolean
  onSignOut: () => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onDown)
    window.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  const itemClass =
    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground hover:bg-accent"

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="계정 메뉴"
        className={cn(
          "flex items-center gap-2 rounded-full py-1 pr-2 pl-1 text-sm font-medium text-foreground transition-colors hover:bg-accent",
          open && "bg-accent",
        )}
      >
        <Avatar name={displayName} url={avatarUrl} className="size-8" />
        <span className="hidden max-w-[7rem] truncate sm:inline">
          {displayName}
        </span>
        <ChevronDown
          className={cn(
            "hidden size-4 text-muted-foreground transition-transform sm:block",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-lg border bg-popover p-1.5 text-popover-foreground shadow-lg"
        >
          <div className="flex items-center gap-3 px-2.5 pt-2 pb-3">
            <Avatar name={displayName} url={avatarUrl} className="size-10" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{displayName}</p>
              <p className="text-xs text-muted-foreground">
                {verified ? "인증 교사" : "교사인증 전"}
              </p>
            </div>
          </div>
          <div className="my-1 h-px bg-border" />
          <Link to="/mypage" role="menuitem" className={itemClass}>
            <User className="size-4 text-muted-foreground" aria-hidden />
            마이페이지
          </Link>
          {isStaff && (
            <Link to="/admin" role="menuitem" className={itemClass}>
              <Settings className="size-4 text-muted-foreground" aria-hidden />
              관리
            </Link>
          )}
          <div className="my-1 h-px bg-border" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onSignOut()
            }}
            className={itemClass}
          >
            <LogOut className="size-4 text-muted-foreground" aria-hidden />
            로그아웃
          </button>
        </div>
      )}
    </div>
  )
}
