/**
 * 연수 「AI를 나의 수업과 나의 업무로 연결하는 첫걸음」의 단계 내용.
 * 문구·링크·캡처 파일 이름은 이 파일에서만 고친다. 화면은 FirstStep.tsx 가 그린다.
 * 캡처 그림은 public/captures/first-step/ 에 file 이름으로 넣으면 자리 표시 대신 그림이 뜬다(파일이 없으면 자리 표시).
 */

import type { StepGuide } from "../setup/steps"

export type Course = "A" | "B" | "C"

export type PartId = "start" | "p1" | "p2" | "p3" | "end"

export interface Part {
  id: PartId
  title: string
  /** 지도·목차에 쓰는 짧은 이름 */
  short: string
  /** 이 부의 마지막 단계를 체크하면 보이는 완료 문구 */
  doneMessage?: string
}

export const PARTS: Part[] = [
  { id: "start", title: "이 연수가 전하고 싶은 것", short: "시작" },
  {
    id: "p1",
    title: "1부 준비물",
    short: "1부 준비물",
    doneMessage: "1부 완료. Code 탭에서 폴더 고르기 화면이 오류 없이 떴다면 준비가 끝났어요.",
  },
  {
    id: "p2",
    title: "2부 첫 결과물 만들기",
    short: "2부 첫 결과물",
    doneMessage: "2부 완료. 내 폴더에서 첫 결과물을 만들고, 말로 고치는 것까지 해 봤어요.",
  },
  { id: "p3", title: "3부 계속 키워 가기", short: "3부 계속 키워 가기" },
  { id: "end", title: "마무리", short: "마무리" },
]

export interface TodoItem {
  text: string
  /** 새 탭으로 여는 링크 */
  link?: { label: string; href: string }
  /** 복사 버튼으로 줄 문장 */
  copy?: string
  /** 고른 코스의 첫 요청문을 복사 문장으로 */
  courseRequest?: boolean
}

export interface Capture {
  /** public/captures/first-step/ 아래 파일 이름 */
  file: string
  /** 무슨 화면이 들어갈지 */
  desc: string
  /** 실제 그림과 강조(주황 점선). 환경구축 연수의 안내 그림과 같은 형식 — 그림은 public/vibecoding/guides/ */
  guide?: StepGuide
}

export interface StepContent {
  title: string
  lead: string[]
  todo?: TodoItem[]
  capture?: Capture
  /** "안 돼요"를 누르면 펼쳐지는 자주 막히는 곳 */
  help?: string[]
}

export interface Step extends StepContent {
  id: string
  part: PartId
  /** 화면에 보이는 단계 번호(예: "1-4"). 설명·코스·시작·마무리 쪽은 없음 */
  no?: string
  /** 목차·지도에 쓰는 짧은 이름 */
  short: string
  /** 화면 종류. 기본은 따라 하기 단계 */
  kind?: "step" | "intro" | "course" | "finish"
  /** 체크 문구(기본 "했어요") */
  doneLabel?: string
  /** 고른 코스에 따라 바뀌는 내용 */
  byCourse?: Partial<Record<Course, Partial<StepContent>>>
}

export const CORE_MESSAGE =
  "AI는 한 번 쓰고 버리는 도구가 아니라, 나의 수업과 업무 안에서 계속 자라는 내 것이 될 수 있다. 오늘은 그 첫걸음이다."
export const CORE_SUB = "채팅은 한 번 쓰고 끝, 폴더는 내 수업과 함께 자라는 자료"

export const PRO_NOTICE =
  "Claude Pro 이상의 유료 계정이 있어야 이 연수를 따라 할 수 있습니다. 무료 계정으로는 클로드 코드를 사용할 수 없습니다."

/** 누리집에 이미 등록된 사례 자료 2~3개. 앱 번호(id)를 넣으면 실제 자료 카드로 바뀐다. 비어 있으면 '준비 중' */
export const SHOWCASE: { id?: string }[] = [{}, {}, {}]

export interface CourseInfo {
  id: Course
  tag: string
  title: string
  desc: string
  shows: string[]
  /** 완성 화면 예시 그림(public/captures/first-step/). 없으면 자리 표시 */
  image: string
  /** 채팅창에 넣을 첫 요청문 */
  firstRequest: string
  /** 아직 준비가 안 된 것(예: 지도서 파일) */
  /** 실제로 만든 완성 앱(public/examples/first-step/) */
  demo: string
  pending?: string
}

