/**
 * 01 단계 연수 1번째 「바이브코딩 로컬 개발 시작하기」(부제: AI를 나의 수업과 나의 업무로 연결하는 첫걸음)와
 * 2번째 「채팅으로 기획하고 인계 문서로 만들기」의 단계 내용. 두 연수가 단계를 나눠 쓴다(TRACKS).
 * 화면 짜임은 '바이브코딩 최소한의 환경구축' 연수와 같다(왼쪽 목차 + 16:9 한 장, 따라 하기 단계는 StepView).
 * 문구·링크·그림은 이 파일에서만 고친다. 화면은 FirstStep.tsx 가 그린다.
 */

import type { Chapter, StepBody, StepGuide, WhyPoint } from "../setup/steps"

export type Course = "A" | "B" | "C"

export const TITLE = "바이브코딩 로컬 개발 시작하기"


/** 두 칸 비교 화면(폴더 vs 채팅 등) */
export interface Compare {
  columns: { title: string; good: boolean; items: string[] }[]
  /** 있으면 두 칸 사이에 화살표와 이 이름을 넣어 '앞 칸 → 뒤 칸' 흐름으로 보여 줘요 */
  via?: string
  note?: string
}

/** 계속 키워 가기 카드 */
export interface GrowTip {
  title: string
  text: string
  copy?: string
}

export interface FsStep {
  id: string
  /** 목차에 보이는 짧은 이름 */
  short: string
  title: string
  /** 제목 옆 로고(public/vibecoding/logos) */
  logo?: string
  /** 화면 종류. 기본은 따라 하기(StepView) */
  kind?: "step" | "compare" | "course" | "grow" | "finish" | "next"
  body?: StepBody
  /** 고른 코스에 따라 덧붙이거나 바꾸는 내용 */
  byCourse?: Partial<Record<Course, Partial<StepBody>>>
  compare?: Compare
  /** 막혔을 때 프롬프트를 붙여 넣을 곳. 기본은 Claude 앱 */
  helpWhere?: string
  /** 2-2 그림 예시를 왼쪽 칸에 보여 줘요 */
  imageExamples?: boolean
  /** 왼쪽 칸에 크게 보여 줄 복사용 프롬프트 */
  prompt?: string
  /** 프롬프트와 함께 붙여 넣는 레퍼런스 그림 */
  promptImage?: { src: string; alt: string }
  /** 왼쪽 칸에 '이렇게 열리면 성공' 그림 */
  result?: { src: string; caption: string }
}

/** 완성 앱 예시. 그림은 public/captures/first-step/, 앱은 public/examples/first-step/ */
export interface CourseInfo {
  id: Course
  tag: string
  title: string
  desc: string
  image: string
  demo: string
  firstRequest: string
  pending?: string
  /** 다른 선생님이 만든 앱이면 만든 분(허락받아 새 탭 링크로만 보여 줘요) */
  credit?: string
}

export const COURSES: CourseInfo[] = [
  {
    id: "A",
    tag: "수업용 게임",
    title: "과일 모으기·가르기",
    desc: "그릇의 과일을 세고 숫자를 끌어다 놓으며 모으기와 가르기를 익혀요.",
    image: "/captures/first-step/course-a-fruit.jpg",
    // 2026-12-14 은티 선생님께 허락받은 앱. 누리집에 복사하지 않고 새 탭 링크로만 연다
    demo: "https://fruit-basic-math.netlify.app/",
    credit: "은티 선생님",
    firstRequest:
      "특수학급 학생들이 쓸 수학 게임을 만들고 싶어. 두 그릇에 과일이 있고, 학생이 각 그릇의 과일 개수를 세어 숫자를 끌어다 놓거나, 과일을 끌어 한 그릇으로 모으며 모으기와 가르기를 익혀. 맞히면 바로 칭찬과 별을 줘. 첨부한 그림처럼 큼직하게 만들고 싶어. 만들기 전에 나에게 필요한 것을 하나씩 물어봐 줘.",
  },
  {
    id: "B",
    tag: "업무용 기록 앱",
    title: "원터치 관찰 기록",
    desc: "학생 이름과 행동 버튼을 누르면 시간과 함께 저장되고, 엑셀 파일로 받아요.",
    image: "/captures/first-step/course-b.jpg",
    demo: "/examples/first-step/b/index.html",
    firstRequest:
      "수업 중에 학생 행동을 빠르게 기록하는 앱을 만들고 싶어. 학생 이름과 행동 버튼을 누르면 시간과 함께 저장되고, 하루가 끝나면 엑셀 파일로 내려받을 수 있으면 좋겠어. 기록은 이 기기 안에만 저장해 줘. 첨부한 그림을 참고하고, 만들기 전에 나에게 필요한 것을 하나씩 물어봐 줘.",
  },
  {
    id: "C",
    tag: "인터랙티브 슬라이드",
    title: "과학 지도서 한 차시를 슬라이드로",
    desc: "교사용 지도서 한 차시를 학생이 눌러 보는 슬라이드로 바꿔요.",
    image: "/captures/first-step/course-c.jpg",
    demo: "/examples/first-step/c/index.html",
    firstRequest:
      "첨부한 과학 교사용 지도서 한 차시로 학생용 인터랙티브 슬라이드를 만들고 싶어. 학생이 눌러 보며 따라올 수 있게 한 장에 하나씩 보여 주면 좋겠어. 만들기 전에 나에게 필요한 것을 하나씩 물어봐 줘.",
    pending: "지도서 파일 준비 중",
  },
]

/** 2-2 그림 예시 — 같은 앱(편의점 진열 게임)을 세 가지 방식으로 */
export const IMAGE_EXAMPLES: { src: string; title: string }[] = [
  { src: "/captures/first-step/example-sketch.jpg", title: "손그림 사진" },
  { src: "/captures/first-step/course-a.jpg", title: "화면 캡처" },
  { src: "/captures/first-step/example-wireframe.jpg", title: "네모 칸 그림" },
]

/** 코스 C 지도서. file 을 채우면(public/materials/) 내려받기 링크가 생긴다 */
export const GUIDEBOOK: { file?: string; label: string } = { label: "과학 지도서 한 차시" }

export const PLAN_LINK = { label: "요금제 보기", href: "https://claude.com/pricing" }

export const NEXT_NOTICE = "다음 연수에서는 만든 자료를 링크로 학생에게 나눠 주는 방법(배포)을 함께 해요."

