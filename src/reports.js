// Dashboard presentation. Filters and record access stay in the application.
function rankList(items, field, suffix = "") {
  const top = items.slice(0, 10);
  const max = Math.max(1, ...top.map(item => Number(item[field]) || 0));
  return `<div class="rank-list">${top.map((item, index) => {
    const score = Number(item[field]) || 0;
    return `<div class="rank-row">
      <b>${index + 1}</b>
      <div class="rank-name">${escapeHtml(item.name)}${item.team ? `<small>${escapeHtml(item.team)}</small>` : ""}
        <progress aria-hidden="true" max="${max}" value="${Math.max(0,score)}"></progress>
      </div>
      <strong>${score}${suffix}</strong>
    </div>`;
  }).join("") || '<p class="hint">집계할 기록이 없습니다.</p>'}</div>`;
}

function reportSections(stats, visits) {
  const cards = [
    ["results","최다승 선수",rankList(stats.mostWins,"wins","승")],
    ["results","대회 우승 순위",rankList(stats.mostChampions,"championships","회")],
    ["results","결승 진출률",rankList(stats.players.filter(p=>p.matches)
      .map(p=>({...p,percent:Math.round(p.finals / p.matches * 100)}))
      .sort((a,b)=>b.finals/b.matches-a.finals/a.matches),"percent","%")],
    ["results","포인트전 누적",rankList(stats.mostPoints,"points","P")],
    ["results","패배 횟수",rankList(stats.mostLosses,"losses","패")],
    ["players","참가 횟수 랭킹",rankList(stats.mostParticipants,"matches","회")],
    ["players","선수별 경기장 방문",renderVenueVisitList(visits)],
    ["lanes","레인별 승률",`<div class="rank-list">${stats.laneStats.map(item => {
      const rate = item.matches ? Math.round(100*item.wins/item.matches) : 0;
      return `<div class="rank-row"><b>${escapeHtml(item.lane)}</b>
        <div class="rank-name">${item.matches}경기 · ${item.wins}승<progress aria-hidden="true" max="100" value="${rate}"></progress></div>
        <strong>${rate}%</strong></div>`;
    }).join("")}</div>`],
    ["lanes","선수별 주 사용 레인",rankList(stats.oneLane.map(p=>({
      ...p,team:p.mainLane+"레인",percent:Math.round(p.laneRate*100)
    })),"percent","%")]
  ];
  return cards.map(([key,title,content])=>`<section class="dashboard-card ui-panel-v212" data-report="${key}"><h3>${title}</h3>${content}</section>`).join("");
}

function selectReport(button) {
  const panel = button.closest(".report-results");
  const key = button.dataset.reportFilter;
  for (const option of panel.querySelectorAll("[data-report-filter]")) {
    option.setAttribute("aria-pressed", String(option === button));
  }
  for (const card of panel.querySelectorAll("[data-report]")) {
    card.hidden = key !== "all" && card.dataset.report !== key;
  }
}

function renderReports(records, stats, classes, visits, filterSummary) {
  const tabs = [["all","전체"],["results","성적"],["players","참가"],["lanes","레인"]];
  const noResults = filterSummary === "전체" ? "대회가 종료되면 여기에 경기 기록이 표시됩니다." : "조건에 맞는 대회가 없습니다. 기간이나 검색어를 바꿔보세요.";
  return `<div class="report-results">
    <section class="dashboard-card ui-panel-v212 dashboard-class-summary-v146">
      ${records.length ? `<h3>클래스별 기록</h3><div class="class-chip-wrap">${classes.map(item=>
        `<div class="class-chip"><span>${escapeHtml(item.raceClass)}</span><b>${item.count}회</b></div>`).join("")}</div>`
        : `<div class="report-empty">${raceIcon("history")}<h3>경기 기록이 없습니다</h3><p>${noResults}</p></div>`}
    </section>
    ${stats.players.length ? `<nav class="report-nav" aria-label="기록 분류">
      ${tabs.map(([key,label])=>`<button type="button" data-report-filter="${key}" aria-pressed="${key==="all"}" onclick="selectReport(this)">${label}</button>`).join("")}
    </nav><div class="dashboard-grid ui-workspace-v212 dashboard-workspace-v212">${reportSections(stats,visits)}</div>` :
      records.length ? '<p class="hint">선수별 경기 내역이 없어 순위를 집계할 수 없습니다.</p>' : ""}
  </div>`;
}