export const COURSES: CourseInfo[] = [
  {
    id: "A",
    tag: "A · 수업용 게임",
    title: "편의점 진열 게임",
    desc: "물건을 끌어 음료·과자·생활용품 칸에 넣으면 칭찬이 떠요.",
    shows: ["끌어 놓기", "바로 칭찬"],
    image: "course-a.jpg",
    demo: "/examples/first-step/a/index.html",
    firstRequest:
      "특수학급 학생들이 쓸 편의점 진열 게임을 만들고 싶어. 화면 아래에 음료·과자·생활용품 물건 그림이 있고, 학생이 물건을 끌어 알맞은 칸에 넣으면 칭찬이 떠. 첨부한 그림처럼 큼직하게 만들고 싶어. 만들기 전에 나에게 필요한 것을 하나씩 물어봐 줘.",
  },
  {
    id: "B",
    tag: "B · 업무용 기록 앱",
    title: "원터치 관찰 기록",
    desc: "학생 이름과 행동 버튼을 누르면 시간과 함께 저장되고, 하루 끝에 엑셀 파일로 받아요.",
    shows: ["이 기기에 저장", "파일 내려받기"],
    image: "course-b.jpg",
    demo: "/examples/first-step/b/index.html",
    firstRequest:
      "수업 중에 학생 행동을 빠르게 기록하는 앱을 만들고 싶어. 학생 이름과 행동 버튼을 누르면 시간과 함께 저장되고, 하루가 끝나면 엑셀 파일로 내려받을 수 있으면 좋겠어. 기록은 이 기기 안에만 저장해 줘. 첨부한 그림을 참고하고, 만들기 전에 나에게 필요한 것을 하나씩 물어봐 줘.",
  },
  {
    id: "C",
    tag: "C · 인터랙티브 슬라이드",
    title: "과학 지도서 한 차시를 슬라이드로",
    desc: "교사용 지도서 한 차시를 올려 학생용 인터랙티브 슬라이드로 바꿔요.",
    shows: ["실제 수업 자료 바꾸기"],
    image: "course-c.jpg",
    demo: "/examples/first-step/c/index.html",
    firstRequest:
      "첨부한 과학 교사용 지도서 한 차시로 학생용 인터랙티브 슬라이드를 만들고 싶어. 학생이 눌러 보며 따라올 수 있게 한 장에 하나씩 보여 주면 좋겠어. 만들기 전에 나에게 필요한 것을 하나씩 물어봐 줘.",
    pending: "지도서 파일 준비 중",
  },
]

/** 2-2 그림 예시 — 같은 앱(코스 A 편의점 진열 놀이)을 세 가지 방식으로. 그림은 public/captures/first-step/ */
export const IMAGE_EXAMPLES: { file: string; title: string; desc: string }[] = [
  { file: "example-sketch.jpg", title: "손그림 사진", desc: "종이에 쓱 그린 화면을 폰으로 찍었어요" },
  { file: "course-a.jpg", title: "비슷한 화면 캡처", desc: "비슷한 앱이나 웹사이트 화면을 캡처했어요" },
  { file: "example-wireframe.jpg", title: "뼈대 그림", desc: "네모 칸으로 버튼·글자 자리만 잡았어요" },
]

/** 코스 C 지도서 내려받기 자리. file 을 채우면(public/materials/) 버튼이 열린다 */
export const GUIDEBOOK: { file?: string; label: string } = { label: "과학 지도서 한 차시 내려받기" }

/** 클로드 앱 왼쪽 위의 Code 탭(</> 모양) */
const CODE_TAB: StepGuide = {
  src: "guides/claude-code-tab.png",
  alt: "Claude 앱의 왼쪽 위. </> 모양 버튼이 Code 탭이에요.",
  width: 305,
  height: 283,
  highlight: { x: 256, y: 17, w: 34, h: 32 },
  label: "Code 탭",
  markScale: 0.55,
}

