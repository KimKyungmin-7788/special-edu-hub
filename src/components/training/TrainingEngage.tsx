import { useEffect, useState } from "react"
import { Check, Eye, Heart, Share2 } from "lucide-react"
import { useAuth } from "@/lib/auth"
import { getTrainingStats, isTrainingLiked, setTrainingLike, type TrainingStat } from "@/lib/trainingStats"
import { cn } from "@/lib/utils"

/**
 * 연수 상세 창의 [좋아요 n] [공유] 조회 n (95). 좋아요는 교사인증 회원만(DB 가 강제).
 * 공유는 휴대폰 등 공유 창이 있으면 띄우고, 없으면 연수 첫 주소를 복사한다.
 */
export function TrainingEngage({ track, title, compact = false }: { track: string; title: string; compact?: boolean }) {
  const { user, profile } = useAuth()
  const [stat, setStat] = useState<TrainingStat | null>(null)
  const [liked, setLiked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const canLike = !!user && !!profile?.isTeacherVerified

  useEffect(() => {
    getTrainingStats().then((s) => setStat(s[track] ?? { views: 0, likes: 0 }))
  }, [track])
  useEffect(() => {
    if (user) isTrainingLiked(track, user.id).then(setLiked)
  }, [track, user])

  async function toggleLike() {
    if (!user || busy) return
    const on = !liked
    setBusy(true)
    setLiked(on)
    setStat((s) => s && { ...s, likes: Math.max(0, s.likes + (on ? 1 : -1)) })
    try {
      await setTrainingLike(track, user.id, on)
    } catch {
      setLiked(!on)
      setStat((s) => s && { ...s, likes: Math.max(0, s.likes + (on ? -1 : 1)) })
    } finally {
      setBusy(false)
    }
  }

  async function share() {
    const url = `${window.location.origin}/training/${track}`
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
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

  const btn = compact
    ? "inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-3.5 text-sm font-semibold transition-colors hover:bg-accent"
    : "inline-flex h-14 items-center gap-2 whitespace-nowrap rounded-2xl border border-border bg-card px-5 text-base font-semibold shadow-sm transition-colors hover:bg-accent"
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={toggleLike}
        disabled={!canLike || busy}
        aria-pressed={liked}
        title={canLike ? undefined : "교사인증 회원만 누를 수 있어요"}
        className={cn(btn, liked ? "text-pen" : "text-foreground", !canLike && "cursor-default hover:bg-card")}
      >
        <Heart aria-hidden className={cn("size-5", liked && "fill-current")} />
        좋아요{stat && <span className="tabular-nums">{stat.likes}</span>}
      </button>
      <button type="button" onClick={share} className={cn(btn, "text-foreground")}>
        {copied ? <Check aria-hidden className="size-5 text-primary" /> : <Share2 aria-hidden className="size-5" />}
        {copied ? "링크 복사됨" : "공유"}
      </button>
      {stat && (
        <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-sm", compact ? "text-muted-foreground" : "text-hero-muted")}>
          <Eye aria-hidden className="size-4" />
          조회 <span className="tabular-nums">{stat.views.toLocaleString("ko-KR")}</span>
        </span>
      )}
    </div>
  )
}