const CODE_TAB: StepGuide = {
  src: "guides/claude-code-tab.png",
  alt: "Claude 앱의 왼쪽 위. </> 모양 버튼이 Code 탭이에요.",
  width: 305,
  height: 283,
  highlight: { x: 256, y: 17, w: 34, h: 32 },
  label: "Code 탭",
  markScale: 0.55,
}

/** 1번째 연수에서 복사해 보내는 첫 프롬프트. 한 파일로 끝나서 폴더에서 바로 확인할 수 있다. 2026-12-14 빈 폴더에서 레퍼런스 그림(make-ten-ref.png)과 이 문장 그대로 claude -p 로 만들어 본 결과가 public/examples/first-step/make-ten */
const TEN_PROMPT = `첨부한 그림처럼 특수학급 수학 시간에 쓸 '10 만들기' 놀이를 index.html 파일 하나로 만들어 줘.
- 나무 쟁반의 10칸(위 5칸, 아래 5칸)에 문제마다 1~9개의 사과가 먼저 들어 있어.
- 빈칸을 누르면 귤이 '톡' 소리와 함께 통통 튀며 들어가고, 다시 누르면 빠져.
- 쟁반 아래 식(사과 수 + 귤 수 = 10)의 귤 수는 넣을 때마다 바로 바뀌어.
- 10칸이 다 차면 쟁반이 반짝이고 '딩동댕' 소리와 함께 "10이 되었어요!"가 떠. [다음 문제] 버튼이 나와.
- 맨 위 별 5개는 문제를 풀 때마다 하나씩 노랗게 채워져. 5문제를 풀면 끝 화면에 큰 별과 [다시 하기] 버튼을 보여 줘.
- 사과와 귤은 그림 파일 없이 코드(SVG)로 귀엽게 그려 줘.
- 소리는 Web Audio로 만들고, 구석에 소리 끄기 버튼을 둬. 이모지는 쓰지 마.
- 인터넷 없이 열리도록 다른 파일이나 외부 주소는 쓰지 마.
다 만들면 파일이 어느 폴더에 생겼는지 알려 줘.`

/** 앱 창 전체에서 Code 탭 위치(대화·세션 목록은 흐리게 가림) */
const CODE_TAB_WIDE: StepGuide = {
  src: "guides/claude-app-code-tab.png",
  alt: "Claude 앱 창의 왼쪽 위 모서리. 말풍선 버튼 오른쪽의 </> 모양 버튼이 Code 탭이에요.",
  width: 873,
  height: 560,
  highlight: { x: 238, y: 6, w: 36, h: 32 },
  label: "Code 탭",
  labelSide: "right",
}

const WEB = "Claude 웹 채팅(claude.ai)"

