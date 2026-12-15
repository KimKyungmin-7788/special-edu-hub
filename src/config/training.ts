/**
 * 열린연수방의 단계 패널·고정 연수·안내 문구.
 * /training = 단계별 카드 목록, /training/guide = 소개, /training/share/:id = 회원 연수.
 * 기존 고정 연수는 active/soon 상태와 교사인증 정책을 유지한다.
 */

export type TrainingPage = {
  /** 주소 끝부분: /training/<영역>/<slug> */
  slug: string
  label: string
  status: "active" | "soon"
  /** 맛보기 쪽 — 로그인·교사인증 없이 누구나 본다 */
  everyone?: boolean
  /** 갈래: 영역 안에서 갈래로 나뉘는 세부 연수면 "A"·"B"… (연수 단계 그림에서 선이 갈라진다) */
  branch?: string
  /** 사이드바처럼 좁은 곳에 쓰는 짧은 이름(없으면 label) */
  short?: string
  /** 공개 예정일(예: "11월 8일") — 공개예정 쪽에 '11월 8일 공개예정'으로 보인다. 없으면 '공개예정'만 */
  release?: string
  /** 연수 목록 카드 표지: 흐름 한 줄과 표지 아래에 늘어놓을 그림(public 기준 경로) */
  cover?: { flow: string; shots: string[] }
  /** 연수 목록 카드에만 쓰는 제목: 작은 윗줄(왜 들어야 하는지) + 큰 제목. 없으면 label */
  card?: { hook: string; title: string }
  /** 연수 목록 카드에 '새 연수' 꼬리표 */
  fresh?: boolean
}

export type TrainingStage = "vibecoding" | "agent" | "field"

export type TrainingCourse = {
  /** 주소 가운데: /training/<slug> */
  slug: TrainingStage
  title: string
  eyebrow: string
  description: string
  pages: TrainingPage[]
  /** 줄 맨 끝에 두는 비공개 회원 연수 자리. 볼 수 있는 사람(작성자)에게는 그 글 카드, 다른 사람에게는 자리만 */
  privateSlots?: { postId: string; label: string }[]
}

