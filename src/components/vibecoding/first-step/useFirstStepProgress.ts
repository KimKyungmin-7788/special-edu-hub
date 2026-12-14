import { useCallback, useEffect, useState } from "react"
import type { Course } from "./steps"

/** 진행 상황·고른 코스·나의 다음 한 걸음은 이 브라우저에만 저장해요. 서버로 보내지 않아요. */
const KEY = "first-step:v1"

interface Progress {
  checks: Record<string, boolean>
  course: Course | null
  /** 마지막으로 보던 단계 — 다시 열면 여기서 이어서 */
  last: string | null
  next: string
}

const empty = (): Progress => ({ checks: {}, course: null, last: null, next: "" })

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty()
    return { ...empty(), ...(JSON.parse(raw) as Partial<Progress>) }
  } catch {
    return empty()
  }
}

export function useFirstStepProgress() {
  const [progress, setProgress] = useState<Progress>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress))
    } catch {
      // 저장할 수 없는 환경(비공개 창 등)에서도 화면은 그대로 동작해요.
    }
  }, [progress])

  const toggle = useCallback((id: string) => {
    setProgress((p) => ({ ...p, checks: { ...p.checks, [id]: !p.checks[id] } }))
  }, [])
  const pickCourse = useCallback((course: Course) => {
    setProgress((p) => ({ ...p, course, checks: { ...p.checks, course: true } }))
  }, [])
  const setLast = useCallback((last: string) => setProgress((p) => (p.last === last ? p : { ...p, last })), [])
  const setNext = useCallback((next: string) => setProgress((p) => ({ ...p, next })), [])
  const reset = useCallback(() => setProgress(empty()), [])

  return { ...progress, toggle, pickCourse, setLast, setNext, reset }
}
