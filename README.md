# MINI4WD Tournament Maker

미니카 경기장에서 3레인·5레인 대회를 운영하는 웹 앱이다. 운영자는 참가자를 등록하고 대진을 추첨해 결과를 입력한다. 관객은 휴대폰이나 TV로 현재 경기와 확정 결과를 확인할 수 있다.

[운영 앱 열기](https://geeks-46794.web.app/) · [경기장 LIVE 열기](https://geeks-46794.web.app/#view=live-lobby) · [경기 방식과 조 편성 규칙](docs/tournament-rules.md)

## 경기장에서 시작하기

1. 승인된 운영 계정으로 로그인해 경기장과 운영권 상태를 확인한다.
2. 참가자, 레인 수, 경기 방식을 선택한다. GGP 월간 시드는 첫 예선을 만들기 전에 참가 명단에 등록하고 최종 준결승 조와 레인을 지정한다.
3. 현재 조의 결과를 입력하고 다음 경기를 생성한다. **조 순서 변경**에서 미진행 조를 옮길 수 있다. 이미 입력한 결과를 정정할 때는 **한 단계 되돌리기**를 사용한다.
4. 관객에게 경기장 LIVE를 공유한다. [이전 주소](https://chaserqq.github.io/Tournament/)로 받은 관전 링크도 같은 경기로 연결된다. 이전 주소에 기기 저장본이 있는 운영자는 그 주소에서 경기를 이어갈 수 있다.

## 개발 환경과 검사

이 저장소는 브라우저가 HTML, JavaScript, CSS를 직접 읽는다. 개발 환경은 Node.js 24, npm, Java 21과 Chrome·Edge 또는 Playwright Chromium을 사용한다. Windows PowerShell에서는 저장소 루트에서 다음 명령을 실행한다.

```powershell
npm.cmd ci
npm.cmd run verify
npm.cmd run qa:result
```

Chrome·Edge가 기본 경로에 없으면 `MINI4WD_BROWSER_PATH`에 실행 파일 경로를 지정하거나 `npx.cmd playwright install chromium`으로 검사 브라우저를 설치한다. `qa:result`는 모의 데이터로 경기 결과와 관전 화면을 검사한다. 전체 릴리스 검사는 `npm.cmd run qa:release`이며 Firebase 인증·데이터베이스 에뮬레이터를 포함한다.

공개 파일을 로컬에서 확인하려면 아래 명령으로 정적 미리보기를 연다. 앱은 배포용 Firebase 연결 설정을 사용한다. 격리된 운영·복구 실습에는 `npm.cmd run qa:field`를 사용한다.

```powershell
node tools/build-hosting.cjs
npx.cmd firebase emulators:start --only hosting --project geeks-46794
```

## 문서 찾기

| 필요한 정보 | 문서 |
| --- | --- |
| 진행 순서, 진출·재참가, 레인 지정, LIVE 전적 | [현행 경기 규칙](docs/tournament-rules.md) |
| 코드 소유 범위, 저장·송출 구조 | [구현 개요](IMPLEMENTATION_REPORT.md) |
| 화면별 CSS와 모바일·TV 설계 | [UI 설계 기준](UI_REDESIGN_BRIEF.md) |
| 변경별 검사와 배포 | [저장소 작업 규칙](AGENTS.md) |
| 현재 상태, 복구 시 주의점, 승인된 대기 작업 | [인수인계](AGENT_MEMORY.md) · [작업 큐](TASK_QUEUE.md) |

`docs/*-v번호.md`는 당시 버전의 작업 기록이다. 두 공개 주소는 [공개 파일 목록](tools/build-hosting.cjs)으로 만든 산출물을 서비스한다.
