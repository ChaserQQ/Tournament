// Shared presentation for event operations and public entry. The race engine owns writes.
function brandMark() {
  return `<svg class="race-mark" viewBox="0 0 89 28" fill="currentColor" role="img" aria-label="MTM">
    <path d="M0 27 7 1h8l2 11 8-11h9l-7 26h-8l3-12-8 10-2-10-4 12Z"/>
    <path d="M36 1h23l-2 7h-7l-5 19h-9l5-19h-7Z"/>
    <path d="M54 27 61 1h8l2 11 8-11h9l-7 26h-8l3-12-8 10-2-10-4 12Z"/>
  </svg>`;
}

function circuitArt() {
  const bends = Array.from({length: 6}, (_, i) => {
    const r = 44 + i * 23;
    return `<path d="M -100 ${185+r} H 390 a ${r} ${r} 0 0 0 0 -${2*r} H 292 a ${210-r} ${210-r} 0 1 1 0 -${2*(210-r)} H 940"/>`;
  });
  return `<svg class="circuit" viewBox="0 0 700 550" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <g transform="translate(32 198) rotate(-28 350 270)" fill="none" stroke="currentColor" stroke-width="4">
      ${bends.join("")}
      <path d="M -20 275 H 390 a90 90 0 0 0 0 -180" stroke="var(--signal)" stroke-width="11"/>
      <path d="M 430 -145 H 960" stroke="var(--signal)" stroke-width="11"/>
      <path d="M 218 229v115m15-100v115" stroke-width="15" stroke-dasharray="15 15"/>
    </g>
  </svg>`;
}

function draftStatus(count) {
  const missing = !state.tournament.name.trim() ? "대회명을 입력하세요" :
    !(state.tournament.venue || currentVenueName()).trim() ? "경기장을 입력하세요" : "";
  return missing || (!count ? "참가 선수를 선택하세요" : count === 1 && !isGgpMode() ?
    "참가 선수를 한 명 더 선택하세요" : "시작 전 명단과 규칙을 확인하세요");
}

function updateDraftStatus() {
  const message = app.querySelector("[data-draft-step]");
  if (message) message.textContent = draftStatus(Number(message.dataset.draftStep));
}

function renderUiPanelHeadV224(options = {}) {
  const kicker = options.kicker ? `<span class="ui-panel-kicker-v224">${escapeHtml(options.kicker)}</span>` : "";
  const title = options.title ? `<strong>${escapeHtml(options.title)}</strong>` : "";
  const meta = options.meta ? `<small>${escapeHtml(options.meta)}</small>` : "";
  const actions = Array.isArray(options.actions) && options.actions.length
    ? `<span class="ui-panel-actions-v224">${options.actions.join("")}</span>`
    : "";
  return `<div class="ui-panel-head-v224"><span>${kicker}${title}${meta}</span>${actions}</div>`;
}

function renderSetupHeading(title) {
  return `<h3 class="race-setup-heading">${escapeHtml(title)}</h3>`;
}

const raceIconPaths = {
  players: "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm4-3a3.5 3.5 0 0 1 0 6.8M18 14a5 5 0 0 1 4 5v2",
  history: "M4 20h16M5 16v-5m7 5V4m7 12V8",
  broadcast: "M3 5h18v13H3zM8 22h8m-4-4v4M10 9l4 2.5-4 2.5z",
  admin: "M12 3l8 3v6c0 5-5 8-8 9-3-1-8-4-8-9V6zM9 12l2 2 4-4",
  check: "m5 12 5 5L20 7",
  order: "M7 20V4l-4 4m4-4 4 4m6-4v16l4-4m-4 4-4-4",
  edit: "m4 15 11-11 5 5L9 20H4zM13 6l5 5",
  next: "m9 6 6 6-6 6"
};

function raceIcon(name) {
  return `<svg class="race-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${raceIconPaths[name]}"/></svg>`;
}

function renderSessionActions() {
  return `<button type="button" onclick="openPrintView()">출력</button><button type="button" onclick="logoutUser()">로그아웃</button>`;
}