export const training = {
  title: "바이브코딩",
  description: "연구회 연수자료를 아카이빙합니다",
  basePath: "/training",
  guideLabel: "바이브코딩이란?",
  courses: [
    {
      slug: "vibecoding",
      title: "특수교육 바이브코딩 시작하기",
      eyebrow: "시작하기",
      description: "처음 만나는 AI와 수업 만들기",
      // 2026-11-03 사용자 요청: 열린연수방이란? 말고 모두 공개예정으로 잠금(운영진 포함). basics 는 11월 8일 공개 예정. why는 63에서 비공개 회원 연수로 이전
      pages: [
        // 2026-12-14 01 단계를 연수 4개로 다시 짬(기초 익히기·다양한 방법 익히기·교과별 활용은 빼고 새 2~4번째로).
        // 2026-12-15 사용자 요청: 모든 연수는 교사인증 회원만 본다(everyone 뺌, 회원 연수 글도 TrainingPage 에서 막음)
        { slug: "first-step", label: "바이브코딩 로컬 개발 시작하기", short: "로컬 개발 시작하기", card: { hook: "수업자료 만들기에 가장 잘 맞는 바이브코딩", title: "로컬 개발 시작하기" }, status: "active", cover: { flow: "준비하기 → 첫 앱 만들기", shots: ["/captures/first-step/make-ten.jpg"] } },
        // 2026-12-14 사용자가 다시 만들기로 함 — 화면(/training/vibecoding/handoff)은 남겨 두고 목록에서는 공개예정
        { slug: "handoff", label: "채팅으로 기획하고 인계 문서로 만들기", status: "soon" },
        // 3번째는 목록에는 보이고, 공개하면 교사인증 회원만 본다(everyone 없음)
        { slug: "grill-me", label: "special-grill-me 스킬 설치하기", status: "soon" },
        { slug: "my-idea", label: "내 아이디어로 만들어 보기", status: "soon" },
      ],
      // 2026-12-15 '왜 바이브코딩인가?'(63 비공개 회원 연수)를 5번째 추가 연수 자리로. 다른 사람에게는 자리만 보인다
      privateSlots: [{ postId: "62dc3495-9d6e-49ba-a7ef-126e0f0c273a", label: "왜 바이브코딩인가?" }],
    },
    {
      slug: "agent",
      title: "에이전트코딩 환경구축",
      eyebrow: "최소한의 환경 구축",
      description: "GitHub · Supabase · Vercel · 하네스",
      pages: [
        { slug: "setup", label: "환경구축", status: "soon" },
        // 2026-12-15 사용자 요청: 2~4번째 새로. 연수 돌아보기(설문)는 맨 끝으로
        { slug: "firebase-cloudflare", label: "파이어베이스, 클라우드플레어 이용해보기", status: "soon" },
        { slug: "harness", label: "하네스 엔지니어링 기초", status: "soon" },
        { slug: "github-collab", label: "깃허브 협업의 기초", status: "soon" },
        { slug: "survey", label: "연수 돌아보기", status: "soon" },
      ],
    },
    {
      slug: "field",
      title: "현장 활용",
      eyebrow: "활용하기",
      description: "문제 해결 · 학습 게임 · 수업 HTML",
      // 세 갈래로 나뉜다
      pages: [
        { slug: "problems", label: "현장의 문제 해결하기", status: "soon", branch: "A" },
        {
          slug: "gamification",
          label: "특수교육을 위한 게이미피케이션 자료제작",
          short: "게이미피케이션 자료제작",
          status: "soon",
          branch: "B",
        },
        { slug: "interactive-html", label: "인터랙티브 수업 HTML 제작", status: "soon", branch: "C" },
      ],
    },
  ] satisfies TrainingCourse[] as TrainingCourse[],
  /** 바이브코딩 메뉴의 단계 연수·회원 연수 목록 이름 */
  catalogueLabel: "열린 연수",
  /** 연수 흐름 밖의 협업 프로젝트 바로가기 — 단계 패널 옆 점선 패널(PRD §15) */
  study: { eyebrow: "함께 만들기", title: "협업 프로젝트", description: "공통 관심사를 탐구하며 협업 작품을 만들어요." },
  /** 회원 연수 게시판(49·62). 누구나 보고, 인증 교사가 단계를 골라 올린다. */
  share: {
    title: "함께 여는 연수",
    path: "/training/share",
    /** "soon" 이면 목록·글·쓰기 모두 공개예정으로 막는다(이미 올린 글도, 운영진도). 화면에서만 막음 — 글 자체는 DB 에 그대로 */
    status: "active" as "active" | "soon",
    description: "선생님이 알려 주고 싶은 것을 연수로 열어 주세요. 누구나 보고 배울 수 있어요.",
    notice: "누구나 볼 수 있고, 교사인증 회원은 연수를 올리고 댓글을 남길 수 있어요. 학생 얼굴·이름이 나오는 자료는 올리지 않아요.",
    ctaLabel: "연수 올리기",
    emptyTitle: "첫 연수를 기다리고 있어요",
    writeHeading: "연수 올리기",
    writeGuard: "학생의 얼굴·이름·개인 정보가 나오는 사진이나 자료는 올리지 말아 주세요.",
  },
  /** 공개예정 쪽 표시와, 그 주소로 바로 왔을 때의 안내 */
  soon: {
    label: "공개예정",
    backLabel: "바이브코딩이란? 보기",
  },
  /** 소개 화면: 참여 목적 → 자료의 출발점 → 공유 방식. 단계 목록은 메인에서만 표시한다. */
  guide: {
    heading: "나도 시작할 수 있는, 특수교사의 AI 배움공간",
    lead: "처음 만나는 AI도, 내일의 수업 준비도. 언제든 가볍게 시작해요.",
    purposes: [
      { title: "가볍게 경험하고 싶어요", description: "AI로 무엇을 할 수 있는지, 부담 없이 만나 봐요." },
      { title: "나도 시작하고 싶어요", description: "바이브코딩을 처음 접하는 특수교사도 하나씩 직접 만들어 봐요." },
      { title: "내일 수업에 쓰고 싶어요", description: "우리 학생에게 필요한 수업보조자료를 만들어 수업에 활용해요." },
    ],
    origin: {
      label: "바이브코딩의 시작",
      heading: "교내 연구회에서 시작해, 더 많은 선생님과 함께",
      description: "교내 연구회 선생님들을 위해 만든 연수자료에서 출발했습니다. 함께 배우며 만든 자료와 경험을 나누고, 각자의 교실에 맞게 이어 갑니다.",
    },
    sharing: {
      heading: "배운 경험이 다음 선생님의 연수로",
      steps: ["배우기", "만들기", "나누기"],
      description: "나만의 수업자료와 작은 시도도 연수가 됩니다. 선생님 누구나 연수자료를 제작하고, 교사인증 후 직접 연수를 열 수 있어요.",
      access: [
        { title: "연수 보기", detail: "로그인 없이 누구나" },
        { title: "자료 공유·연수 개설", detail: "교사인증 회원" },
      ],
    },
    ctaLabel: "연수 둘러보기",
    footnote: "공식 연수 시간(학점)으로 인정되지 않아요. 이곳은 자발적 교사들이 모이는 실천 공동체입니다.",
  },
}

/** /training/<영역>/<세부 연수>. 빈 칸은 건너뛴다 */
export const trainingPath = (...slugs: string[]) =>
  [training.basePath, ...slugs].filter(Boolean).join("/")

/** 영역의 첫 번째 동작하는 쪽(없으면 준비 중인 영역) */
export const firstActivePage = (course: TrainingCourse) =>
  course.pages.find((p) => p.status === "active")

/** 공개예정 표시 — 예정일이 있으면 '11월 8일 공개예정', 없으면 '공개예정' */
export const soonLabel = (release?: string) =>
  release ? `${release} ${training.soon.label}` : training.soon.label

/** 영역 안 갈래 수('· 3갈래' 표시용, 갈래가 없으면 0) */
export const branchCount = (course: TrainingCourse) => course.pages.filter((p) => p.branch).length

/** 주소와 글쓰기에서 사용하는 단계 값은 같은 목록으로 검증한다. */
export function isTrainingStage(value: unknown): value is TrainingStage {
  return training.courses.some((course) => course.slug === value)
}

/** 기존 환경구축 자료의 확인된 표지 정보. 같은 단계의 다른 글에는 적용하지 않는다. */
export const setupMaterial = {
  url: "https://vibecoding-setting.vercel.app/",
  heading: "준비하기 → 연결하기 → 만들기",
  topics: ["GitHub", "Supabase", "Vercel"],
  badge: "Windows",
  summary: "3장 · 8단계로 차근차근 따라 해요.",
  /** 카드 표지: 기본 연수 카드와 같은 모양(윗줄·큰 제목·자료 화면) */
  card: { hook: "3가지 필수 플랫폼을 내 AI에 연결하는", title: "최소한의 환경구축", shot: "/captures/setup/platforms.jpg" },
}
