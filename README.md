# MINI4WD Tournament Maker

미니카 경기장에서 3레인·5레인 대회를 운영하는 웹 앱이다. 운영자는 참가자를 등록하고 대진을 추첨해 결과를 입력한다. 관객은 휴대폰이나 TV로 현재 경기와 확정 결과를 확인할 수 있다.

[운영 앱 열기](https://geeks-46794.web.app/) · [경기장 LIVE 열기](https://geeks-46794.web.app/#view=live-lobby) · [경기 방식과 조 편성 규칙](docs/tournament-rules.md)

## 경기장에서 시작하기

1. 승인된 운영 계정으로 로그인해 경기장과 운영권 상태를 확인한다.
2. 대회명을 입력하고 경기 방식과 레인 수를 정한다. **선수 선택**에서 출전 선수를 고르고 참가 명단에서 선수명이나 팀명으로 확인한다. GGP 월간 시드는 첫 예선을 만들기 전에 참가 명단에 등록하고 최종 준결승 조와 레인을 지정한다.
3. **대회 시작**을 누르고 **경기 진행**에서 현재 조의 결과를 입력한다. 잘못 입력했으면 **결과 정정**을 눌러 다시 선택한다. 여러 조를 확인하려면 **대진 관리**에서 조를 찾고, 미진행 조는 **순서 변경**으로 옮긴다. 레인을 크게 보며 입력하려면 **집중 모드**를 연다.
4. **기록**에서 기간과 경기장을 정하고 성적, 참가 내역, 레인별 승률을 확인한다. 출력과 로그아웃은 하단 도크가 있으면 **기타**에서, 그 외에는 화면 상단에서 찾을 수 있다.
5. 관객에게 경기장 LIVE를 공유한다. [이전 주소](https://chaserqq.github.io/Tournament/)로 받은 관전 링크도 같은 경기로 연결된다. 이전 주소에 기기 저장본이 있는 운영자는 그 주소에서 경기를 이어갈 수 있다.

## 개발 환경과 검사

이 저장소는 브라우저가 HTML, JavaScript, CSS를 직접 읽는다. 개발 환경은 Node.js 24, npm, Java 21과 Chrome·Edge 또는 Playwright Chromium을 사용한다. Windows PowerShell에서는 저장소 루트에서 다음 명령을 실행한다.

```powershell
npm.cmd ci
npm.cmd run verify
npm.cmd run qa:result
```

Chrome·Edge가 기본 경로에 없으면 `MINI4WD_BROWSER_PATH`에 실행 파일 경로를 지정하거나 `npx.cmd playwright install chromium`으로 검사 브라우저를 설치한다. `qa:result`는 모의 데이터로 경기 결과와 관전 화면을 검사한다. `npm.cmd run qa:responsive`로 같은 경기를 진행하면서 화면을 회전하고 창 크기를 바꿔 입력·정정·표시 상태를 검사한다. 전체 릴리스 검사는 `npm.cmd run qa:release`이며 Firebase 인증·데이터베이스 에뮬레이터를 포함한다.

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

두 공개 주소는 [공개 파일 목록](tools/build-hosting.cjs)으로 만든 산출물을 서비스한다.