// A resize moves the existing controls without redrawing form fields, persisting a draft or posting a live update.
function placeOperatorActions() {
  const bar = app.querySelector(".race-actions");
  if (!bar) return;
  const compact = mobileLayout.matches;
  bar.hidden = compact && bar.dataset.dockOnly === "true";
  bar.querySelector("[data-race-primary]").hidden = compact;
  const session = app.querySelector(".session-controls");
  const destination = app.querySelector(compact ? ".operator-tools-summary-v227" : ".race-session");
  if (session.parentElement !== destination) destination.append(session);
}

function renderRaceMasthead() {
  const role = isAdminUser() ? "관리자" : isVenueUser() ? "경기장" : "운영";
  const links = [
    ["선수", "openDbPage()", "players"], ["기록", "openDashboardPage()", "history"], ["라이브", "openLiveLobbyPage()", "broadcast"]
  ];
  if (isAdminUser()) links.push(["관리", "openAdminPage()", "admin"]);
  return `<header class="race-masthead">
    <div class="race-identity">
      ${brandMark()}
      <div class="race-event-line">
        <h1 data-tournament-field="name" data-empty="대회 준비">${escapeHtml(state.tournament.name || "대회 준비")}</h1>
        <div class="race-location"><span data-tournament-field="venue" data-empty="경기장 미입력">${escapeHtml(state.tournament.venue || currentVenueName() || "경기장 미입력")}</span> · <span data-tournament-field="raceClass">${escapeHtml(normalizeRaceClassName(state.tournament.raceClass || "오픈"))}</span> · ${escapeHtml(matchModeLabel())} ${state.settings.laneCount}레인</div>
      </div>
      <span class="race-state" data-running="${state.tournament.status === "running"}">${escapeHtml(statusLabel(state.tournament.status))}</span>
    </div>
    <div class="race-utilities">
      <nav class="race-routes" aria-label="다른 화면 이동">${links.map(([label, action, icon]) => `<button type="button" onclick="${action}"><span>${raceIcon(icon)}${label}</span></button>`).join("")}</nav>
      <div class="race-session">
        <button type="button" onclick="scrollOperatorSectionV147('operatorSetupAreaV214')">설정</button>
        <button type="button" onclick="scrollOperatorSectionV147('operatorOpsAreaV183')">기타</button>
        <span title="${escapeAttr(currentAuthUser?.email || role)}">${escapeHtml(role)}</span>
        <div class="session-controls">${renderSessionActions()}</div>
      </div>
    </div>
  </header>`;
}

// Ephemeral receipts only. A late response must never mark a newer heat as saved.
const raceSave = (() => {
  let current = "", marks = {};
  function key(snapshot) {
    const t = snapshot.tournament;
    return JSON.stringify([t.liveId, t.id, t.activeRegistryGeneration, liveWriteFenceV278(snapshot),
      liveWriteFenceSequenceV278(snapshot), t.localMutationReplayIdV278, snapshot.updatedAt]);
  }
  function read() {
    const id = key(state);
    if (current !== id) {
      current = id;
      marks = {};
    }
    return marks;
  }
  function contents() {
    const values = read();
    const labels = { local: "기기", backup: "백업", server: "서버", live: "LIVE" };
    const failed = Object.keys(labels).filter(k => values[k] === "실패");
    const hint = failed.some(k => k === "local" || k === "backup")
      ? "창을 닫지 말고 기기 여유 공간을 확인하세요."
      : "연결과 운영권을 확인하세요.";
    const parts = Object.entries(labels).map(([k,label]) =>
      `<span data-save="${k}" data-result="${values[k] || ""}">${label} ${values[k] || "대기"}</span>`);
    return `${parts.join("")}${failed.length ? `<div>${hint}<button type="button" data-app-action="retry-save">다시 저장</button></div>` : ""}`;
  }
  function render() {
    if (state.tournament.status !== "running") return "";
    return `<div class="save-receipts" role="status" aria-label="현재 경기 저장 상태" title="LIVE 완료는 공개 서버 반영 기준입니다.">${contents()}</div>`;
  }
  function update(snapshot, receipt) {
    if (state.tournament.status !== "running" || isPublicViewerRoute() || key(snapshot) !== key(state)) return;
    const values = read();
    Object.assign(values, receipt);
    const html = contents();
    for (const panel of app.querySelectorAll(".save-receipts")) {
      if (panel.innerHTML !== html) panel.innerHTML = html;
    }
  }
  return { render, update };
})();

