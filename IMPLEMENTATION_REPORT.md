# Implementation Overview

이 문서는 현재 구현의 구조와 주요 안전장치를 설명한다. 릴리스 버전은 [빌드 메타데이터](src/core/build.js)에서, 공개 파일과 커밋의 일치 여부는 `npm.cmd run qa:published`로 확인한다.

## Product shape

- 별도 서버 렌더링 없이 동작하는 정적 토너먼트 운영 앱이다.
- Firebase Authentication과 RTDB를 계정, 대회 상태, LIVE, 결과 기록에 사용한다.
- 운영자, 선수 DB, 관리자, 대시보드, LIVE 로비, 모바일 LIVE, TV LIVE, 출력 화면을 제공한다.
- [여섯 가지 경기 방식과 진출 규칙](docs/tournament-rules.md)을 운영 화면에서 선택한다.

## Source ownership

- src/core/race-rules.js는 명시적으로 전달받은 참가자·설정·레인 이력으로 조와 레인을 추첨하고 경기 순서를 계산한다. 같은 팀 인원별 추가 벌점을 추첨마다 한 번 계산해 배치 후보를 비교한다. 추첨 시도 횟수와 동점 비교 순서를 유지한다.
- src/core/local-recovery.js는 기기 백업, 되돌리기 저장, 복구 시 데이터 정규화를 담당한다. 서버 운영권과 복구 확인은 운영 흐름에서 검증한다.
- `src/core/live-metrics.js`는 경기 기록의 승패·상대 식별·레인 승률을 계산한다. 앱은 기록을 읽고 캐시한 뒤 공개 ID로 집계값을 송출한다.
- Firebase Hosting과 GitHub Pages는 `tools/build-hosting.cjs`가 만든 동일한 공개 파일 목록을 게시한다. 이전 주소에 기기 저장본이 있는 운영자는 해당 주소에서 경기를 마칠 수 있다.

- `src/app.js`에서 대회 상태, 경기 진행, Firebase 동기화와 화면 전환을 관리한다.
- `src/workspace.js`에서 로그인과 대회 준비, 운영 상단과 도구를 그린다. `src/operator-views.js`는 같은 경기 상태로 집중 모드와 대진 관리를 표시한다.
- `src/reports.js`에서 검색 조건과 집계 결과를 표시한다. 분류를 선택하면 보이는 통계만 바뀌고, 검색 중에는 입력 필드와 커서 위치가 유지된다.
- src/core/build.js: 릴리스와 공개 자산 버전의 기준
- `src/styles/`의 공통·화면별 CSS는 `tools/style-sources.cjs` 순서로 로드한다. 수정할 파일은 [UI 설계 기준](UI_REDESIGN_BRIEF.md#stylesheet-ownership)에서 확인한다.
- database.rules.json: RTDB 쓰기와 공개 읽기 규칙
- 브라우저 검사 서버와 브라우저 실행은 `tools/qa-browser.cjs`가 담당한다. 운영자 검사는 `tools/qa-operator-flow.cjs`에서 `tools/operator/`의 시나리오를 같은 세션으로 실행한다.

## Tournament safeguards

- 대회 시작부터 첫 저장까지 경기장, 대회 ID, registry generation과 lease fence를 확인한다. 운영권 확인 중 참가자나 설정이 바뀌면 시작을 취소한다. 서버가 발급한 fence와 저장 시각은 초안 변경 판정에서 제외하고 운영권 검증에서 별도로 확인한다.
- 진행 중 의미 있는 변경은 로컬 mutation 기록을 남겨 새로고침 후 안전하게 재생하거나 충돌로 종료한다.
- 종료, 자동 종료, 복구, 되돌리기와 snapshot은 같은 대회 인스턴스인지 다시 확인한다.
- 그룹과 포인트 단계는 모든 활성 조의 결과가 완결되어야 다음 단계로 진행한다.
- 동점 컷은 수렴하는 순위 결정 단계로 이어지고 no-finalist 결과도 정상 처리한다.

## Operation and LIVE safeguards

- 인증된 운영자의 쓰기 권한은 Firebase 서버 lease 하나가 결정한다.
- 레거시 로컬 operationLock은 서버 lease 소유자를 차단하지 않는다.
- LIVE 공개 상태는 명시적 허용 목록으로 만들며 비공개 참가자 정보와 전체 state를 내보내지 않는다.
- private state, public LIVE, active registry는 동일 generation과 fence를 기준으로 수렴한다.
- 모바일과 TV viewer는 읽기 전용이며 오래된 쓰기로 현재 라운드나 결승이 되돌아가지 않도록 한다.

## Interface structure

- 운영 화면은 현재 조나 결승을 먼저 표시한다. 대기·완료 조의 레인과 전적은 조를 펼칠 때 생성하고 결과 정정 중인 조는 화면 갱신 후에도 열린 상태를 유지한다. 재추첨과 초기화는 기타의 대진 관리에서 실행한다.
- 설정과 기타는 정적 보조 영역이며 중복 현재 경기·큐·LIVE 상태 패널을 만들지 않는다.
- 운영 화면은 가용 폭과 높이에 맞춰 조·목록·현황을 재배치하고 도크는 동일한 네 열을 유지한다. 화면을 회전할 때 대회 상태와 폼을 다시 만들지 않는다.
- 선수 DB와 관리자는 데스크톱과 모바일에서 같은 데이터를 한 번만 렌더링한다.
- 세부 규칙은 UI_REDESIGN_BRIEF.md에 둔다.

## Release and verification

변경별 검사와 상용 배포 절차는 [저장소 작업 규칙](AGENTS.md#검증-기준)을 따른다. 정적 검사는 HTML에 연결된 스크립트·스타일 순서와 공개 자산을 확인한다. 경기 진행과 화면 표시는 브라우저에서, 권한과 연결 복구는 로컬 Firebase 에뮬레이터에서 확인한다.
