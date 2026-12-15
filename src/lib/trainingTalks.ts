import { useCallback, useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { getMyBlocks } from "@/lib/blocks"

/**
 * 연수 질문·후기(supabase/91_training_talks.sql).
 * 읽기는 누구나, 쓰기는 교사인증 회원만(RLS). 고치기·지우기·해결됨·고정·신고는 RPC.
 * track = '<영역>/<세부 연수>'(예: 'vibecoding/first-step'), step = 단계 id.
 */
export type TalkKind = "question" | "hard" | "review"
export const TALK_KINDS: { kind: TalkKind; label: string; placeholder: string }[] = [
  { kind: "question", label: "궁금해요", placeholder: "무엇이 궁금한가요?" },
  { kind: "hard", label: "어려웠어요", placeholder: "어디가 어려웠나요?" },
  { kind: "review", label: "후기", placeholder: "해 보니 어땠나요?" },
]
export const TALK_BODY_MAX = 1000

export type Talk = {
  id: string
  track: string
  step: string
  stepLabel: string
  kind: TalkKind
  parentId: string | null
  body: string
  solved: boolean
  pinned: boolean
  createdAt: string
  editedAt: string | null
  author: { id: string; nickname: string | null; avatarUrl: string | null }
}

type Row = {
  id: string; track: string; step: string; step_label: string; kind: TalkKind; parent_id: string | null; body: string
  solved: boolean; pinned: boolean; created_at: string; edited_at: string | null
  author: { id: string; nickname: string | null; avatar_url: string | null } | null
}

const SELECT = "id, track, step, step_label, kind, parent_id, body, solved, pinned, created_at, edited_at, " +
  "author:profiles!training_talks_author_id_fkey(id, nickname, avatar_url)"

export async function getTalks(track: string): Promise<Talk[]> {
  const [{ data, error }, blocks] = await Promise.all([
    supabase.from("training_talks").select(SELECT).eq("track", track).order("created_at", { ascending: false }).limit(500),
    getMyBlocks(),
  ])
  if (error) throw new Error("질문·후기를 불러오지 못했어요.")
  const blocked = new Set(blocks.map((b) => b.id))
  return (data as unknown as Row[]).filter((r) => !blocked.has(r.author?.id ?? "")).map((r) => ({
    id: r.id, track: r.track, step: r.step, stepLabel: r.step_label, kind: r.kind, parentId: r.parent_id, body: r.body,
    solved: r.solved, pinned: r.pinned, createdAt: r.created_at, editedAt: r.edited_at,
    author: { id: r.author?.id ?? "", nickname: r.author?.nickname ?? null, avatarUrl: r.author?.avatar_url ?? null },
  }))
}

/** 연수 목록 카드용: 연수별 최상위 글 수(꼬리표별) */
export async function getTalkCounts(): Promise<Record<string, Record<TalkKind, number>>> {
  const { data, error } = await supabase.from("training_talks").select("track, kind").is("parent_id", null).limit(5000)
  if (error) return {}
  const out: Record<string, Record<TalkKind, number>> = {}
  for (const r of data as { track: string; kind: TalkKind }[]) {
    out[r.track] ??= { question: 0, hard: 0, review: 0 }
    out[r.track][r.kind] += 1
  }
  return out
}

export async function addTalk(input: { track: string; step: string; stepLabel: string; kind: TalkKind; body: string; parentId?: string | null }) {
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) throw new Error("로그인이 필요해요.")
  const body = input.body.trim()
  if (!body) throw new Error("내용을 적어 주세요.")
  if (body.length > TALK_BODY_MAX) throw new Error(`${TALK_BODY_MAX}자까지 쓸 수 있어요.`)
  const { error } = await supabase.from("training_talks").insert({
    track: input.track, step: input.step, step_label: input.stepLabel, kind: input.kind,
    parent_id: input.parentId ?? null, author_id: uid, body,
  })
  if (error) throw new Error("올리지 못했어요. 교사인증 회원만 쓸 수 있어요.")
}

const rpc = async (fn: string, args: Record<string, unknown>) => {
  const { error } = await supabase.rpc(fn, args)
  if (error) throw new Error(error.message)
}
export const deleteTalk = (id: string) => rpc("delete_training_talk", { p_id: id })
export const setTalkSolved = (id: string, solved: boolean) => rpc("set_training_talk_solved", { p_id: id, p_solved: solved })
export const pinTalk = (id: string, pinned: boolean) => rpc("pin_training_talk", { p_id: id, p_pinned: pinned })
export const reportTalk = (id: string, reason: string, detail: string) =>
  rpc("report_training_talk", { p_id: id, p_reason: reason, p_detail: detail.trim() || null })

/** 한 연수의 질문·후기 목록과 다시 불러오기 */
export function useTrainingTalks(track: string) {
  const [talks, setTalks] = useState<Talk[]>([])
  const [error, setError] = useState<string | null>(null)
  const reload = useCallback(() => {
    getTalks(track).then((t) => { setTalks(t); setError(null) }).catch((e: Error) => setError(e.message))
  }, [track])
  useEffect(reload, [reload])
  return { talks, error, reload }
}