function renderRaceStatus(round, participantCount) {
  const final = state.tournament.status === "running" && state.finalRace;
  const stage = final ? { ...final, groups: getFinalGroups(final) } : round?.stages?.at(-1);
  const progress = getOperatorStageProgressV225(stage, Boolean(final));
  const preparing = state.tournament.status === "draft";
  const stageName = final ? final.name || "최종 결승" : stage ? `${round.title} · ${stage.name}` : `${round?.title || "라운드"} 준비`;
  const status = stage ? `${progress.done}/${progress.total}조 입력` : "대진 생성 전";
  const onAir = stage && !final && state.broadcast.mode === "stage"
    && state.broadcast.roundIndex === activeRoundIndex && state.broadcast.stageIndex === round.stages.length - 1;
  const sameTeam = Number(stage?.meta?.sameTeam || 0);
  return `<section class="race-status" data-preparing="${preparing}" aria-label="운영 현황">
    <div class="race-status-line">
      <div><div class="race-stage-title"><h2 ${preparing ? `data-draft-step="${participantCount}"` : ""}>${escapeHtml(preparing ? draftStatus(participantCount) : stageName)}</h2>${onAir ? '<span class="race-on-air">TV 대상</span>' : ''}</div>
      <p>${preparing ? `${escapeHtml(matchModeLabel())} · ${state.settings.laneCount}레인 · 참가 ${participantCount}명` : `참가 ${participantCount}명 · 라운드 확정 ${roundCompleteCountV275()}/${state.qualifierRounds.length}${sameTeam > 0 ? ` · 같은 팀 ${sameTeam}조` : ""}`}</p></div>
      <div class="race-progress">${preparing ? `<button class="setup-jump" type="button" onclick="scrollOperatorSectionV147('operatorCurrentRoundV147')">참가 명단 ↓</button>` : `<strong>${escapeHtml(status)}</strong>`}${stage && progress.total ? `<progress aria-label="조 결과 입력" value="${progress.done}" max="${progress.total}"></progress>` : ""}</div>
    </div>
    ${renderOperatorControlConsoleV226(round, activeRoundIndex)}
    <div class="error operator-feedback-v228" id="error" role="alert"></div>
    ${raceSave.render()}
  </section>`;
}