export const STEPS: Step[] = [
  {
    id: "intro",
    part: "start",
    kind: "intro",
    short: "이 연수가 전하고 싶은 것",
    title: "오늘은 그 첫걸음이에요",
    lead: [CORE_SUB],
    doneLabel: "읽었어요",
  },

  // 1부 준비물
  {
    id: "1-1",
    part: "p1",
    no: "1-1",
    short: "유료 계정 확인",
    title: "유료 계정(Pro 이상)인지 확인해요",
    lead: ["claude.ai에 로그인해 지금 쓰는 요금제를 확인해요. 어디를 누르는지는 캡처 그림에서 보여 드려요."],
    todo: [
      { text: "claude.ai를 열고 로그인해요", link: { label: "claude.ai 열기", href: "https://claude.ai" } },
      { text: "요금제가 Pro 이상인지 확인해요" },
    ],
    capture: { file: "step-1-1-plan.png", desc: "계정 요금제 확인 화면" },
    help: ["요금제가 무료(Free)로 보이면 Pro 이상으로 올려야 이 연수를 따라 할 수 있어요.", "계정이 여러 개라면 결제한 계정으로 로그인했는지 확인해요."],
  },
  {
    id: "1-2",
    part: "p1",
    no: "1-2",
    short: "클로드 앱 받기",
    title: "클로드 데스크톱 앱을 받아요",
    lead: ["윈도우용 설치 파일을 내려받아요."],
    todo: [{ text: "다운로드 쪽에서 Windows용을 눌러요", link: { label: "다운로드 쪽 열기", href: "https://claude.ai/download" } }],
    capture: {
      file: "step-1-2-download.png",
      desc: "다운로드 페이지",
      guide: {
        src: "guides/claude-download-windows.png",
        alt: "Claude 다운로드 페이지. 가운데 Windows용 다운로드 버튼을 누르면 돼요.",
        width: 1000,
        height: 560,
        highlight: { x: 308, y: 404, w: 225, h: 40 },
        label: "이것 누르기",
      },
    },
    help: ["다운로드가 막히면 인터넷 창 위나 아래의 막힘 표시에서 [유지]나 [허용]을 눌러요.", "학교 PC에서 내려받기가 막히면 정보 담당 선생님께 부탁해요."],
  },
  {
    id: "1-3",
    part: "p1",
    no: "1-3",
    short: "설치하고 로그인",
    title: "설치하고 로그인해요",
    lead: ["받은 파일을 열어 설치한 뒤, 같은 계정으로 로그인해요."],
    todo: [{ text: "받은 설치 파일을 열어요" }, { text: "로그인하고 첫 화면이 뜨는지 확인해요" }],
    capture: { file: "step-1-3-home.png", desc: "데스크톱 앱 첫 화면" },
    help: ["설치 파일을 눌러도 반응이 없으면 다운로드 폴더에서 파일을 두 번 눌러요.", "로그인 창이 인터넷 창으로 열리면 거기서 로그인한 뒤 클로드 앱으로 돌아와요.", "학교 PC에서 설치가 막히면 정보 담당 선생님께 설치 권한을 부탁해요."],
  },
  {
    id: "1-4",
    part: "p1",
    no: "1-4",
    short: "Git 설치",
    title: "Git을 설치해요",
    lead: ["Git은 클로드가 내 폴더의 바뀐 내용을 기억하게 해 주는 프로그램이에요. 설치할 때 바꿀 것은 없어요."],
    todo: [
      { text: "Git 다운로드 쪽을 열어요", link: { label: "Git 다운로드 열기", href: "https://git-scm.com/downloads/win" } },
      { text: "맨 위 Click here to download를 눌러요" },
      { text: "받은 파일을 열고 기본값 그대로 Next만 계속 누른 뒤 Install" },
    ],
    capture: {
      file: "step-1-4-git.png",
      desc: "Git 다운로드 페이지",
      guide: {
        src: "guides/git-windows-download.png",
        alt: "Git 다운로드 페이지. 맨 위 Click here to download 링크 하나만 누르면 돼요.",
        width: 980,
        height: 560,
        highlight: { x: 299, y: 238, w: 169, h: 16 },
        label: "이것만 누르기",
        dim: { x: 282, y: 292, w: 654, h: 268, text: "아래 링크들은 누르지 않아도 돼요" },
      },
    },
    help: ["설치 창이 안 뜨면 다운로드 폴더의 Git 설치 파일을 두 번 눌러요.", "\"이 앱이 PC를 변경하도록 허용할까요?\"가 뜨면 [예]를 눌러요."],
  },
  {
    id: "1-5",
    part: "p1",
    no: "1-5",
    short: "앱 껐다 켜기",
    title: "클로드 앱을 완전히 껐다가 다시 켜요",
    lead: ["다시 켜야 앱이 방금 설치한 Git을 알아채요. 창만 닫으면 꺼지지 않아요."],
    todo: [
      { text: "화면 아래 작업 표시줄 오른쪽에서 클로드 아이콘을 오른쪽 클릭해 종료해요" },
      { text: "클로드 앱을 다시 켜요" },
    ],
    capture: { file: "step-1-5-quit.png", desc: "작업 표시줄에서 종료하는 화면" },
    help: [
      "\"Git is required\" 오류가 뜨면 앱을 완전히 종료한 뒤 다시 켜요.",
      "그래도 같은 오류가 뜨면 1-4로 돌아가 Git을 다시 설치해요.",
    ],
  },
  {
    id: "1-6",
    part: "p1",
    no: "1-6",
    short: "준비 끝 확인",
    title: "Code 탭에서 폴더 고르기 화면이 뜨는지 봐요",
    lead: ["폴더 고르기 화면이 오류 없이 뜨면 준비가 끝났어요."],
    todo: [{ text: "클로드 앱 왼쪽 위 </> 모양 Code 탭을 눌러요" }, { text: "폴더 고르기 화면이 뜨는지 확인해요" }],
    capture: { file: "step-1-6-code-tab.png", desc: "Code 탭 폴더 선택 화면", guide: CODE_TAB },
    help: ["\"Git is required\" 오류가 뜨면 1-5처럼 앱을 완전히 껐다 켜요. 그래도 안 되면 Git을 다시 설치해요."],
    doneLabel: "오류 없이 떴어요",
  },

  // 2부 첫 결과물 만들기
  {
    id: "why-folder",
    part: "p2",
    short: "폴더 vs 채팅",
    title: "채팅이 아니라 폴더에서 만들어요",
    lead: [
      "채팅창은 칠판처럼 한 번 쓰고 끝나요. 대화가 길어지면 처음 내용을 놓치고, 결과물이 대화 안에만 있어요.",
      "폴더는 내 컴퓨터에 파일로 남는 내 작업실이에요. 다음에 다시 열어 이어서 고치고 키워 갈 수 있고, 나중에 링크로 학생에게 나눠 줄 수도 있어요.",
      "채팅은 한 번 쓰고 끝, 폴더는 계속 키워 가는 내 자료.",
    ],
    doneLabel: "읽었어요",
  },
  {
    id: "what-to-make",
    part: "p2",
    short: "무엇을 만들 수 있나",
    title: "무엇을 만들 수 있을까요",
    lead: [
      "서버 없이도 퀴즈, 게임, 시뮬레이션, 수업 도구, 인터랙티브 슬라이드처럼 눌러 보고 움직이는 자료는 거의 다 만들 수 있어요.",
      "학생 활동 기록도 그 기기 브라우저 안에 저장하고, 파일로 내려받을 수 있어요. 단, 기록은 그 기기에만 남고 브라우저 기록을 지우면 함께 사라져요.",
      "로그인이나 여러 사람의 기록을 한곳에 모으는 것은 오늘 만들 수 없어요.",
    ],
    doneLabel: "읽었어요",
  },
  {
    id: "course",
    part: "p2",
    kind: "course",
    short: "코스 고르기",
    title: "오늘 만들어 볼 것을 하나 골라요",
    lead: ["고른 코스에 맞춰 다음 단계의 예시 그림과 첫 요청문이 바뀌어요. 나중에 다른 코스로 바꿀 수 있어요."],
  },
  {
    id: "2-1",
    part: "p2",
    no: "2-1",
    short: "채팅창 열기",
    title: "클로드 앱에서 채팅창을 열어요",
    lead: ["먼저 채팅으로 무엇을 만들지 클로드와 함께 정해요."],
    capture: { file: "step-2-1-chat.png", desc: "채팅창 화면" },
    help: ["Code 탭이 아니라 채팅(대화) 쪽에서 새 대화를 열어요."],
  },
  {
    id: "2-2",
    part: "p2",
    no: "2-2",
    short: "글과 그림 함께 올리기",
    title: "만들고 싶은 것을 쓰고, 완성 화면 그림을 꼭 함께 올려요",
    lead: ["그림은 잘 그릴 필요가 없어요. 손그림 사진, 비슷한 화면 캡처, 네모 칸 뼈대 그림 중 아무거나 올리면 돼요."],
    todo: [{ text: "첫 요청문을 복사해 채팅창에 붙여 넣어요", courseRequest: true }, { text: "완성 화면 그림을 함께 올리고 보내요" }],
    capture: { file: "step-2-2-attach.png", desc: "이미지 첨부하는 화면" },
    help: ["그림 올리기 버튼을 못 찾겠으면 그림 파일을 입력창으로 끌어다 놓아요.", "손그림 사진을 PC로 옮기기 어렵다면 폰에서 나에게 보내기(카카오톡 등)로 옮겨요."],
  },
  {
    id: "2-3",
    part: "p2",
    no: "2-3",
    short: "질문에 답하기",
    title: "클로드의 질문에 답하며 아이디어를 구체화해요",
    lead: ["클로드가 묻는 것에 하나씩 답하면 만들 것이 또렷해져요."],
    capture: { file: "step-2-3-talk.png", desc: "대화 예시" },
    help: ["질문이 너무 많으면 \"중요한 것만 3개 물어봐 줘\"라고 말해요.", "답을 모르겠는 질문은 \"네가 알아서 정해 줘\"라고 해도 돼요."],
  },
  {
    id: "2-4",
    part: "p2",
    no: "2-4",
    short: "인계 문서 받기",
    title: "인계 문서와 첫 프롬프트를 받아요",
    lead: ["정리가 끝나면 클로드 코드에 넘길 문서를 만들어 달라고 해요."],
    todo: [
      { text: "아래 문장을 채팅창에 보내요", copy: "클로드 코드에 넘길 인계 문서와 첫 프롬프트를 만들어 줘" },
      { text: "인계 문서는 내려받고, 첫 프롬프트는 복사해 둬요" },
    ],
    capture: { file: "step-2-4-handoff.png", desc: "다운로드 버튼 화면" },
    help: ["내려받기 버튼이 안 보이면 \"인계 문서를 파일로 만들어 줘\"라고 한 번 더 말해요."],
  },
  {
    id: "2-5",
    part: "p2",
    no: "2-5",
    short: "Code 탭 들어가기",
    title: "Code 탭으로 들어가요",
    lead: ["이제부터는 채팅이 아니라 내 폴더에서 만들어요."],
    capture: { file: "step-2-5-code-tab.png", desc: "Code 탭 위치", guide: CODE_TAB },
    help: ["Code 탭이 안 보이면 클로드 앱을 최신으로 업데이트하고 다시 켜요.", "\"Git is required\" 오류가 뜨면 1-5로 돌아가 앱을 완전히 껐다 켜요."],
  },
  {
    id: "2-6",
    part: "p2",
    no: "2-6",
    short: "새 세션 만들기",
    title: "새 프로젝트·새 세션을 만들어요",
    lead: ["왼쪽 위 [새로 생성]을 눌러 시작해요."],
    capture: {
      file: "step-2-6-new-session.png",
      desc: "새 세션 버튼",
      guide: {
        src: "guides/claude-new-session.png",
        alt: "Claude 앱 왼쪽 위. 새로 생성 버튼을 누르면 새 세션이 열려요.",
        width: 307,
        height: 237,
        highlight: { x: 8, y: 95, w: 275, h: 27 },
        label: "새로 생성",
        markScale: 0.55,
      },
    },
    help: ["채팅 쪽이 아니라 Code 탭 안에서 [새로 생성]을 눌러야 해요."],
  },
  {
    id: "2-7",
    part: "p2",
    no: "2-7",
    short: "폴더 연결",
    title: "새 폴더를 만들어 프로젝트 폴더로 연결해요",
    lead: ["내 컴퓨터에 새 폴더를 하나 만들고, 입력창 위 [폴더 없음] → [폴더 열기…]로 그 폴더를 골라요."],
    capture: {
      file: "step-2-7-folder.png",
      desc: "폴더 선택 화면",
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
    },
    help: ["폴더 이름은 영어로 지어요(예: store-game). 한글 이름은 가끔 문제가 생겨요.", "폴더 열기 메뉴가 안 보이면 입력창 위 [폴더 없음]을 다시 눌러요."],
  },
  {
    id: "2-8",
    part: "p2",
    no: "2-8",
    short: "인계 문서 넣기",
    title: "그 폴더 안에 인계 문서를 넣어요",
    lead: ["2-4에서 내려받은 인계 문서를 방금 만든 폴더로 옮겨요."],
    capture: { file: "step-2-8-explorer.png", desc: "파일 탐색기 화면" },
    help: ["인계 문서가 어디 있는지 모르겠으면 다운로드 폴더를 먼저 봐요.", "파일 탐색기에서 인계 문서를 새 폴더로 끌어다 놓으면 돼요."],
    byCourse: {
      C: { lead: ["2-4에서 내려받은 인계 문서와 과학 지도서 파일을 방금 만든 폴더로 함께 옮겨요."] },
    },
  },
  {
    id: "2-9",
    part: "p2",
    no: "2-9",
    short: "첫 프롬프트 보내기",
    title: "복사해 둔 첫 프롬프트를 붙여 넣고 보내요",
    lead: ["2-4에서 복사해 둔 첫 프롬프트를 입력창에 붙여 넣어요."],
    capture: { file: "step-2-9-prompt.png", desc: "입력창 화면" },
    help: ["클로드가 \"이렇게 해도 될까요?\"라고 물으면 읽어 보고 허락해요. 무슨 뜻인지 모르겠으면 \"쉬운 말로 설명해 줘\"라고 해요.", "오래 걸려도 괜찮아요. 다 끝나면 클로드가 알려 줘요."],
  },
  {
    id: "2-10",
    part: "p2",
    no: "2-10",
    short: "미리보기로 열기",
    title: "결과 화면을 미리보기로 직접 열어 봐요",
    lead: ["직접 눌러 보며 잘 움직이는지 확인해요. 첫 성공이에요."],
    capture: { file: "step-2-10-preview.png", desc: "미리보기 화면" },
    help: ["미리보기가 안 열리면 \"미리보기로 열어 줘\"라고 말해요.", "화면이 하얗게 비어 있으면 \"화면이 하얗게 나와, 고쳐 줘\"라고 말해요."],
    doneLabel: "직접 열어 봤어요",
  },
  {
    id: "2-11",
    part: "p2",
    no: "2-11",
    short: "말로 고치기",
    title: "마음에 안 드는 곳 하나를 말로 고쳐 달라고 해요",
    lead: ["예를 들어 이렇게 말해요."],
    todo: [{ text: "고칠 곳을 하나만 골라 말해요", copy: "버튼을 더 크게 해 줘" }],
    capture: { file: "step-2-11-fix.png", desc: "수정 요청 화면" },
    help: ["한 번에 여러 곳을 고쳐 달라고 하면 엉뚱해지기 쉬워요. 하나만 말하고 확인한 뒤 다음을 말해요."],
  },

  // 3부 계속 키워 가기
  {
    id: "3-1",
    part: "p3",
    no: "3-1",
    short: "같은 폴더 다시 열기",
    title: "다음에 이어서 할 때는 같은 폴더를 다시 연결해요",
    lead: ["Code 탭에서 같은 폴더를 고르면 하던 곳부터 이어서 할 수 있어요."],
    doneLabel: "알겠어요",
  },
  {
    id: "3-2",
    part: "p3",
    no: "3-2",
    short: "한 번에 하나씩",
    title: "한 번에 하나씩만 요청해요",
    lead: ["\"소리 효과 넣어 줘\" → 확인 → 다음 요청. 여러 개를 한꺼번에 말하면 엉뚱해지기 쉬워요."],
    doneLabel: "알겠어요",
  },
  {
    id: "3-3",
    part: "p3",
    no: "3-3",
    short: "바꿀 때마다 눌러 보기",
    title: "바꿀 때마다 미리보기로 직접 눌러 봐요",
    lead: ["바꾼 곳이 잘 되는지 그때그때 확인하면 나중에 헤매지 않아요."],
    doneLabel: "알겠어요",
  },
  {
    id: "3-4",
    part: "p3",
    no: "3-4",
    short: "망가졌을 때",
    title: "망가지면 되돌려 달라고 해요",
    lead: ["당황하지 않아도 돼요. 이렇게 말하면 돼요."],
    todo: [{ text: "이 문장을 보내요", copy: "방금 바꾼 거 되돌려 줘" }],
    doneLabel: "알겠어요",
  },
  {
    id: "3-5",
    part: "p3",
    no: "3-5",
    short: "새 기능도 그림과 함께",
    title: "새 기능도 원하는 화면 그림을 함께 줘요",
    lead: ["처음처럼 그림을 함께 주면 훨씬 정확하게 만들어 줘요."],
    doneLabel: "알겠어요",
  },

  {
    id: "finish",
    part: "end",
    kind: "finish",
    short: "나의 다음 한 걸음",
    title: "나의 다음 한 걸음",
    lead: ["내 수업이나 업무에서 다음에 무엇을 만들어 볼까요?"],
    doneLabel: "적었어요",
  },
]

/** 코스에 맞춘 내용 */
export function contentFor(step: Step, course: Course | null): StepContent {
  const extra = course ? step.byCourse?.[course] : undefined
  return { ...step, ...extra }
}

/** 다음 연수 예고 */
export const NEXT_NOTICE = "다음 연수에서는 만든 자료를 링크로 학생에게 나눠 주는 방법(배포)을 함께 해요."
