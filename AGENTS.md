# AGENTS.md - 포토위젯 링크박스 작업 규칙

목표, 기술, 구현 범위, 구현 순서는 PLAN.md에 있다. 이 파일은 작업 규칙만 다룬다.

## 진행
1. 작업 단위(M0, M1, ...)를 한 번에 하나만 한다. 끝나면 멈추고 사용자에게 알린다.
2. 단위가 끝나면 `npm run verify`를 실제로 실행하고 출력을 줄이지 말고 그대로 보여준다. 통과했을 때만 `git commit` 한다.
3. 링크 파싱, 중복 판별, 저장소는 테스트를 먼저 쓰고, 실패하는 출력을 먼저 보여준 다음 구현한다.
4. 막히거나 테스트가 실패하면 숨기지 말고 에러 원문과 원인 추측을 먼저 말한다. 같은 방법을 세 번 넘게 반복하지 않는다.
5. PLAN.md에 없는 기능, 허용 목록에 없는 라이브러리는 추가하기 전에 사용자에게 먼저 묻는다.

## 화면과 문구
6. 쓰는 사람은 개발자가 아닌 일반 사용자다. 화면 글은 쉬운 한국어로 쓰고 JSON, 파싱, IndexedDB, 키 같은 개발 용어를 화면에 쓰지 않는다.
7. 모바일(폭 390px) 우선. 누르는 요소는 높이 44px 이상. 비어 있을 때, 불러오는 중, 오류 상태를 모두 화면으로 만든다.

## 금지
8. `.env`, 키 파일, 사용자의 브라우저 쿠키는 열지 않는다.
9. 포토위젯 비공개 API는 쓰지 않는다. 공개된 정보만 쓴다. 링크의 `type`, `contentId`는 중복 판별 키로만 쓰고 의미를 해석하지 않는다.
10. 친구 실명, 실제 카톡 내용은 코드, 테스트, 샘플에 넣지 않는다. 가짜 이름만 쓴다(하늘, 보리, 도토리).
11. verify가 통과한 커밋 직후에만 origin main으로 git push 한다. force push, 저장소 생성, 배포 설정 변경은 하지 않는다. npm run dev는 계속 실행하지 않는다.

## 설치 허용 목록 (이 밖의 패키지는 먼저 묻는다)
react, react-dom, react-router, @vitejs/plugin-react, @types/react, @types/react-dom, tailwindcss, @tailwindcss/vite, idb, vite-plugin-pwa, fake-indexeddb, jsdom, @testing-library/react, @testing-library/user-event, @testing-library/jest-dom, eslint, typescript-eslint, eslint-plugin-react-hooks
- 사용자 허락(M1 시작 때): vite-plugin-pwa가 필요로 하는 workbox-build, workbox-window는 M4에서 같이 설치해도 된다. 자동으로 같이 깔린 @testing-library/dom도 허락한다.
- 이미 설치됨: vite, typescript, vitest. 버전이 서로 맞지 않으면 임의로 버전을 낮추거나 패키지를 바꾸지 말고 에러를 보여준 뒤 묻는다.