export const STEPS: FsStep[] = [
  // 1부 준비하기
  {
    id: "download",
    short: "Claude 앱 받기",
    title: "Claude 데스크톱 앱을 받아요",
    logo: "claude",
    helpWhere: WEB,
    body: {
      lead: ["다운로드 쪽에서 Windows용 설치 파일을 받아요."],
      links: [{ label: "Claude 다운로드", href: "https://claude.com/download", note: "가운데 Windows용 버튼을 눌러요" }],
      guide: {
        src: "guides/claude-download-windows.png",
        alt: "Claude 다운로드 페이지. 가운데 Windows용 다운로드 버튼을 누르면 돼요.",
        width: 1000,
        height: 560,
        highlight: { x: 308, y: 404, w: 225, h: 40 },
        label: "이것 누르기",
      },
      checks: [{ id: "download.1", label: "Windows용 설치 파일을 받았어요" }],
      help: [
        {
          situation: "다운로드가 막혀요",
          prompt:
            "Claude 데스크톱 앱 설치 파일을 받으려는데 브라우저가 다운로드를 막아요. Windows 컴퓨터예요. 다운로드를 허용하는 방법을 쉬운 말로 순서대로 알려 주세요.",
        },
        {
          situation: "학교 PC라 안 받아져요",
          prompt:
            "학교 컴퓨터에서 프로그램 설치 파일이 받아지지 않아요. 정보 담당 선생님께 무엇을 부탁하면 되는지 짧게 정리해 주세요.",
        },
      ],
    },
  },
  {
    id: "install",
    short: "설치하고 로그인",
    title: "설치하고 로그인해요",
    logo: "claude",
    helpWhere: WEB,
    body: {
      lead: ["받은 파일을 열어 설치한 뒤, 유료 요금제 계정으로 로그인해요."],
      links: [],
      flow: [
        { text: "다운로드 폴더에서 받은 파일을 두 번 눌러요" },
        {
          text: "설치가 끝나면 유료 요금제 계정으로 로그인해요",
          note: "로그인 창이 인터넷 창으로 열리면 거기서 로그인하고 Claude 앱으로 돌아와요.",
        },
      ],
      checks: [
        { id: "install.1", label: "설치를 마쳤어요" },
        { id: "install.2", label: "로그인하고 첫 화면을 봤어요" },
      ],
      help: [
        {
          situation: "설치 파일이 안 열려요",
          prompt:
            "Claude 데스크톱 앱 설치 파일을 받았는데 실행이 안 돼요. 제 컴퓨터는 Windows예요. 화면에 뜬 메시지는 \"[메시지를 그대로 적어 주세요]\"예요. 해결 방법을 순서대로 쉽게 알려 주세요.",
        },
        {
          situation: "학교 PC라 설치가 막혀요",
          prompt:
            "학교 컴퓨터에서 프로그램 설치가 관리자 권한 때문에 막혀요. 정보 담당 선생님께 무엇을 부탁하면 되는지 짧게 정리해 주세요.",
        },
      ],
    },
  },
  {
    id: "git",
    short: "Git 설치",
    title: "Git을 설치해요",
    helpWhere: "Claude 앱 채팅",
    body: {
      lead: [
        "Git은 Claude가 내 폴더에서 바뀐 내용을 기록하게 해 주는 프로그램이에요.",
        "설치 창에서는 바꿀 것 없이 [Next]만 계속 누르고 마지막에 [Install]을 눌러요.",
      ],
      links: [{ label: "Git 다운로드", href: "https://git-scm.com/downloads/win", note: "맨 위 Click here to download를 눌러요" }],
      guide: {
        src: "guides/git-windows-download.png",
        alt: "Git 다운로드 페이지. 맨 위 Click here to download 링크 하나만 누르면 돼요.",
        width: 980,
        height: 560,
        highlight: { x: 299, y: 238, w: 169, h: 16 },
        label: "이것만 누르기",
        dim: { x: 282, y: 292, w: 654, h: 268, text: "아래 링크들은 누르지 않아도 돼요" },
      },
      checks: [
        { id: "git.1", label: "Git 설치 파일을 받았어요" },
        { id: "git.2", label: "[Next]만 눌러 설치를 마쳤어요" },
      ],
      help: [
        {
          situation: "설치 창이 안 떠요",
          prompt:
            "Windows에서 Git 설치 파일을 받았는데 눌러도 설치 창이 안 떠요. 다운로드 폴더에서 다시 여는 방법부터 순서대로 쉽게 알려 주세요.",
        },
        {
          situation: "PC 변경 허용 창이 떠요",
          prompt:
            "Git을 설치하는데 \"이 앱이 PC를 변경하도록 허용할까요?\" 창이 떴어요. 눌러도 괜찮은지, 무엇을 누르면 되는지 쉽게 알려 주세요.",
        },
      ],
    },
  },
  {
    id: "restart",
    short: "앱 껐다 켜기",
    title: "Claude 앱을 완전히 껐다가 다시 켜요",
    logo: "claude",
    helpWhere: "Claude 앱 채팅",
    body: {
      lead: ["다시 켜야 Claude 앱이 방금 설치한 Git을 알아봐요. 창의 X만 누르면 꺼지지 않아요."],
      links: [],
      flow: [
        {
          text: "작업 표시줄 오른쪽 아래 Claude 아이콘을 오른쪽 클릭 → [종료]",
          note: "아이콘이 안 보이면 ^ 표시를 눌러 숨은 아이콘을 펼쳐요.",
        },
        { text: "시작 메뉴에서 Claude를 다시 켜요" },
      ],
      checks: [
        { id: "restart.1", label: "앱을 종료했어요" },
        { id: "restart.2", label: "앱을 다시 켰어요" },
      ],
      help: [
        {
          situation: "종료 메뉴가 안 보여요",
          prompt:
            "Windows에서 Claude 데스크톱 앱을 완전히 종료하고 싶은데 작업 표시줄에서 종료 메뉴를 못 찾겠어요. 작업 관리자로 끄는 방법까지 쉽게 알려 주세요.",
        },
      ],
    },
  },
  {
    id: "ready",
    short: "준비 끝 확인",
    title: "Code 탭이 열리는지 확인해요",
    logo: "claude",
    helpWhere: "Claude 앱 채팅",
    body: {
      lead: ["Claude 앱 창 맨 왼쪽 위, 말풍선 옆의 </> 모양이 Code 탭이에요. 눌렀을 때 오류 없이 화면이 뜨면 준비가 끝났어요."],
      links: [],
      guide: CODE_TAB_WIDE,
      checks: [
        { id: "ready.1", label: "Code 탭을 눌렀어요" },
        { id: "ready.2", label: "오류 없이 화면이 떴어요" },
      ],
      help: [
        {
          situation: "Git is required가 떠요",
          prompt:
            "Claude 앱의 Code 탭을 눌렀더니 \"Git is required\" 오류가 떠요. Git은 설치했고 앱도 다시 켰어요. Windows에서 무엇을 확인하면 되는지 순서대로 쉽게 알려 주세요.",
        },
        {
          situation: "Code 탭이 안 보여요",
          prompt:
            "Claude 데스크톱 앱에 로그인했는데 Code 탭(</> 모양)이 안 보여요. 유료 요금제 계정이에요. 구독 확인, 앱 업데이트, 다시 로그인 중 무엇부터 해 보면 되는지 알려 주세요.",
        },
      ],
    },
  },

  // 2부 첫 결과물 만들기
  {
    id: "why-folder",
    kind: "compare",
    short: "채팅과 Claude Code",
    title: "채팅에서 정하고, Claude Code에서 만들어요",
    compare: {
      via: "인계 문서",
      columns: [
        {
          title: "Claude 채팅",
          good: false,
          items: ["만들 것을 이야기하며 아이디어를 구체화해요", "필요한 내용을 조사해요", "정한 내용을 개발 인계 문서로 정리해요"],
        },
        {
          title: "Claude Code",
          good: true,
          items: ["인계 문서를 받아 내 폴더에서 개발해요", "만든 파일이 내 컴퓨터에 남아요", "다음에 같은 폴더를 열어 이어서 고쳐요"],
        },
      ],
      note: "그래서 다음 단계부터 채팅에서 먼저 정하고, 인계 문서를 받아 Code 탭으로 옮겨요.",
    },
  },
  {
    id: "what-to-make",
    kind: "compare",
    short: "만들 수 있는 것",
    title: "오늘 만들 수 있는 것",
    compare: {
      columns: [
        {
          title: "만들 수 있어요",
          good: true,
          items: [
            "퀴즈·게임·시뮬레이션",
            "수업 도구·인터랙티브 슬라이드",
            "학생 활동 기록(그 기기에 저장하고 파일로 내려받기)",
          ],
        },
        {
          title: "오늘은 만들지 않아요",
          good: false,
          items: ["로그인", "여러 사람의 기록을 한곳에 모으기"],
        },
      ],
      note: "기기에 저장한 기록은 그 브라우저에만 남고, 브라우저 기록을 지우면 함께 사라져요.",
    },
  },
  {
    id: "course",
    kind: "course",
    short: "코스 고르기",
    title: "오늘 만들어 볼 것을 하나 골라요",
  },
  {
    id: "chat",
    short: "새 채팅 열기",
    title: "Claude 앱에서 새 채팅을 열어요",
    logo: "claude",
    body: {
      lead: ["만들 것을 구체화하고 조사하는 일은 채팅에서 해요. Code 탭이 아니라 채팅 화면에서 시작해요."],
      links: [],
      guide: {
        ...CODE_TAB,
        alt: "Claude 앱의 왼쪽 위. </> 왼쪽의 말풍선 버튼이 채팅이에요.",
        highlight: { x: 217, y: 17, w: 34, h: 32 },
        label: "채팅",
        caption: "왼쪽 위 말풍선 누르고 [새 채팅]",
      },
      checks: [{ id: "chat.1", label: "새 채팅을 열었어요" }],
      help: [
        {
          situation: "새 채팅이 어디 있는지 몰라요",
          prompt: "Claude 데스크톱 앱에서 Code 탭 말고 일반 채팅으로 새 대화를 여는 버튼이 어디 있는지 알려 주세요.",
        },
      ],
    },
  },
  {
    id: "request",
    short: "요청과 그림 보내기",
    title: "만들고 싶은 것과 완성 화면 그림을 보내요",
    logo: "claude",
    imageExamples: true,
    body: {
      lead: ["그림은 잘 그릴 필요 없어요. 아래 셋 중 하나면 돼요."],
      links: [],
      checks: [
        { id: "request.1", label: "첫 요청문을 붙여 넣었어요" },
        { id: "request.2", label: "그림을 함께 올리고 보냈어요" },
      ],
      help: [
        {
          situation: "그림 올리는 곳을 몰라요",
          prompt: "Claude 앱 채팅창에 그림 파일을 함께 올리는 방법을 알려 주세요. 클립 모양 버튼과 끌어다 놓기 둘 다 알려 주세요.",
        },
        {
          situation: "폰 사진을 PC로 옮기기",
          prompt: "폰으로 찍은 손그림 사진을 학교 Windows PC로 옮기는 쉬운 방법을 두세 가지 알려 주세요.",
        },
      ],
    },
  },
  {
    id: "answer",
    short: "질문에 답하기",
    title: "Claude의 질문에 하나씩 답해요",
    logo: "claude",
    body: {
      lead: ["Claude가 묻는 것에 답하다 보면 만들 것이 또렷해져요.", "모르는 질문은 \"네가 정해 줘\"라고 해도 돼요."],
      links: [],
      tip: { title: "질문이 너무 많으면 이렇게 말해요", phrase: "중요한 것만 3개 물어봐 줘" },
      checks: [{ id: "answer.1", label: "질문에 다 답했어요" }],
      help: [
        {
          situation: "질문이 어려워요",
          prompt: "방금 한 질문을 코딩을 모르는 교사도 답할 수 있게 예시와 함께 다시 물어봐 줘.",
        },
      ],
    },
  },
  {
    id: "handoff",
    short: "인계 문서 받기",
    title: "인계 문서와 첫 프롬프트를 받아요",
    logo: "claude",
    body: {
      lead: ["지금까지 정한 내용을 Code 탭에 넘길 문서로 정리해 달라고 해요."],
      links: [],
      checks: [
        { id: "handoff.1", label: "아래 문장을 보냈어요", ask: "클로드 코드에 넘길 인계 문서와 첫 프롬프트를 만들어 줘" },
        { id: "handoff.2", label: "인계 문서를 내려받았어요" },
        { id: "handoff.3", label: "첫 프롬프트를 복사해 두었어요" },
      ],
      help: [
        {
          situation: "내려받기 버튼이 없어요",
          prompt: "인계 문서를 내려받을 수 있는 파일(.md)로 만들어 줘.",
        },
      ],
    },
  },
  {
    id: "session",
    short: "Code 탭 새 세션",
    title: "Code 탭에서 새 세션을 열어요",
    logo: "claude",
    body: {
      lead: ["Code 탭에서는 내 컴퓨터의 폴더를 열고, 그 안에 직접 만들어요."],
      links: [],
      guide: [
        { ...CODE_TAB, caption: "① 왼쪽 위 </> 누르기" },
        {
          src: "guides/claude-new-session.png",
          alt: "Claude 앱 왼쪽 위. 새로 생성 버튼을 누르면 새 세션이 열려요.",
          width: 307,
          height: 237,
          highlight: { x: 8, y: 95, w: 275, h: 27 },
          label: "새로 생성",
          markScale: 0.55,
          caption: "② [새로 생성] 누르기",
        },
      ],
      checks: [
        { id: "session.1", label: "Code 탭을 열었어요" },
        { id: "session.2", label: "[새로 생성]을 눌렀어요" },
      ],
      help: [
        {
          situation: "Code 탭이 안 보여요",
          prompt: "Claude 데스크톱 앱에 Code 탭이 안 보여요. 앱 업데이트와 다시 로그인하는 방법을 순서대로 알려 주세요.",
        },
      ],
    },
  },
  {
    id: "folder",
    short: "폴더 만들어 연결",
    title: "새 폴더를 만들어 연결해요",
    logo: "claude",
    body: {
      lead: ["내 컴퓨터에 이 앱만 담을 폴더를 하나 만들고, Code 탭에서 그 폴더를 골라요."],
      links: [],
      flow: [
        {
          text: "파일 탐색기 → [내 PC] → [로컬 디스크 (C:)] → 빈 곳 오른쪽 클릭 → [새로 만들기] → [폴더]",
          note: "이름은 영어로 지어요. 예: my-first-app",
        },
        { text: "입력창 위 [폴더 없음] → [폴더 열기…]로 그 폴더를 골라요" },
      ],
      guide: {
        src: "guides/claude-open-folder.png",
        alt: "입력창 위 폴더 없음 버튼을 누르면 폴더 열기 메뉴가 나와요.",
        width: 450,
        height: 187,
        highlight: { x: 138, y: 36, w: 168, h: 26 },
        label: "폴더 열기",
        markScale: 0.55,
        labelSide: "right",
      },
      checks: [
        { id: "folder.1", label: "영어 이름 폴더를 만들었어요" },
        { id: "folder.2", label: "Code 탭에서 그 폴더를 열었어요" },
      ],
      help: [
        {
          situation: "폴더 이름을 한글로 했어요",
          prompt: "Windows에서 폴더 이름을 한글에서 영어로 바꾸는 방법을 알려 주세요. 이미 Claude Code에서 열었다면 다시 여는 방법도 알려 주세요.",
        },
      ],
    },
  },
  {
    id: "put-doc",
    short: "인계 문서 넣기",
    title: "그 폴더에 인계 문서를 넣어요",
    body: {
      lead: ["내려받은 인계 문서를 방금 만든 폴더로 끌어다 놓아요. 보통 다운로드 폴더에 있어요."],
      links: [],
      checks: [{ id: "put-doc.1", label: "인계 문서를 폴더에 넣었어요" }],
      help: [
        {
          situation: "파일을 못 찾겠어요",
          prompt: "Windows에서 방금 내려받은 파일이 어디 있는지 찾는 방법과, 그 파일을 다른 폴더로 옮기는 방법을 쉽게 알려 주세요.",
        },
      ],
    },
    byCourse: {
      C: {
        lead: [
          "내려받은 인계 문서와 과학 지도서 한 차시 파일을 방금 만든 폴더로 함께 끌어다 놓아요.",
          "지도서 파일은 준비 중이에요. 가지고 있는 지도서 한 차시 PDF를 넣어도 돼요.",
        ],
        checks: [
          { id: "put-doc.1", label: "인계 문서를 폴더에 넣었어요" },
          { id: "put-doc.2", label: "지도서 파일도 넣었어요" },
        ],
      },
    },
  },
  {
    id: "first-prompt",
    short: "첫 프롬프트 보내기",
    title: "첫 프롬프트를 붙여 넣고 보내요",
    logo: "claude",
    body: {
      lead: [
        "복사해 둔 첫 프롬프트를 Code 탭 입력창에 붙여 넣어요.",
        "Claude가 무언가를 해도 되는지 물으면 읽어 보고 [허용]을 눌러요. 다 만들면 Claude가 알려 줘요.",
      ],
      links: [],
      checks: [
        { id: "first-prompt.1", label: "첫 프롬프트를 보냈어요" },
        { id: "first-prompt.2", label: "다 만들었다는 답을 받았어요" },
      ],
      help: [
        {
          situation: "허용해도 되는지 모르겠어요",
          prompt: "방금 허용해 달라고 한 일이 무엇인지, 내 컴퓨터에 어떤 영향이 있는지 쉬운 말로 설명해 줘.",
        },
        {
          situation: "프롬프트를 잃어버렸어요",
          prompt: "이 폴더에 있는 인계 문서를 읽고, 거기 적힌 대로 만들기 시작해 줘.",
        },
      ],
    },
  },
  {
    id: "preview",
    short: "직접 눌러 보기",
    title: "결과 화면을 직접 눌러 봐요",
    logo: "claude",
    body: {
      lead: ["미리보기로 열어 버튼을 눌러 보고, 생각한 대로 움직이는지 확인해요."],
      links: [],
      checks: [
        { id: "preview.1", label: "미리보기를 열었어요", ask: "미리보기로 열어 줘" },
        { id: "preview.2", label: "직접 눌러 봤어요" },
      ],
      help: [
        { situation: "화면이 하얘요", prompt: "미리보기 화면이 하얗게 나와. 원인을 찾아서 고쳐 줘." },
        { situation: "버튼이 안 눌려요", prompt: "[버튼 이름]을 눌러도 아무 일이 없어. 원인을 찾아서 고쳐 줘." },
      ],
    },
  },
  {
    id: "fix",
    short: "말로 고치기",
    title: "마음에 안 드는 곳 하나를 말로 고쳐요",
    logo: "claude",
    body: {
      lead: ["한 번에 하나만 말하고, 바뀐 화면을 확인한 뒤 다음을 말해요."],
      links: [],
      checks: [
        { id: "fix.1", label: "고칠 곳 하나를 말했어요", ask: "버튼을 더 크게 해 줘" },
        { id: "fix.2", label: "바뀐 화면을 확인했어요" },
      ],
      help: [{ situation: "엉뚱하게 바뀌었어요", prompt: "방금 바꾼 거 되돌려 줘." }],
    },
  },

  // 1번째 연수: 폴더 만들기와 열기를 나눠서
  {
    id: "folder-make",
    short: "새 폴더 만들기",
    title: "내 컴퓨터에 새 폴더를 만들어요",
    body: {
      lead: ["이 앱만 담을 빈 폴더를 하나 만들어요. Claude가 만든 파일이 모두 여기에 들어가요."],
      links: [],
      flow: [
        { text: "키보드에서 [Windows 로고 키]와 [E]를 함께 눌러 파일 탐색기를 열어요" },
        { text: "왼쪽에서 [내 PC] → [로컬 디스크 (C:)]를 눌러요" },
        { text: "빈 곳을 오른쪽 클릭 → [새로 만들기] → [폴더]를 눌러요" },
        { text: "이름을 make-ten 로 바꾸고 Enter를 눌러요", note: "이름은 영어와 숫자, - 만 써요. 한글이나 띄어쓰기는 오류가 나기 쉬워요." },
      ],
      checks: [
        { id: "folder-make.1", label: "C: 에 새 폴더를 만들었어요" },
        { id: "folder-make.2", label: "이름을 make-ten 로 바꿨어요" },
      ],
      help: [
        {
          situation: "폴더 이름을 한글로 했어요",
          prompt: "Windows에서 폴더 이름을 한글에서 영어로 바꾸는 방법을 쉽게 알려 주세요.",
        },
        {
          situation: "C: 에 폴더가 안 만들어져요",
          prompt: "Windows에서 로컬 디스크 C: 에 새 폴더를 만들 수 없다고 나와요. 대신 문서 폴더 안에 만드는 방법을 알려 주세요.",
        },
      ],
    },
  },
  {
    id: "folder-open",
    short: "Code 탭에서 폴더 열기",
    title: "Code 탭에서 그 폴더를 열어요",
    logo: "claude",
    body: {
      lead: ["Code 탭 입력창 바로 아래의 폴더 버튼으로, 방금 만든 폴더를 골라요."],
      links: [],
      flow: [
        { text: "입력창 아래 [폴더를 선택하세요]를 눌러요" },
        { text: "펼쳐진 메뉴 맨 아래 [폴더 열기…]를 눌러요" },
        { text: "창이 열리면 [로컬 디스크 (C:)] → make-ten 를 고르고 [폴더 선택]을 눌러요" },
        { text: "버튼 글자가 make-ten 로 바뀌면 연결 끝이에요" },
      ],
      guide: {
        src: "guides/claude-folder-menu.png",
        alt: "입력창 아래 폴더를 선택하세요를 누르면 위로 메뉴가 펼쳐지고, 맨 아래에 폴더 열기가 있어요.",
        width: 800,
        height: 415,
        highlight: { x: 128, y: 340, w: 182, h: 36 },
        label: "폴더 열기",
        labelSide: "right",
        caption: "아래 [폴더를 선택하세요] → 맨 아래 [폴더 열기…]",
      },
      checks: [
        { id: "folder-open.1", label: "[폴더 열기…]로 make-ten 를 골랐어요" },
        { id: "folder-open.2", label: "버튼 글자가 make-ten 로 바뀌었어요" },
      ],
      help: [
        {
          situation: "폴더 버튼이 안 보여요",
          prompt: "Claude 데스크톱 앱 Code 탭에서 작업할 폴더를 고르는 버튼이 어디 있는지 알려 주세요.",
        },
      ],
    },
  },

  // 1번째 연수: 프롬프트 하나로 첫 앱
  {
    id: "make",
    short: "프롬프트로 만들기",
    title: "그림과 프롬프트를 붙여 넣고 보내요",
    logo: "claude",
    prompt: TEN_PROMPT,
    promptImage: {
      src: "/captures/first-step/make-ten-ref.png",
      alt: "10 만들기 레퍼런스 그림: 나무 쟁반 10칸에 사과 4개와 귤 3개, 아래에 4 + 3 = 10 식과 다음 문제 버튼",
    },
    body: {
      lead: [
        "그림과 프롬프트를 차례로 복사해 Code 탭 입력창에 붙여 넣고(Ctrl+V) 보내요.",
        "Claude가 파일을 만들어도 되는지 물으면 [허용]을 눌러요. 다 만들면 Claude가 알려 줘요.",
      ],
      links: [],
      checks: [
        { id: "make.0", label: "그림을 입력창에 붙여 넣었어요" },
        { id: "make.1", label: "프롬프트를 보냈어요" },
        { id: "make.2", label: "다 만들었다는 답을 받았어요" },
      ],
      help: [
        {
          situation: "허용해도 되는지 모르겠어요",
          prompt: "방금 허용해 달라고 한 일이 무엇인지, 내 컴퓨터에 어떤 영향이 있는지 쉬운 말로 설명해 줘.",
        },
        { situation: "그림이 안 붙어요", prompt: "Claude 데스크톱 앱 Code 탭 입력창에 그림 파일을 첨부하는 방법을 알려 줘. 붙여 넣기가 안 되면 내려받은 파일로 넣는 방법도 알려 줘." },
        { situation: "폴더가 아닌 곳에 만들었대요", prompt: "방금 만든 파일을 지금 연 폴더 안에 index.html 로 다시 만들어 줘." },
      ],
    },
  },
  {
    id: "files",
    short: "폴더에서 확인",
    title: "폴더에서 만든 파일을 열어 봐요",
    result: { src: "/captures/first-step/make-ten.jpg", caption: "빈칸을 눌러 귤이 들어가면 성공이에요. 모양은 조금 달라도 괜찮아요." },
    body: {
      lead: [
        "앞에서 만든 폴더를 파일 탐색기로 열면 index.html 파일이 생겨 있어요. 이 파일이 방금 만든 앱이에요.",
        "두 번 누르면 인터넷 창으로 열려요. 빈칸을 눌러 귤을 채우고, 10이 되면 소리가 나는지 확인해요.",
      ],
      links: [],
      flow: [
        { text: "파일 탐색기 → [내 PC] → [로컬 디스크 (C:)] → make-ten" },
        { text: "index.html 을 두 번 눌러 열어요", note: "다음에 고칠 때도 같은 폴더를 Code 탭에서 열면 이어서 고쳐요." },
      ],
      checks: [
        { id: "files.1", label: "폴더에서 index.html 을 찾았어요" },
        { id: "files.2", label: "두 번 눌러 열고 한 문제를 풀어 봤어요" },
      ],
      help: [
        { situation: "파일이 안 보여요", prompt: "방금 만든 파일이 어느 폴더에 있는지 전체 경로로 알려 줘." },
        { situation: "열었는데 화면이 하얘요", prompt: "index.html 을 열었는데 화면이 하얗게 나와. 원인을 찾아서 고쳐 줘." },
      ],
    },
  },

  // 써 보고 다음으로
  {
    id: "tablet",
    short: "교실에서 쓰기",
    title: "교실 PC와 태블릿에서 써 봐요",
    body: {
      lead: [
        "만든 앱은 index.html 파일 하나예요. 이 파일만 옮기면 인터넷이 없어도 다른 기기에서 열려요.",
        "교실 TV에 띄워 함께 풀거나, 태블릿에 옮겨 학생이 직접 눌러 보게 해요.",
      ],
      links: [],
      flow: [
        { text: "교실 PC: index.html 을 USB나 클라우드로 옮겨 두 번 눌러 열어요", note: "F11을 누르면 전체 화면이 돼요. TV나 전자칠판에 띄워 함께 풀어요." },
        { text: "태블릿: index.html 을 클라우드(구글 드라이브 등)에 올리거나 케이블로 옮겨요" },
        { text: "태블릿의 파일 앱에서 index.html 을 눌러 Chrome·Safari 같은 브라우저로 열어요", note: "기기에 따라 파일로 열기가 어렵거나 소리가 안 날 수 있어요. 그럴 땐 다음 수업에서 받는 웹 주소로 열면 돼요." },
      ],
      checks: [{ id: "tablet.1", label: "교실 PC나 태블릿 중 한 곳에서 열어 봤어요" }],
      help: [
        { situation: "태블릿에서 안 열려요", prompt: "만든 index.html 을 태블릿(갤럭시탭이나 아이패드)에서 열려고 해. 파일을 옮기고 브라우저로 여는 방법을 기기별로 쉬운 말로 알려 줘." },
        { situation: "태블릿 화면에 안 맞아요", prompt: "태블릿 가로 화면에 꽉 차게 바꿔 줘. 손가락으로 누르기 쉽게 칸을 더 키워 줘." },
      ],
    },
  },
  {
    id: "next",
    kind: "next",
    short: "다음 수업",
    title: "다음 수업 예고: 웹 주소로 배포하기",
  },

  // 계속 키워 가기
  {
    id: "grow",
    kind: "grow",
    short: "이어서 고칠 때",
    title: "다음에 이어서 고칠 때",
  },
  {
    id: "finish",
    kind: "finish",
    short: "다음에 만들 것",
    title: "다음에 만들어 보고 싶은 것을 적어 둬요",
  },
]

