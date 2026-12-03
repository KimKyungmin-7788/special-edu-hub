import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { planText } from "@/config/practice"
import { searchMentionUsers, type MentionUser } from "@/lib/mentions"
import { PRACTICE_COAUTHORS_MAX, type PracticeCoauthor } from "@/lib/practices"
import { OwnerAvatar } from "@/components/practice/PracticeCard"

const t = planText.coauthors

/** 협력수업 공동 작성자 고르기(89) — 닉네임 앞부분으로 찾아 4명까지. 작성자 본인은 목록에서 뺀다. */
export function CoauthorPicker({
  value,
  onChange,
  ownerId,
  disabled,
}: {
  value: PracticeCoauthor[]
  onChange: (v: PracticeCoauthor[]) => void
  ownerId: string | undefined
  disabled?: boolean
}) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<MentionUser[] | null>(null)

  useEffect(() => {
    const q = query.trim()
    if (!q) return setResults(null)
    let alive = true
    const timer = setTimeout(() => {
      searchMentionUsers(q, 8).then((list) => alive && setResults(list))
    }, 250)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [query])

  const picked = new Set(value.map((c) => c.id))
  const options = (results ?? []).filter((u) => u.id !== ownerId && !picked.has(u.id))
  const full = value.length >= PRACTICE_COAUTHORS_MAX

  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((c) => (
            <li key={c.id} className="flex items-center gap-1.5 rounded-full border border-border bg-background py-0.5 pl-1 pr-0.5 text-sm">
              <OwnerAvatar name={c.nickname} url={c.avatarUrl} />
              <span className="whitespace-nowrap">{c.nickname}</span>
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x.id !== c.id))}
                disabled={disabled}
                aria-label={`${c.nickname} ${t.remove}`}
                className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <div className="relative max-w-sm">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.placeholder}
            aria-label={`${t.label} ${t.placeholder}`}
            disabled={disabled}
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
          />
          {results && (
            <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-auto rounded-md border border-border bg-popover py-1 text-sm shadow-lg">
              {options.length === 0 ? (
                <li className="px-3 py-2 text-muted-foreground">{t.none}</li>
              ) : (
                options.map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange([...value, { id: u.id, nickname: u.nickname, avatarUrl: u.avatarUrl }])
                        setQuery("")
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-accent"
                    >
                      <OwnerAvatar name={u.nickname} url={u.avatarUrl} />
                      <span className="truncate">{u.nickname}</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
