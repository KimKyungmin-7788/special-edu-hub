import { supabase } from "@/lib/supabase"

/**
 * 연수(고정 연수)별 조회수·좋아요(95_training_engagement.sql, 협업 85 와 같은 방식).
 * track = '<영역>/<세부 연수>' (예 'vibecoding/first-step'). 좋아요는 교사인증 회원만(RLS).
 */

export type TrainingStat = { views: number; likes: number }

/** 모든 연수의 숫자. 못 불러오면 빈 값(화면은 숫자 없이 지나간다) */
export async function getTrainingStats(): Promise<Record<string, TrainingStat>> {
  const { data, error } = await supabase.from("training_stats").select("track, view_count, like_count")
  if (error) return {}
  return Object.fromEntries((data ?? []).map((r) => [r.track as string, { views: r.view_count as number, likes: r.like_count as number }]))
}

const VIEW_THROTTLE_MS = 24 * 60 * 60 * 1000 // 같은 연수는 이 브라우저에서 하루 1회

/** 조회수 +1. 올렸으면 true. 오류는 화면에 영향 없게 삼킨다 */
export async function incrementTrainingView(track: string): Promise<boolean> {
  try {
    const key = `viewed_training_${track}`
    if (Date.now() - Number(localStorage.getItem(key) || 0) < VIEW_THROTTLE_MS) return false
    localStorage.setItem(key, String(Date.now()))
  } catch {
    // 저장 불가 환경이면 제한 없이 진행
  }
  const { error } = await supabase.rpc("increment_training_view", { p_track: track })
  if (error) console.error("[training] 조회수 실패:", error.message)
  return !error
}

export async function isTrainingLiked(track: string, uid: string): Promise<boolean> {
  const { count, error } = await supabase.from("training_likes").select("track", { count: "exact", head: true }).eq("user_id", uid).eq("track", track)
  if (error) return false
  return (count ?? 0) > 0
}

/** 좋아요 켜기/끄기. 개수는 DB 트리거가 like_count 에 반영 */
export async function setTrainingLike(track: string, uid: string, on: boolean): Promise<void> {
  const { error } = on
    ? await supabase.from("training_likes").insert({ user_id: uid, track })
    : await supabase.from("training_likes").delete().eq("user_id", uid).eq("track", track)
  if (error && error.code !== "23505") throw error // 이미 눌러 둔 경우(중복)는 성공으로 본다
}