function renderDashboardWithRecords(records, filterOnly = false) {
  setUiSurfaceV149("dashboard");
  const venueOptions = dashboardVenueOptions(records);
  if (dashboardFilter.venue !== "전체" && !venueOptions.some(v => v.id === dashboardFilter.venue || v.name === dashboardFilter.venue || (v.aliases || []).includes(dashboardFilter.venue) || normalizeKey(dashboardFilter.venue) === v.id)) dashboardFilter.venue = "전체";
  const filtered = filterRecords(records);
  const classes = Array.from(new Set([...CLASS_OPTIONS, ...records.map(r => normalizeRaceClassName(r.raceClass || "미분류")).filter(Boolean)]));
  const classStats = summarizeClasses(filtered);
  const stats = analyzeRecords(filtered);
  const venueVisits = analyzePlayerVenueVisits(filtered);
  const venue = venueOptions.find(option => option.id === dashboardFilter.venue)?.name || dashboardFilter.venue;
  const filterSummary = [dashboardFilter.from && `${dashboardFilter.from}부터`, dashboardFilter.to && `${dashboardFilter.to}까지`,
    venue !== "전체" && venue, dashboardFilter.raceClass !== "전체" && dashboardFilter.raceClass, dashboardFilter.keyword].filter(Boolean).join(" · ") || "전체";
  const template = document.createElement("template");
  template.innerHTML = `<div class="db-page dashboard-page-v132 app-shell-v212 dashboard-shell-v212">${renderUnifiedPageHeaderV173({ className: "dashboard-titlebar-v132", kicker: "기록 분석", title: "대시보드" })}${currentAuthUser ? accountBadge() : renderPageNav()}<section class="card ui-panel-v212 dashboard-filter-panel-v212">
      <details class="dashboard-filter-options" ${(app.querySelector(".dashboard-filter-options")?.open ?? !mobileLayout.matches) ? "open" : ""}><summary>기록 필터 <span id="dashboardFilterSummary">${escapeHtml(filterSummary)}</span></summary>
    <div class="dashboard-filter">
    <div>
      <label for="dashboardFrom">시작일</label>
      <input id="dashboardFrom" class="mini-input" type="date" value="${escapeHtml(dashboardFilter.from)}" onchange="dashboardFilter.from=this.value; renderDashboardWithRecords(window.__dashboardRecords||[], true)" /></div>
    <div>
      <label for="dashboardTo">종료일</label>
      <input id="dashboardTo" class="mini-input" type="date" value="${escapeHtml(dashboardFilter.to)}" onchange="dashboardFilter.to=this.value; renderDashboardWithRecords(window.__dashboardRecords||[], true)" /></div>
    <div>
      <label for="dashboardVenue">경기장</label>
      <select id="dashboardVenue" class="mini-input" onchange="dashboardFilter.venue=this.value; renderDashboardWithRecords(window.__dashboardRecords||[], true)"><option value="전체">전체 경기장</option>${venueOptions.map(v => `<option value="${escapeHtml(v.id)}" ${dashboardFilter.venue===v.id || dashboardFilter.venue===v.name || (v.aliases || []).includes(dashboardFilter.venue) || normalizeKey(dashboardFilter.venue)===v.id ? "selected" : ""}>${escapeHtml(v.name)}</option>`).join("")}</select></div>
    <div>
      <label for="dashboardClass">클래스</label>
      <select id="dashboardClass" class="mini-input" onchange="dashboardFilter.raceClass=this.value; renderDashboardWithRecords(window.__dashboardRecords||[], true)"><option value="전체">전체 클래스</option>${classes.map(c => `<option value="${escapeHtml(c)}" ${dashboardFilter.raceClass===c?"selected":""}>${escapeHtml(c)}</option>`).join("")}</select></div>
    <div>
      <label for="dashboardSearch">검색</label>
      <input id="dashboardSearch" class="mini-input" placeholder="대회명/경기장/클래스" value="${escapeHtml(dashboardFilter.keyword)}" oninput="dashboardFilter.keyword=this.value; renderDashboardWithRecords(window.__dashboardRecords||[], true)" /></div></div>
    <div class="dashboard-period-row">
      <button class="ghost" onclick="setDashboardPeriod('all')">전체 기간</button>
      <button class="ghost" onclick="setDashboardPeriod('month')">이번달</button>
      <button class="ghost" onclick="setDashboardPeriod('30d')">최근 30일</button></div></details>
    <div class="db-stat-grid" >
    <div class="db-stat"><small>대회 기록</small><strong>${filtered.length}</strong></div>
    <div class="db-stat"><small>경기장</small><strong>${new Set(filtered.map(r=>r.venueName||r.venueId)).size}</strong></div>
    <div class="db-stat"><small>선수</small><strong>${stats.players.length}</strong></div></div></section>${renderReports(filtered,stats,classStats,venueVisits,filterSummary)}</div>`;
  const currentTab = app.querySelector('[data-report-filter][aria-pressed="true"]')?.dataset.reportFilter;
  const tab = currentTab && template.content.querySelector(`[data-report-filter="${CSS.escape(currentTab)}"]`);
  if (tab) selectReport(tab);
  if (filterOnly && app.querySelector(".dashboard-page-v132")) {
    replaceFilterResults(template.content, ["#dashboardFilterSummary", ".db-stat-grid", ".report-results"]);
  } else {
    app.replaceChildren(template.content);
  }
}