function renderOperatorSetupPanelV224() {
  return `<section class="operator-page ui-panel-v211 ui-panel-v224 operator-side-panel-v227 operator-setup-panel-v227 operator-static-panel-v236" id="operatorSetupAreaV214">
    ${renderUiPanelHeadV224({ title: "경기 설정", kicker: "01" })}
    <div class="operator-page-body operator-page-body-v227">
      <section class="operator-form-panel-v227 operator-unified-section-v230 prep-card-v116">
        ${renderSetupHeading("기본 정보")}
        ${renderTournamentStatusPanel()}
        <div class="prep-form-v115">
          <div class="form-grid">
            <div><label for="tournament-name">대회명 <span class="prep-required-v115">필수</span></label><input id="tournament-name" class="mini-input" required placeholder="예: OPEN CLASS 1차전" value="${escapeHtml(state.tournament.name || "")}" oninput="setTournamentField('name', this.value)" /></div>
            <div><label for="tournament-venue">경기장 <span class="prep-required-v115">필수</span></label><input id="tournament-venue" class="mini-input" required placeholder="예: ATHENS" value="${escapeHtml(state.tournament.venue || currentVenueName() || "")}" ${isVenueUser() ? "disabled" : ""} oninput="setTournamentField('venue', this.value)" /></div>
          </div>
          <div><label for="tournament-class">클래스</label><select id="tournament-class" class="mini-input" value="${escapeHtml(state.tournament.raceClass || "오픈")}" onchange="setTournamentField('raceClass', this.value)">${CLASS_OPTIONS.map(item => `<option value="${item}" ${normalizeRaceClassName(state.tournament.raceClass) === item ? "selected" : ""}>${item}</option>`).join("")}</select></div>
        </div>
      </section>

      <section class="operator-mode-group-v227 operator-unified-section-v230">
        ${renderSetupHeading("경기 방식")}
        <div class="btnrow mode-row match-mode-grid-v140"><button class="${normalizeMatchMode(state.settings.matchMode) === 'basic' ? "active" : ""}" onclick="setMatchMode('basic')">토너먼트</button><button class="${normalizeMatchMode(state.settings.matchMode) === 'points3' ? "active" : ""}" onclick="setMatchMode('points3')">포인트전 3회</button><button class="${normalizeMatchMode(state.settings.matchMode) === 'points5Tree' ? "active" : ""}" onclick="setMatchMode('points5Tree')">포인트전 5회</button><button class="${state.settings.matchMode === 'revival' ? "active" : ""}" onclick="setMatchMode('revival')">패자부활</button><button class="${state.settings.matchMode === 'crow' ? "active" : ""}" onclick="setMatchMode('crow')">토너먼트(9강)</button><button class="${isGgpMode() ? "active" : ""}" onclick="setMatchMode('ggp')">GGP 최종전</button></div>
      </section>
      <section class="operator-config-group-v227 operator-unified-section-v230">
        ${renderSetupHeading("규칙")}
        <div class="rule-choice"><label>레인</label><div class="operator-unified-section-v230"><div class="btnrow"><button class="${state.settings.laneCount === 3 ? "active" : ""}" ${isGgpMode() ? "disabled" : ""} onclick="setLaneCount(3)">3레인</button><button class="${state.settings.laneCount === 5 ? "active" : ""}" onclick="setLaneCount(5)">5레인</button></div></div></div>
        <div class="rule-choice"><label>같은 팀 회피</label><div class="operator-unified-section-v230"><div class="btnrow four">${["none", "low", "medium", "high"].map(level => `<button class="${state.settings.avoidance === level ? "active" : ""}" onclick="setSetting('avoidance', '${level}')">${avoidanceLabel(level)}</button>`).join("")}</div></div></div>
        <div class="rule-choice"><label>레인 중복 회피</label><div class="operator-unified-section-v230"><div class="btnrow"><button class="${!state.settings.sameLanePrevention ? "active" : ""}" onclick="setSetting('sameLanePrevention', false)">없음</button><button class="${state.settings.sameLanePrevention ? "active" : ""}" onclick="setSetting('sameLanePrevention', true)">적용</button></div></div></div>
        <div class="form-grid"><div><label for="initial-group-count">조 편성</label><input id="initial-group-count" class="mini-input forced-group-count-input-v265" ${isGgpMode() ? "disabled" : ""} type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="자동" value="${escapeHtml(state.settings.forcedGroupCount)}" /></div><p class="hint">첫 대진에만 적용합니다. 비워 두면 자동으로 편성합니다.</p></div>
        <label class="settings-checkline-v182"><input type="checkbox" ${state.settings.excludeFinalists || isGgpMode() ? "checked" : ""} ${isGgpMode() ? "disabled" : ""} onchange="setSetting('excludeFinalists', this.checked)" /><span>결승 진출자는 다음 라운드 제외</span></label>
      </section>

      ${renderGgpSeeds()}
    </div>
  </section>`;
}