/** 다음 수업 예고 쪽 */
export const NEXT_CLASS = {
  lead: "오늘 만든 앱을 인터넷에 올려 나만의 웹 주소를 받아요. 파일을 옮기지 않아도 주소만 있으면 어느 기기에서든 열려요.",
  points: [
    { icon: "cloud", title: "내 폴더의 앱을 인터넷에 올려요", desc: "오늘 만든 make-ten 폴더를 그대로 올려요." },
    { icon: "share", title: "웹 주소와 QR로 나눠 줘요", desc: "학생 태블릿에서 주소를 열거나 QR을 찍으면 바로 시작해요." },
    { icon: "history", title: "고치면 같은 주소에 바로 반영돼요", desc: "Code 탭에서 고치고 다시 올리면 학생 화면도 새것이 돼요." },
  ] as IntroPoint[],
}

export const GROW_TIPS: GrowTip[] = [
  { title: "같은 폴더를 다시 열어요", text: "Code 탭에서 같은 폴더를 고르면 하던 곳부터 이어서 해요." },
  { title: "한 번에 하나씩 요청해요", text: "요청하고, 확인하고, 다음을 요청해요. 한꺼번에 말하면 엉뚱해지기 쉬워요." },
  { title: "바꿀 때마다 눌러 봐요", text: "바꾼 곳을 그때그때 확인하면 나중에 헤매지 않아요." },
  { title: "망가지면 되돌려 달라고 해요", text: "이렇게 말하면 바로 앞 상태로 돌아가요.", copy: "방금 바꾼 거 되돌려 줘" },
  { title: "새 기능도 그림과 함께 줘요", text: "원하는 화면 그림을 함께 주면 더 정확하게 만들어요." },
]

