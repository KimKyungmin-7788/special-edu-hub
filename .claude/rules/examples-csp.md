---
paths:
  - "public/examples/**"
---

# 누리집에 올리는 예시 앱

- public/examples 아래 앱은 스크립트를 같은 폴더 app.js로 분리하고 index.html에는 `<script src="app.js"></script>`만 둔다. (vercel.json 보안 설정(CSP) `script-src 'self'`이 HTML 안 스크립트를 막음 — 2026-12-17 '10 만들기' 앱이 배포 주소에서 안 움직임. 12-14 메모에 적어 두고도 되풀이)
- 올린 뒤 배포 주소에서 직접 눌러 보고 콘솔에 CSP 오류가 없는지 확인한다. 교사가 자기 컴퓨터에서 file://로 여는 앱은 CSP가 없어 그대로 둬도 된다.
