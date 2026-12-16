import { Link, useLocation } from "react-router-dom"

/**
 * 연수 쪽을 볼 수 없을 때(로그인 전)의 안내 — 로그인으로 보낸다. 로그인한 회원은 교사인증 없이 본다(2026-12-16).
 * 화면에서만 막는다(연수 자료가 앱 코드에 함께 들어 있어 DB로 막을 대상이 없음).
 */
export function TrainingAccessNotice() {
  const location = useLocation()
  const here = location.pathname + location.search
  return (
    <div role="alert" className="max-w-3xl rounded-xl border bg-card p-6 shadow-sm">
      <h2 className="font-semibold">로그인이 필요해요</h2>
      <p className="mt-2 text-sm text-muted-foreground">바이브코딩의 연수는 회원가입한 선생님이 볼 수 있어요. 로그인한 뒤 다시 열어 주세요.</p>
      <div className="mt-4">
        <Link to="/login" state={{ from: here }} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">로그인하기</Link>
      </div>
    </div>
  )
}