/** 표지 오른쪽 '연수가 끝나면 이런 앱이 생겨요'에 보이는 앱 */
export interface ShowcaseApp {
  tag: string
  title: string
  image: string
  demo: string
  credit?: string
}

/** 들어가며 쪽의 아이콘 항목. 아이콘은 '왜 바이브코딩인가?'(WhyView)와 같은 묶음 */
export interface IntroPoint {
  icon: WhyPoint["icon"]
  title: string
  desc?: string
}

/** 표지 다음 '들어가며' 두 쪽: 목표·뜻(1) → 채팅창과 내 PC 비교(2). '왜 바이브코딩인가?' 연수와 같은 서식 */
export interface TrackGoal {
  headline: string
  lead: string
  goals: IntroPoint[]
  /** 뜻 상자 아래 강조 띠 */
  key: string
  defines: { term: string; text: string; origin?: string; pros?: string[] }[]
  compare: {
    title: string
    lead: string
    before: { label: string; tools: string; points: IntroPoint[] }
    after: { label: string; tools: string; points: IntroPoint[] }
    closing: string
  }
}

/** 들어가며 맨 앞: 교육자료는 왜 로컬 개발인가(당위성). 교육자료의 특성 → 로컬 개발이 채우는 방식 */
export interface TrackWhy {
  headline: string
  lead: string
  rows: { icon: IntroPoint["icon"]; trait: string; title: string; text: string }[]
  /** 결론 띠 */
  key: string
  /** 로컬이 정답이 아닌 때·주의 */
  note: string
}

