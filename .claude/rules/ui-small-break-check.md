---
paths:
  - "src/**"
---

# 화면 수정 뒤 자잘한 깨짐 점검

화면(컴포넌트·문구·배치)을 고친 뒤 커밋하기 전에 아래를 한다. (2026-11-22 첫 화면 배너 쪽수 "1 / 5"가 세 줄로 쪼개진 채 배포되어 있었음)

1. 고친 페이지를 개발 서버 미리보기에서 **휴대폰(375px)·넓은 화면(1440px)** 두 크기로 연다. 확인이 끝나면 화면 크기 설정을 원래대로 돌려놓는다.
2. 두 크기 모두에서 아래 점검 스크립트를 `javascript_tool`로 실행한다. 결과가 빈 목록이 아니면 고치고 다시 실행한다.
3. 쪽수·숫자·날짜·버튼 글자·꼬리표처럼 한 줄이어야 하는 짧은 글자에는 처음부터 `whitespace-nowrap`을 붙인다. 좁은 줄(flex) 안에 있으면 `shrink-0`도 같이 붙인다.
4. 보고할 때 "두 크기에서 줄바꿈 점검 통과"를 한 줄로 적는다.

```js
// 짧은 글자(12자 이하)인데 실제 글자 줄이 2줄 이상이거나, 글자가 칸 밖으로 넘친 요소를 찾는다
// (칸 높이가 아니라 글자 줄 수를 세므로, 여백 큰 버튼·고정 높이 칸은 잡지 않는다)
[...document.querySelectorAll("body *")].filter(e => {
  if (e.children.length || e.offsetParent === null) return false
  const t = e.textContent.trim(); if (!t) return false
  const r = document.createRange(); r.selectNodeContents(e)
  const lines = new Set([...r.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top))).size
  const cs = getComputedStyle(e)
  const overflow = e.scrollWidth > e.clientWidth + 1 && cs.overflow === "visible" && cs.display !== "inline"
  return (t.length <= 12 && lines > 1) || overflow
}).slice(0, 20).map(e => ({ text: e.textContent.trim().slice(0, 30), cls: String(e.className).slice(0, 60) }))
```

## 높이가 고정된 화면(연수 슬라이드 등)

넓은 화면(1440×900)에서 글이 칸 밖으로 잘리지 않는지도 본다. (2026-12-17 연수 9단계 프롬프트가 카드 아래로 잘린 채 배포됨 — 위 스크립트는 짧은 글자만 봐서 못 잡음)

```js
// 안 보이게 잘린 칸: 내용이 칸보다 크고 넘친 부분을 숨기는 요소
[...document.querySelectorAll("main *")].filter(e => {
  const cs = getComputedStyle(e)
  return e.offsetParent && (cs.overflowY === "hidden" || cs.overflow === "hidden") && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > 40
}).slice(0, 10).map(e => ({ cls: String(e.className).slice(0, 60), over: e.scrollHeight - e.clientHeight }))
```

걸린 항목이 일부러 두 줄로 둔 것(예: 휴대폰 카테고리 아이콘 아래 긴 교과명)이면 그대로 두고 보고에 "의도된 줄바꿈"으로 적는다.

## 인쇄·PDF 화면을 고칠 때

브라우저 머리글·바닥글을 켜고 내용이 긴 글로 PDF를 뽑아, 전체 쪽수와 마지막 쪽까지 본다. (2026-12-23 첫 쪽만 봐서 사이트 주소 바닥글과 마지막 빈 쪽을 놓침)

## 카드·격자 디자인을 바꿀 때

- 시안을 그리기 전에 실제 페이지(1440px)에서 지금 카드 크기와 첫 화면에 보이는 개수를 재서 시안 옆에 적는다. (대화창 시안은 680px라 실제 크기가 안 보임 — 2026-12-03 2열 카드가 배포 뒤 "너무 크고 답답하다")
- 화면을 고친 뒤 배포를 묻기 전에 1440px 실제 화면 캡처를 사용자에게 파일로 보여 준다. (말로만 설명했더니 배포 뒤 수정이 세 번 나옴. `npm run dev` 확인을 보완하는 것이지 대신하지 않는다) 확정한 시안이 있으면 캡처를 시안과 나란히 놓고 배치·크기·꼬리표를 하나씩 대조한다. (2026-11-23 이용 조건 표시가 시안과 다르게 배포됨)
- 그 캡처에서 꼬리표끼리 색·모양이 구분되는지, 원래 있던 꼬리표 하나가 시선을 독차지하지 않는지 본다. (2026-12-03 학교급·교과 같은 색, 교사 전용 검은 꼬리표)
