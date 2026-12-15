import { NavLink } from "react-router-dom"
import { ListChecks } from "lucide-react"
import { subjectCategories } from "@/config/categories"
import { cn } from "@/lib/utils"

const itemClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "block shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors",
    "hover:bg-accent hover:text-accent-foreground",
    isActive
      ? "bg-accent font-medium text-accent-foreground"
      : "text-muted-foreground",
  )

/**
 * 과목별 페이지 좌측 과목 선택 사이드바.
 * "전체"(/apps/subject) + 각 과목(/apps/subject/:id) 으로 이동.
 * 카드 목록·필터 알맹이는 묶음 4에서 채운다.
 */
export function SubjectSidebar() {
  return (
    <aside className="lg:w-40 lg:shrink-0">
      <p className="px-3 text-sm font-semibold">과목</p>
      <nav className="mt-2 flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
        <NavLink to="/apps/subject" end className={itemClass}>
          인기
        </NavLink>
        {subjectCategories.map((c) => (
          <NavLink
            key={c.id}
            to={`/apps/subject/${c.id}`}
            className={itemClass}
          >
            {c.name}
          </NavLink>
        ))}
        <span aria-hidden className="mx-1 w-px shrink-0 self-stretch bg-border lg:mx-0 lg:my-2 lg:h-px lg:w-auto" />
        <NavLink to="/apps/standards" className={(s) => cn(itemClass(s), "flex items-center gap-1.5")}>
          <ListChecks className="size-4 shrink-0" aria-hidden />
          성취기준으로 찾기
        </NavLink>
      </nav>
    </aside>
  )
}