/** 들어가며: 바이브코딩의 네 가지 환경(코드가 어디에 있고 어디서 실행되는가) */
export interface TrackEnvs {
  headline: string
  lead: string
  items: { name: string; place: string; tools: string; good: string; limit: string; today?: boolean }[]
  closing: string
}

/** 한 연수: 표지·부(목차 묶음)·저장 이름. 부의 steps 는 STEPS 의 id 를 순서대로 */
export interface Track {
  slug: string
  title: string
  /** 꼬리줄·좁은 머리줄에 쓰는 짧은 이름 */
  short: string
  subtitle: string
  storageKey: string
  /** 표지 다음에 유료 요금제를 묻는지 */
  askPlan: boolean
  showcase: ShowcaseApp[]
  /** 들어가며 맨 앞의 '왜 로컬 개발인가' */
  why?: TrackWhy
  /** 들어가며 둘째: 바이브코딩의 네 가지 환경 */
  envs?: TrackEnvs
  /** 표지 다음에 보여 주는 학습 목표와 오늘 처음 만나는 말 */
  goal?: TrackGoal
  parts: Chapter[]
  /** 마지막 화면의 [다음] — 없으면 연수 목록 */
  next?: { label: string; path: string }
}

const part = (id: string, title: string, steps: string[]): Chapter => ({ id, short: title, title, lead: "", steps })

