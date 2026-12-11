# Agent Memory

이 문서는 압축된 프로젝트 인수인계 정보다. 작업 규칙은 AGENTS.md를 따르고, 변동 가능한 사실은 현재 Git, 빌드 메타데이터, Firebase Hosting과 GitHub Pages에서 재확인한다.

## Project identity

- Verified 2026-08-26 KST: workspace는 C:\Users\rlaal\Desktop\mtm이다.
- 저장소는 ChaserQQ/Tournament이며 기본 배포 브랜치는 main이다.
- 상용 공개 주소는 https://geeks-46794.web.app/ 이다. 이전 https://chaserqq.github.io/Tournament/ 링크의 관전 경로를 유지한다.
- 정적 프론트엔드와 Firebase RTDB로 구성되며 주 런타임은 src/app.js이다.

## Standing user instructions

- 사용자에게는 한국어로 설명한다.
- 사용자가 수정, 작업, 적용, 구현을 요청하기 전에는 코드를 바꾸지 않는다.
- 승인된 공개 앱 수정은 AGENTS.md의 검증·배포 절차를 따른다.
- Firebase 규칙과 운영 데이터 쓰기는 별도 요청이 있을 때만 수행하며 활성 대회를 보호한다.
- 다른 작업의 리팩터링은 실제 diff와 현재 main의 호환성을 확인한 뒤 통합한다.
- 관련 없는 변경과 추적되지 않은 사용자 파일을 보존한다.
- 중단된 데일리 체크는 명시적으로 재개하라는 요청 전까지 유지한다.
- 모바일 컨트롤을 접근성을 이유로 일괄 확대하지 않는다. 입력 필드는 44px, 간격이 확보된 이동·라운드·도크 버튼은 40px을 기본으로 삼아 조작성과 정보 밀도를 함께 유지한다.

## Current verified state