function renderOperatorToolsPanelV224() {
  return `<section class="operator-page ui-panel-v211 ui-panel-v224 operator-side-panel-v227 operator-tools-panel-v227 operator-static-panel-v236" id="operatorOpsAreaV183">
    ${renderUiPanelHeadV224({ title: "저장 및 관리", kicker: "03" })}
    <div class="operator-page-body operator-page-body-v227">
      <section class="operator-tools-summary-v227 operator-unified-section-v230">
        ${renderSetupHeading("안내와 기록")}
        <div class="operator-tool-primary-row-v230"><button class="primary manual-open-button" onclick="openUsageManual()">안내 열기</button></div>
        <div class="finalist-grid operator-tool-grid-v227">
          <div class="finalist-item"><b>경기 방식</b><br>${matchModeLabel()}</div>
          <div class="finalist-item"><b>대회명</b><br><span data-tournament-field="name" data-empty="미입력">${escapeHtml(state.tournament.name || "미입력")}</span></div>
          <div class="finalist-item"><b>경기장</b><br><span data-tournament-field="venue" data-empty="미입력">${escapeHtml(state.tournament.venue || "미입력")}</span></div>
          <div class="finalist-item"><b>레인 중복 회피</b><br>${state.settings.sameLanePrevention ? "적용" : "없음"}</div>
          <div class="finalist-item download-mini operator-download-actions-v227"><b>기록 저장</b><div class="operator-download-button-row-v243"><button onclick="exportTournamentCsv()">결과표</button><button onclick="exportTournamentJson()">전체 기록</button></div></div>
        </div>
      </section>
      ${state.tournament.status === "running" && state.qualifierRounds[activeRoundIndex]?.stages?.length ? `<section class="round-management operator-unified-section-v230">
        <h3>${escapeHtml(state.qualifierRounds[activeRoundIndex].title)} 대진 관리</h3>
        <div><button type="button" class="ghost" onclick="startQualifierRound(${activeRoundIndex})">재추첨</button>
        <button type="button" class="danger" onclick="resetQualifierRound(${activeRoundIndex})">초기화</button></div>
      </section>` : ""}
      ${renderEmergencyAdjustPanel()}
      ${renderOperationPanel()}
    </div>
  </section>`;
}

function renderDraftRoster(entrants) {
  return `<section class="round-card operator-current-task-v227" id="operatorCurrentRoundV147">
    <div class="heat-heading"><h3><span class="ui-panel-kicker-v224">02</span>참가 명단 <small>${entrants.length}명</small></h3>
      <button type="button" onclick="openDbPage()">${entrants.length ? "명단 편집" : "선수 선택"}</button>
    </div>
    ${entrants.length ? `<div class="lineup-search"><input name="lineupSearch" type="search" placeholder="선수 또는 팀 검색" aria-label="참가 명단 검색"><p role="status" class="lineup-empty" hidden>일치하는 선수가 없습니다.</p></div><ol class="draft-roster" aria-label="대회 참가자" tabindex="0">${entrants.map((player, index) =>
      `<li value="${index + 1}"><strong>${escapeHtml(player.name)}</strong><span>${escapeHtml(player.team || "—")}</span></li>`
    ).join("")}</ol>` : `<div class="draft-hint">${circuitArt()}<strong>아직 참가자가 없습니다</strong><p>선수 명단에서 이번 대회에 출전할 선수를 선택하세요.</p></div>`}
  </section>`;
}

function renderLoginPage(message = "") {
  setUiSurfaceV149("login");
  app.innerHTML = `<main class="entry-page">
    <section class="entry-live">
      ${circuitArt()}<div class="entry-brand">${brandMark()}<span>MINI4WD<br>TOURNAMENT MAKER</span></div>
      <h1>경기 라이브</h1><p>출전 순서부터 결승 결과까지<br>경기장별로 실시간 확인하세요.</p>
      <a class="entry-live-link" href="#view=live-lobby">라이브 보기 ${raceIcon("next")}</a>
    </section>
    <form class="auth-card entry-form" onsubmit="event.preventDefault(); this.dataset.signup ? requestVenueAccount(this) : loginWithEmailPassword(this)">
      <h2>운영자 로그인</h2><p class="hint" role="status" id="authFeedback">${escapeHtml(message)}</p>
      <label for="loginEmail">이메일</label><input class="mini-input" id="loginEmail" type="email" autocomplete="username" required />
      <label for="loginPassword">비밀번호</label><input class="mini-input" id="loginPassword" type="password" autocomplete="current-password" required />
      <div id="venueRequestField" hidden><label for="requestVenue">경기장명</label><input class="mini-input" id="requestVenue" name="venue" autocomplete="organization" disabled /></div>
      <div class="auth-actions"><button class="primary" type="submit">로그인</button>
        <button type="button" class="ghost" onclick="toggleVenueRequestForm(this.form)">경기장 계정 신청</button></div>
      <p class="privacy-note">새 경기장 계정은 관리자 승인 후 사용할 수 있습니다.</p>
    </form>
    ${renderPageNav()}
  </main>`;
}