export const TEN_APP: ShowcaseApp = {
  tag: "첫 앱",
  title: "10 만들기 과일 쟁반",
  image: "/captures/first-step/make-ten.jpg",
  demo: "/examples/first-step/make-ten/index.html",
}

export const TRACKS: Record<"first" | "handoff", Track> = {
  first: {
    slug: "first-step",
    title: TITLE,
    short: "로컬 개발 시작하기",
    subtitle: "AI를 나의 수업과 나의 업무로 연결하는 첫걸음",
    storageKey: "first-step:v2",
    askPlan: true,
    showcase: [TEN_APP],
    why: {
      headline: "교육자료는 왜 로컬 개발일까요?",
      lead: "교육자료는 그림을 보며 만들고, 학생에 맞춰 여러 번 고치고, 다음 학기에도 다시 써요.",
      rows: [
        { icon: "folder", trait: "그림과 화면이 학습을 이끌어요", title: "원본을 잃지 않아요", text: "레퍼런스 그림이 폴더에 파일로 남아, 열 번째 고칠 때도 같은 원본과 견줘요." },
        { icon: "fix", trait: "학생의 조작은 예상하기 어려워요", title: "고치는 한 바퀴가 짧아요", text: "AI가 실행·수정·재확인을 이어서 하고, 나는 눌러 보며 터치와 속도만 살펴요." },
        { icon: "shield", trait: "학생 수준마다 조금씩 달라야 해요", title: "망가져도 되돌릴 수 있어요", text: "저장해 둔 시점으로 되돌릴 수 있어, 학생에 맞춘 시도를 부담 없이 해요." },
        { icon: "history", trait: "한 번 쓰고 끝나지 않아요", title: "자료가 내 것으로 쌓여요", text: "다음 학기에 같은 폴더를 열어 이어서 고치고, 새 단원용으로 바꿔요." },
      ],
      key: "그림이 있고, 여러 번 고치며 계속 쓸 교육자료라면 로컬 개발이 가장 알맞아요.",
      note: "내일 한 번 쓸 한 화면 퀴즈는 채팅창이 더 빨라요. AI가 읽은 파일은 AI 회사 서버로 가니, 학생 이름·사진·평가 기록은 폴더에 넣지 않아요.",
    },
    envs: {
      headline: "바이브코딩, 어디에서 만들까요?",
      lead: "말로 AI에게 만들게 하는 방법은 같아요. 코드가 어디에 있고 어디서 실행되느냐에 따라 네 가지로 나뉘어요.",
      items: [
        { name: "채팅창 개발", place: "대화창 안", tools: "Claude 아티팩트 · ChatGPT · 제미나이 캔버스", good: "한 화면짜리 게임·퀴즈, 시안 확인", limit: "커지면 고치고 관리하기 어려워요" },
        { name: "앱 빌더", place: "업체의 웹사이트", tools: "Lovable · Bolt · v0 · Replit", good: "설치 없이 로그인·저장까지 있는 앱", limit: "요금과 기능이 업체에 묶이기 쉬워요" },
        { name: "로컬 개발", place: "내 컴퓨터 폴더", tools: "Claude Code · Codex · Cursor", good: "오래 키울 앱, 그림·파일이 많은 앱", limit: "설치가 필요하고 컴퓨터가 켜져 있어야 해요", today: true },
        { name: "클라우드 개발", place: "AI 회사의 원격 컴퓨터", tools: "Claude Code 웹 · Codex 클라우드", good: "오래 걸리는 작업, 밖에서 폰으로 지시", limit: "깃허브 연결이 필요하고 내 PC 파일은 못 봐요" },
      ],
      closing: "오늘은 로컬 개발로 내 컴퓨터 폴더에 첫 앱을 만들어요.",
    },
    goal: {
      headline: "Claude Code로 첫 로컬 개발을 해 봐요",
      lead: "코딩을 몰라도 말로 부탁하면, AI가 내 컴퓨터 폴더에 앱 파일을 직접 만들어요.",
      goals: [
        { icon: "robot", title: "Claude Code 준비하기", desc: "Claude 앱을 설치하고 Code 탭이 열리게 해요." },
        { icon: "folder", title: "작업 폴더 연결하기", desc: "내 컴퓨터에 폴더를 만들어 Code 탭에 연결해요." },
        { icon: "idea", title: "첫 앱 만들어 보기", desc: "그림과 프롬프트로 '10 만들기'를 만들고 직접 해 봐요." },
      ],
      key: "로컬 개발을 해야 내가 원하는 교육자료를 꾸준히 만들어 낼 수 있어요.",
      defines: [
        { term: "바이브코딩", text: "만들고 싶은 것을 말로 설명하면 AI가 코드를 써 주는 방식이에요.", origin: "2025년 2월, AI 연구자 안드레이 카파시가 처음 붙인 이름이에요." },
        {
          term: "로컬 개발",
          text: "내 컴퓨터(로컬) 폴더 안에서 앱 파일을 만들고, 고치며 키워 가는 방식이에요.",
          pros: ["만든 앱이 내 파일로 남아요", "언제든 같은 폴더를 열어 이어서 고쳐요", "인터넷 없이 교실 PC·태블릿에서 열어요"],
        },
      ],
      compare: {
        title: "채팅창을 넘어, 내 PC 폴더에서",
        lead: "같은 Claude라도 어디에서 만드느냐에 따라 코드가 남는 곳이 달라요.",
        before: {
          label: "채팅창에서 만들 때",
          tools: "Claude 채팅 · 제미나이",
          points: [
            { icon: "chat", title: "코드가 대화 속에만 있어요" },
            { icon: "history", title: "고칠 때마다 다시 복사해 붙여 넣어요" },
            { icon: "share", title: "파일로 만들어 옮기는 일은 내가 해요" },
          ],
        },
        after: {
          label: "Claude Code로 내 PC에서 만들 때",
          tools: "로컬 개발",
          points: [
            { icon: "history", title: "버전을 올리며 아이디어를 계속 키워 가요", desc: "처음 만든 앱에 기능을 하나씩 더하며 우리 반에 맞게 넓혀 가요." },
            { icon: "folder", title: "코드가 내 폴더에 파일로 남아요", desc: "인터넷 없이 열고, 다음에 같은 폴더에서 이어서 고쳐요." },
            { icon: "robot", title: "AI가 파일을 직접 만들고 고쳐요", desc: "나는 말로 부탁하고, 결과를 눌러 보며 고칠 곳을 말해요." },
            { icon: "idea", title: "그림을 붙여 원하는 모양을 보여 줘요", desc: "레퍼런스 그림이 있으면 생각한 모양에 가깝게 나와요." },
          ],
        },
        closing: "오늘은 그 첫 파일, '10 만들기'를 내 폴더에 만들어요.",
      },
    },
    parts: [
      part("p1", "준비하기", ["download", "install", "git", "restart", "ready"]),
      part("p2", "첫 앱 만들기", ["session", "folder-make", "folder-open", "make", "files"]),
      part("p3", "교실에서 쓰기", ["tablet", "next"]),
    ],
  },
  handoff: {
    slug: "handoff",
    title: "채팅으로 기획하고 인계 문서로 만들기",
    short: "기획과 인계 문서",
    subtitle: "채팅에서 그림과 함께 기획하고, 인계 문서로 Claude Code에서 만들어요",
    storageKey: "handoff:v1",
    askPlan: false,
    showcase: COURSES,
    parts: [
      part("p1", "채팅에서 기획하기", ["why-folder", "what-to-make", "course", "chat", "request", "answer", "handoff"]),
      part("p2", "Claude Code로 만들기", ["session", "folder", "put-doc", "first-prompt", "preview", "fix"]),
      part("p3", "계속 키워 가기", ["grow", "finish"]),
    ],
  },
}