- 소스 릴리스는 v307 LIGHTER STARTUP다. 자산별 버전은 [빌드 메타데이터](src/core/build.js), 실제 공개 상태는 `npm.cmd run qa:published`로 확인한다.
- v307에서 `qa:release`가 통과했다. 규칙 계약 22건, 오프라인 결승 복구, 대진 5건, 관리자·운영자 각 3개 화면 크기, 공개 화면 49건을 확인했다. 기존 CSS와의 계산 스타일 비교 72건에서 차이가 없었다.
- 대회의 RTDB 쓰기 프로토콜은 279다. 현재 운영 중인 대회와 lease 상태는 장애 진단 시 해당 경기장의 현재 값으로 확인한다.
- 현장 리허설은 사용자 확인으로 완료했다. 자동화가 확인하는 범위는 [검증 기준](AGENTS.md#검증-기준)에 정리했다.
- 검사 출력과 첨부 파일은 AGENTS.md의 보존 범위를 따른다.

## Validation checklist

변경 범위별 명령과 릴리스 판정은 [AGENTS.md 검증 기준](AGENTS.md#검증-기준)에서 관리한다. 표시를 유지하는 스타일 정리의 비교 방법은 [UI 설계 문서](UI_REDESIGN_BRIEF.md#verification)를 참조한다.

## Firebase and data safety

- 일상 QA는 Firebase stub과 emulator를 사용한다.
- 실제 장애 진단에 필요한 읽기 전용 점검은 최소 경로만 조회하고 결과를 요약·비식별화한다.
- 라이브 쓰기 전에는 활성 pointer, pending claim, 유효 lease를 확인하고 대상 노드를 백업한다.
- 삭제와 복구는 정확한 대회 ID, 경기장 ID, generation, fence를 기준으로 한다.
- 비밀값, 토큰, 인증 코드, 원시 내보내기, 개인 계정 정보를 메모와 보고서에 남기지 않는다.
- 공개 LIVE payload는 허용 목록 DTO이며 전체 비공개 state를 포함할 수 없다.

## Recent durable changes

- XLS·XLSX를 읽거나 쓸 때만 엑셀 라이브러리를 가져온다. CSV·TSV 입력과 엑셀 도구 연결 실패 시의 CSV 저장은 브라우저에서 처리한다. 화면 모드는 화면 전환과 미디어 조건 변경에 맞춰 갱신하고, 표의 모바일 레이블은 행을 만들 때 지정한다.
- 진행 중 대회의 화면 갱신과 기기 백업은 마지막 경기 변경 시각을 보존한다. 오프라인 입력 재생은 저장 시각과 운영권 식별자를 모두 확인한다.
- LIVE 상대 전적과 레인 승률 계산은 `src/core/live-metrics.js`에 있다. 앱은 기록 조회·캐시·공개 DTO·화면을 담당한다. 공개 ID가 없는 기존 전적은 같은 이름의 상대가 현재 조와 기록 양쪽에서 각각 한 명인 경우에 연결한다.
- 브라우저 검사는 `tools/qa-browser.cjs`에서 앱의 공개 파일만 제공한다. 운영자 검사 진입점은 `tools/qa-operator-flow.cjs`, 종료·복구·전적 관련 시나리오는 `tools/operator/`에 있다. 전체 검사에서는 개별 실행용 필터를 무시한다.
- 두 정적 호스트는 같은 매니페스트로 만든 파일을 게시한다. 이전 주소에 기기 저장본이 있으면 운영을 계속할 수 있고, 관전 링크는 공유된 fragment를 보존해 상용 주소로 이동한다.
- 대진·레인 추첨은 `src/core/race-rules.js`, 기기 백업과 복구 정규화는 `src/core/local-recovery.js`가 담당한다. Firebase가 생략한 빈 배열과 빈 결과를 복원할 때 더 오래된 라운드나 결승을 덧씌우지 않는다.
- 조 편성 및 수동 이동, GGP 시드·진출과 TV 송출은 [현행 경기 규칙](docs/tournament-rules.md)에서 함께 관리한다. 예전 결과에 남은 진출 버튼 선택 순서는 호환 데이터다.
- 화면별 CSS 소유 범위와 모바일 조작 기준은 [UI 설계 기준](UI_REDESIGN_BRIEF.md)에 있다. 운영 화면과 모바일 LIVE는 동일한 조 완료 판정을 사용한다. 공개 상태 갱신 시 관객이 펼친 조와 기록을 유지한다.

## Known traps

- saveLiveState의 로컬 저장은 debounce된다. UI 변경 직후 localStorage를 바로 비교하지 말고 해당 상태가 실제 저장될 때까지 기다려 검증한다.

- GGP의 코스아웃은 해당 경기에서 미선택 후 결과 확정으로 처리한다. 참가자 조정의 영구 제외 기능으로 처리하면 다음 라운드 재참가까지 막힌다. 월간 시드 선수도 전체 참가 명단에 넣고 별도 시드 조·레인을 지정해야 한다. 같은 선수의 복수 시드는 sourcePlayerId만 같고 출전권 ID는 달라야 한다. 확정 라운드 수정은 되돌리기를 사용하며 라운드를 미리 일괄 편성하면 상위 3명 제외가 깨진다.

- 커밋 SHA, Pages 실행, 공개 자산, Firebase 활성 상태는 변동 정보다. 문서 값보다 현재 상태를 우선한다.
- src/app.js의 높은 버전 접미 함수도 활성 호환 코드일 수 있으므로 이름만 보고 제거하지 않는다.
- 모바일 운영 도크는 전체 스타일 목록의 마지막에 적용되는 `src/styles/operator-mobile.css`에서 수정한다.
- 모바일 버튼을 모두 같은 높이로 확대하면 입력·보조 이동·핵심 실행의 위계가 사라지고 헤더와 도크가 과도하게 커진다. 입력 44px과 조밀한 버튼 40px 계약을 실제 320px·390px 행 수와 함께 검사한다.
- LIVE 로비의 20슬롯 계약과 렌더링된 전체 카드 수는 같지 않다. 승인 경기장 카드는 전체 카드, 빈 슬롯은 접힌 data-v283-empty-slot 목록으로 검사한다.
- 인증 운영자의 권한은 서버 lease 하나다. 레거시 operationLock을 다시 쓰기 차단 조건으로 사용하면 안 된다.
- Firebase Realtime Database의 `.info` 의사 경로는 일반 `get()` REST 조회가 아니라 `on("value")` 또는 compat `once("value")` 리스너로 읽는다. QA stub도 `.info/serverTimeOffset`의 `get()`을 성공시키면 안 된다.
- Firebase transaction updater는 서버에 기존 값이 있어도 최초 로컬 호출에서 `null`을 받을 수 있다. 정확한 서버 예약을 이미 확인한 2단계 CAS는 그 예약을 최초 후보로 사용하고 `applyLocally: false`로 authoritative 값에서 다시 토큰·fence를 검사해야 하며, provisional `null`에서 바로 `undefined`를 반환하면 예약만 남고 확정이 중단된다.
- 서버에서 값을 먼저 읽은 guarded transaction은 lease뿐 아니라 active pointer 정리와 tournament fence 교체에서도 그 값을 provisional `null`의 최초 후보로 사용하고 `applyLocally: false`로 실행해야 한다. 실제 서버 값이 바뀌면 Firebase의 authoritative rerun에서 정확한 identity 비교가 다시 실패해야 한다.
- 모바일 Chrome/PWA 재진입은 navigation type이 항상 `reload`가 아니다. 같은 계정의 이전 lease를 자동 복구할 때는 정확한 session presence가 offline, 없음 또는 25초 이상 stale인지 확인하고, 최근 online 세션은 중복 탭 보호를 위해 자동으로 빼앗지 않는다.
- 로그인한 승인 운영자에게 Firebase가 준비되지 않은 상태를 로컬 성공으로 간주하면 lease와 active registry 없이 로컬 running 상태가 생긴다. 인증 운영자의 claim, ownership verify, active claim은 연결 부재 시 fail-closed여야 한다.
- 운영권 예약 이후 fence 또는 finalize 단계가 실패하면 자신의 정확한 pending token을 즉시 CAS 정리해야 하며 TTL 만료만 기다리면 재시도가 계속 막힐 수 있다.
- 로컬에 남은 running 상태의 tournament ID를 수동 운영권 claim의 exact identity로 바로 넘기면 서버에 활성 대회가 없는 경우 fence 검증이 실패한다. 먼저 서버 active pointer를 확인하고, 없으면 로컬 진행 상태를 스냅샷한 뒤 초안으로 전환해 빈 venue lease를 요청한다.
- 운영권 판정과 LIVE 쓰기는 정확한 venue, tournament, generation, fence와 sequence를 함께 확인해야 한다.
- 수동 조 수는 첫 생성 단계 제약이며 단계 이름이 예선인지로 판단하면 안 된다.
- no-finalist는 유효한 결과이므로 최소 한 명의 진출자를 전역 조건으로 강제하면 안 된다.
- 새로고침 복구는 안정화된 참가자 텍스트와 순서를 유지해야 한다.
- 지연된 LIVE 쓰기는 최신 진행 상태를 되돌릴 수 없으며 viewer route는 운영자 상태를 게시할 수 없다.
- 같은 경기장의 승인 운영자 신뢰 범위는 RTDB만으로 완전히 좁히기 어렵다. 서버 측 writer 또는 신뢰 가능한 content hash가 후속 보강 대상이다.
- 레거시 승인 경기장 프로필은 명시적 venueId를 유지해야 한다.
- Pages 배포는 [워크플로](.github/workflows/pages.yml)의 실행 커밋과 공개 파일을 함께 확인한다. 명령이 성공해도 CDN에 이전 파일이 보일 수 있다.

## Next cleanup targets

- terminal 결과 게시를 서버 측 writer 또는 신뢰 가능한 content hash로 강화한다.
- 새로 발견되는 레거시 승인 프로필의 venueId를 지속 검증한다.
- 남은 모든 쓰기 경로의 정확한 lease fence 검증과 route/auth listener 정리를 이어간다.
- src/app.js는 책임 경계가 안정된 영역부터 단계적으로 분리하며 광범위 재작성은 피한다.
- inline onclick과 onchange를 중앙 이벤트 바인딩으로 점진적으로 교체한다.
