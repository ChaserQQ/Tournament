# Agent Memory

## Project identity

ChaserQQ/Tournament의 배포 브랜치는 `main`이다. [상용 앱](https://geeks-46794.web.app/)과 [이전 관전 주소](https://chaserqq.github.io/Tournament/)의 공유 링크를 함께 지원한다.

## Standing user instructions

한국어로 보고한다. 변경 권한, 첨부·보고서 보존과 중단된 데일리 체크는 [저장소 작업 규칙](AGENTS.md)을 따른다.

## Current verified state

현재 소스 버전과 자산 버전은 [빌드 메타데이터](src/core/build.js)에 있다. `git rev-parse HEAD origin/main`으로 커밋을, `npm.cmd run qa:published`로 두 호스트가 제공하는 파일을 확인한다. 현장 리허설은 사용자가 완료를 확인했다.

## Validation checklist

변경별 검사와 릴리스 절차는 [검증 기준](AGENTS.md#검증-기준), 화면 비교 방법은 [UI 검증 기준](UI_REDESIGN_BRIEF.md#verification)에 있다.

## Firebase and data safety

[운영 데이터 취급 기준](AGENTS.md#firebase와-민감정보)을 따른다. 인증·재접속 검증은 로컬 에뮬레이터에서 진행한다.

## Recent durable changes

기능별 현재 상태는 [경기 규칙](docs/tournament-rules.md), [구현 개요](IMPLEMENTATION_REPORT.md), [UI 설계 기준](UI_REDESIGN_BRIEF.md)에서 찾는다. 특정 변경의 경위는 `git log -p -- <파일>`로 조회한다.

## Known traps

- [운영 화면 전환](src/operator-views.js)은 경기 진행 화면을 일시적으로 숨긴다. 자동 검사에서는 보이는 화면을 지정한다. 접힌 조는 열 때 레인 버튼을 만들며 결과는 경기 상태에서 읽는다. 전환·검색·이전 단계 조회만으로 저장이나 송출을 실행하지 않는다.
- 운영 중 창 크기가 바뀌면 [작업 화면](src/workspace.js)의 `placeOperatorActions`에서 주 동작과 계정 메뉴 위치를 맞춘다. 전체 화면 재생성은 입력과 선택을 잃거나 저장·송출을 예약할 수 있다. 명단 검색은 표시만 바꾼다. 강제 조 편성 입력은 앱의 위임 이벤트에서 한 번 처리한다. 패널을 다시 그릴 때 개별 리스너를 추가하지 않는다.
- 명부에서 선택한 참가자와 이전 버전의 임시 명단은 준비 중인 초안에서만 적용한다. 진행 중 변경은 참가자 조정을 거친다.
- 소집은 운영 탭의 현재 단계·조·출전권별 표시다. 대회 상태나 공개 DTO에 합치지 않는다. 정비 대기는 출전권이 여러 개인 선수도 원래 선수 식별자로 비교한다. 저장 완료 표시는 현재 대회와 변경 시점이 일치하는 응답으로만 갱신한다.
- 운영 화면을 다시 그리거나 기기 백업을 쓸 때 마지막 경기 변경 시각을 유지한다. `saveLiveState`의 기기 저장은 지연되므로 복구 검사는 실제 저장이 끝날 때까지 기다린다.
- Firebase의 `.info/serverTimeOffset`은 리스너로 읽는다. 기존 서버 값을 읽은 직후에도 transaction의 첫 로컬 호출에는 `null`이 올 수 있다. 확인한 값으로 첫 후보를 만들고 `applyLocally: false`로 서버 재실행 시 대회·예약·fence를 다시 비교한다.
- 승인 운영자는 연결 부재 시 운영권을 얻을 수 없다. 예약 확정이 실패하면 자신이 만든 pending token만 조건부로 정리한다. 기기에만 진행 중 대회가 남았으면 서버 active pointer를 확인하고 스냅샷을 보존한 뒤 초안으로 전환한다.
- 모바일 재진입은 항상 브라우저 새로고침으로 분류되지는 않는다. 같은 계정의 기존 운영권을 복구할 때 해당 세션의 presence와 만료 시간을 확인한다. 레거시 승인 프로필의 명시적 venueId도 유지한다.
- RTDB는 빈 배열을 생략한다. 복구 후 참가자 순서와 빈 라운드를 보존하고, 지연된 저장이 최신 결승을 덮지 않는지 확인한다.
- LIVE 로비는 승인 경기장과 접힌 빈 슬롯을 합쳐 20개다. GGP 복수 시드의 선수 식별자는 같아도 출전권마다 ID가 달라야 한다.

## Next cleanup targets

서버 측 결과 게시 검증, 남은 쓰기 경로의 fence 검증과 route/auth 리스너 정리는 후속 후보다. 화면 작업 시 관련 인라인 이벤트와 소유 모듈을 함께 검토한다. 승인된 미완료 작업은 [작업 큐](TASK_QUEUE.md)에서 확인한다.