/** 연수의 단계를 목차 순서대로 */
export const trackSteps = (t: Track): FsStep[] => t.parts.flatMap((p) => p.steps.map((id) => STEPS.find((s) => s.id === id)!))

/** 코스에 맞춘 내용. 2-2(request)는 고른 코스의 첫 요청문을 복사 문장으로 넣는다 */
export function bodyFor(step: FsStep, course: Course | null): StepBody | undefined {
  if (!step.body) return undefined
  const extra = course ? step.byCourse?.[course] : undefined
  const body = { ...step.body, ...extra }
  if (step.id === "request") {
    const info = COURSES.find((c) => c.id === course)
    body.checks = body.checks.map((c, i) => (i === 0 && info ? { ...c, ask: info.firstRequest } : c))
    if (!info) body.lead = [...body.lead, "코스를 먼저 고르면 첫 요청문이 여기에 나와요."]
  }
  return body
}

/** 단계를 마쳤는지. 체크가 있는 단계는 다 체크했을 때, 나머지는 지나갔을 때(id로 표시) */
export function isStepDone(step: FsStep, course: Course | null, checks: Record<string, boolean>): boolean {
  const body = bodyFor(step, course)
  if (body && body.checks.length) return body.checks.every((c) => checks[c.id])
  return !!checks[step.id]
}
