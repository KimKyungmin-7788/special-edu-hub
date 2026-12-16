import { useCallback, useEffect, useState } from "react"
import type { Course } from "./steps"
import type { Tool } from "../setup/steps"

/** 진행 상황·고른 코스·다음에 만들 것은 이 브라우저에만 저장해요. 서버로 보내지 않아요.
 *  저장 이름은 연수마다 달라요(1번째 first-step:v2, 2번째 handoff:v1). */

interface Progress {
  /** 할 일 체크(id: "단계.번호")와 읽기 단계를 지나갔는지(id: 단계) */
  checks: Record<string, boolean>
  course: Course | null
  /** 쓰는 AI(Claude Code·Codex). 고르면 단계 안내가 그 도구에 맞게 바뀌어요 */
  tool: Tool | null
  /** 마지막으로 보던 화면 — 다시 열면 여기서 이어서 */
  last: string | null
  next: string
}

const empty = (): Progress => ({ checks: {}, course: null, tool: null, last: null, next: "" })

function load(KEY: string): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty()
    const saved = JSON.parse(raw) as Partial<Progress> & { plan?: "yes" | "no" | null }
    // 예전에는 Claude 유료 요금제만 물었어요. [네]를 눌렀던 분은 Claude로 이어 가요.
    const tool = saved.tool ?? (saved.plan === "yes" ? "claude" : null)
    return { ...empty(), ...saved, tool }
  } catch {
    return empty()
  }
}

export function useFirstStepProgress(KEY: string) {
  const [progress, setProgress] = useState<Progress>(() => load(KEY))

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress))
    } catch {
      // 저장할 수 없는 환경(비공개 창 등)에서도 화면은 그대로 동작해요.
    }
  }, [KEY, progress])

  const toggle = useCallback((id: string) => {
    setProgress((p) => ({ ...p, checks: { ...p.checks, [id]: !p.checks[id] } }))
  }, [])
  const mark = useCallback((id: string) => {
    setProgress((p) => (p.checks[id] ? p : { ...p, checks: { ...p.checks, [id]: true } }))
  }, [])
  const pickCourse = useCallback((course: Course) => setProgress((p) => ({ ...p, course })), [])
  const setTool = useCallback((tool: Tool) => setProgress((p) => ({ ...p, tool })), [])
  const setLast = useCallback((last: string) => setProgress((p) => (p.last === last ? p : { ...p, last })), [])
  const setNext = useCallback((next: string) => setProgress((p) => ({ ...p, next })), [])
  const reset = useCallback(() => setProgress(empty()), [])

  return { ...progress, toggle, mark, pickCourse, setTool, setLast, setNext, reset }
}
