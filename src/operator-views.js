// Operator-only presentation state. Never serialize a view, search or selection into a race.
function createOperatorViews() {
  let mode = "race", session = "", history = "", query = "", filterName = "all";
  let shown = null, contact = null;
  const el = selector => app.querySelector(selector);
  const active = () => mode !== "race" && !!el(".race-alternate");
  const number = n => String(n).padStart(2, "0");
  const button = (action, label, attrs = "", classes = "") =>
    `<button type="button" class="view-action ${classes}" data-app-action="race-view" data-view="${action}" ${attrs}>${label}</button>`;
  const recordsButton = () => button("records", `${raceIcon("history")}<span>전적 보기</span>`, 'aria-label="현재 조 전적 보기"', "view-records");
  const identity = () => JSON.stringify([state.tournament.liveId, state.tournament.id, state.tournament.activeRegistryGeneration]);

  function reset() {
    mode = "race";
    session = history = query = "";
    filterName = "all";
    shown = contact = null;
  }

  function stages() {
    const list = [];
    state.qualifierRounds.forEach((round, ri) => (round.stages || []).forEach((stage, si) => {
      list.push({ stage, ri, si, key: `${ri}/${si}`, label: `${round.title} · ${stage.name}`, groups: stage.groups });
    }));
    if (state.finalRace) list.push({ stage: state.finalRace, ri: -1, si: 0, key: "final", label: state.finalRace.name || "최종 결승", groups: getFinalGroups() });
    return list;
  }

  function context(useHistory = true) {
    const list = stages();
    const current = state.finalRace ? list.at(-1) : list.find(item => item.ri === activeRoundIndex && item.stage === state.qualifierRounds[activeRoundIndex].stages.at(-1));
    const target = useHistory && mode === "draw" && history ? list.find(item => item.key === history) : null;
    const selected = target || current || list.at(-1);
    if (!selected) return null;
    const { stage, groups, ri, si } = selected;
    const progress = getOperatorStageProgressV225(ri === -1 ? { ...stage, groups } : stage, ri === -1);
    const editable = selected === current && heatOrderStage(ri, si) === stage;
    return { ...selected, ...progress, list, editable, current: selected === current };
  }

  function navigation() {
    if (state.tournament.status !== "running") return "";
    const ctx = context(false);
    if (!ctx) return "";
    const canFocus = ctx.editable && ctx.nextIndex >= 0;
    return `<nav class="view-switch" aria-label="경기 화면 선택">
      ${button("race", "경기 진행", `aria-pressed="${mode === "race"}"`)}
      ${button("focus", "집중 모드", `aria-pressed="${mode === "focus"}" ${canFocus || mode === "focus" ? "" : "disabled"}`)}
      ${button("draw", "대진 관리", `aria-pressed="${mode === "draw"}"`)}
    </nav>`;
  }

  function receipt(ctx) {
    const last = lastEnteredHeat.get(ctx.stage);
    const i = ctx.groups.indexOf(last);
    const correction = i >= 0 && ctx.completed[i] && ctx.editable
      ? `<span>${raceIcon("check")}<b>${escapeHtml(last.name)}</b> ${escapeHtml(heatResultText(last, ctx.stage))}</span>${button("correct", "결과 정정", `data-index="${i}"`)}`
      : "";
    const undo = ctx.editable && hasOperatorUndoSnapshotV266() ? button("undo", "되돌리기") : "";
    return correction || undo ? `<div class="view-receipt" role="status">${correction}${undo}</div>` : "";
  }

  function playerMarkup(ctx, i, player, pos, large) {
    const group = ctx.groups[i];
    const lane = Number(player.lane) || pos + 1;
    const empty = player.isEmptyLane;
    const withdrawn = !empty && isPlayerWithdrawn(player.id);
    const label = `${lane}레인 ${player.name}`;
    const name = escapeHtml(empty ? "빈 레인" : player.name);
    const order = (group.advanceIds || []).findIndex(id => samePlayerIdV280(id, player.id));
    const points = ctx.stage.type === "points";
    const ranked = ctx.stage.type === "pointTieBreak" || isGgpMode() || (isCrowMode() && isManualLaneStage(ctx.stage));
    const score = group.points?.[player.id];
    const chosen = points ? score != null : order >= 0;
    const attrs = `data-index="${i}" data-pos="${pos}" data-lane="${lane}"`;
    const playable = ctx.editable && i === ctx.nextIndex && !empty && !withdrawn;
    const selected = points ? `${score}P` : ranked ? `${order+1}번째` : "선택";
    const win = ctx.ri === -1 && !["ggpSemiFinal", "crowSemi"].includes(ctx.stage.type);
    const action = chosen ? selected : ranked ? "순위 선택" : win ? "우승" : "진출";
    const laneKey = large ? `<span class="pad-number"><small>LANE</small><b>${number(lane)}</b></span>` : "";
    const title = `<span class="view-player"><b>${name}</b>${!empty && player.team ? `<small>${escapeHtml(player.team)}</small>` : ""}</span>`;
    const cls = `${large ? "race-pad" : "draw-cell"}${chosen ? " is-picked" : ""}`;
    const badge = `<span class="view-choice">${chosen ? raceIcon("check") : ""}${escapeHtml(action)}${chosen ? "" : raceIcon("next")}</span>`;
    if (withdrawn) return `<div class="${cls} vacant" ${attrs}>${laneKey}${title}<span class="view-choice">이탈</span></div>`;
    if (playable && !points) {
      return button("pick", laneKey + title + (large || chosen ? badge : ""), `${attrs} aria-label="${escapeAttr(label)} ${chosen ? "선택 해제" : action}" aria-pressed="${chosen}"`, cls);
    }
    const options = (playable && points) ? `<span class="view-scores">${ctx.stage.pointOptions.map(value =>
      button("score", `${escapeHtml(value)}P`, `${attrs} data-value="${Number(value)}" aria-label="${escapeAttr(label)} ${Number(value)}점" aria-pressed="${score != null && Number(score) === Number(value)}"`)
    ).join("")}</span>` : "";
    return `<div class="${cls}${empty ? " vacant" : ""}" ${attrs}>${laneKey}${title}${options || (chosen ? badge : "")}</div>`;
  }

  // An entry is a starting right, not just a name. Multiple seeds can share one driver.
  const checkins = new Set();
  const checkinKey = "mtmHeatCheckins";
  let checkinStage = "", restored = true;
  function checkinId(stage, group, player) {
    const id = JSON.stringify([identity(), state.tournament.venueId, stage.id]);
    if (checkinStage !== id) {
      checkinStage = id;
      checkins.clear();
      try {
        const saved = JSON.parse(sessionStorage.getItem(checkinKey) || "null");
        if (saved?.stage === id && Array.isArray(saved.entries)) saved.entries.forEach(k => checkins.add(k));
        restored = true;
      } catch { restored = false; }
    }
    return JSON.stringify([group.id,player.id]);
  }

  function rollCall(stage, group) {
    if (!group || state.tournament.status !== "running") return "";
    const entries = getActiveGroupPlayersV280(group);
    if (!entries.length) return "";
    const ready = entries.filter(p => checkins.has(checkinId(stage,group,p))).length;
    return button("roll-call", `${escapeHtml(group.name)} 소집 ${ready}/${entries.length}`,
      `data-call-id="${escapeAttr(group.id)}" aria-haspopup="dialog"`, "roll-call");
  }

  function showRollCall(ctx, control) {
    const group = ctx.groups.find(g => String(g.id) === control.dataset.callId);
    if (!ctx.editable || !group || ctx.completed[ctx.groups.indexOf(group)] || !canModifyTournamentAction("소집 확인")) return;
    const stage = ctx.stage, sessionId = identity();
    const numbers = new Map(parseParticipants().map((p,i)=>[String(p.id),i+1]));
    const dialog = document.createElement("dialog");
    dialog.className = "call-sheet";
    dialog.setAttribute("aria-label","선수 소집 확인");
    dialog.innerHTML = `<h2>소집 확인</h2><p>이 탭에서만 표시하며 경기 결과에 영향을 주지 않습니다.</p>
      <div class="call-entries"></div><p role="status"></p><button type="button" class="primary">닫기</button>`;
    const list = dialog.querySelector(".call-entries");
    const status = dialog.querySelector("[role=status]");
    const groups = [...new Set([group,ctx.groups[ctx.nextIndex]])].filter(Boolean);
    function refresh() {
      list.innerHTML = groups.map((g,i) => {
        const entries = getActiveGroupPlayersV280(g);
        return `<h3>${g === ctx.groups[ctx.nextIndex] ? "현재" : "다음"} ${escapeHtml(g.name)}</h3>${entries.map((p,j)=>{
          const bib = numbers.get(String(p.sourcePlayerId ?? p.id));
          const ready = checkins.has(checkinId(stage,g,p));
          return `<button type="button" data-group="${i}" data-entry="${j}" aria-pressed="${ready}"><span>${Number(p.lane)}레인 · ${escapeHtml(p.name)}${bib ? ` <small>#${bib}</small>` : ""}</span><b>${ready ? "준비 완료" : "미확인"}</b></button>`;
        }).join("")}`;
      }).join("");
      status.textContent = restored ? "" : "탭 저장 불가 · 새로고침하면 소집 표시가 사라질 수 있습니다.";
    }
    list.onclick = event => {
      const target = event.target.closest("button");
      if (!target) return;
      const now = context();
      if (identity() !== sessionId || !control.isConnected || !now?.editable || now.stage !== stage ||
          now.nextIndex !== ctx.nextIndex || !canModifyTournamentAction("소집 확인")) return dialog.close();
      const g = groups[target.dataset.group], player = getActiveGroupPlayersV280(g)[target.dataset.entry];
      if (!player) return dialog.close();
      const key = checkinId(stage,g,player);
      if (checkins.has(key)) checkins.delete(key);
      else checkins.add(key);
      try {
        sessionStorage.setItem(checkinKey, JSON.stringify({stage:checkinStage,entries:[...checkins]}));
        restored = true;
      } catch { restored = false; }
      refresh();
      list.querySelector(`[data-group="${target.dataset.group}"][data-entry="${target.dataset.entry}"]`)?.focus({preventScroll:true});
      for (const btn of app.querySelectorAll("[data-call-id]")) {
        if (btn.dataset.callId !== String(group.id)) continue;
        const players = getActiveGroupPlayersV280(group);
        const count = players.filter(p=>checkins.has(checkinId(stage,group,p))).length;
        btn.textContent = `${group.name} 소집 ${count}/${players.length}`;
      }
    };
    dialog.querySelector(".primary").onclick = () => dialog.close();
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});
    refresh();
    document.body.append(dialog);
    dialog.showModal();
  }

  let previousInput = null;
  function guardNextHeat(event) {
    if (active() || event.detail === 0 || event.button !== 0 || isPublicViewerRoute()) return;
    const target = event.target.closest("button[data-race-choice], .point-buttons button, .ggp-group-result button");
    const previous = previousInput;
    previousInput = null;
    if (!target || !currentHeatElement()?.contains(target)) return;
    const ctx = context(false);
    if (!ctx?.editable || ctx.nextIndex < 0) return;
    const group = ctx.groups[ctx.nextIndex], time = performance.now();
    if (!previous || previous.stage !== ctx.stage || previous.group === group ||
        time - previous.time >= 350 || Math.hypot(event.clientX-previous.x,event.clientY-previous.y) >= 18) {
      previousInput = { stage:ctx.stage,group,time,x:event.clientX,y:event.clientY };
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    const sheet = document.createElement("dialog");
    sheet.setAttribute("aria-labelledby","held-input-title");
    const point = target.closest(".point-buttons");
    const playerId = point?.dataset.playerId ?? (target.dataset.raceChoice ? JSON.parse(target.dataset.raceChoice)[3] : null);
    const player = group.slots.find(p=>p && String(p.id) === String(playerId));
    const choice = player ? `${player.lane}레인 ${player.name}${point ? ` · ${target.dataset.score}점` : ""}` : "결과 확정";
    sheet.innerHTML = `<h2 id="held-input-title">다음 조 입력 보류</h2>
      <p class="heat-preview">${escapeHtml(group.name)} · ${escapeHtml(choice)}</p>
      <p>조가 바뀐 직후 같은 위치를 눌렀습니다. 아직 기록되지 않았습니다.</p>
      <div class="heat-order-actions"><button type="button" autofocus>중복 무시</button><button type="button" class="primary">입력 반영</button></div>`;
    const snapshot = identity();
    sheet.querySelector("button").onclick = () => sheet.close();
    sheet.querySelector(".primary").onclick = () => {
      const current = context(false);
      sheet.close();
      if (!target.isConnected || snapshot !== identity() || !current?.editable || current.stage !== ctx.stage ||
          current.groups[current.nextIndex] !== group || !currentHeatElement()?.contains(target)) return showError("대진이 변경되었습니다. 현재 조를 확인하세요.");
      target.click();
    };
    sheet.addEventListener("close",()=>sheet.remove(),{once:true});
    document.body.append(sheet);
    sheet.showModal();
  }

  function extraControls(ctx) {
    if (!ctx.editable || ctx.nextIndex < 0) return "";
    const g = ctx.groups[ctx.nextIndex];
    const tools = [recordsButton(), rollCall(ctx.stage,ctx.groups.find((_,j)=>j>ctx.nextIndex && !ctx.completed[j]) || (ctx.groups.length > 1 ? g : null))];
    if ((ctx.ri === -1 && ctx.stage.type !== "ggpSemiFinal") || (ctx.ri !== -1 && isManualLaneStage(ctx.stage))) {
      tools.push(button("open", "레인 지정", `data-index="${ctx.nextIndex}"`));
    }
    if (String(ctx.stage.type || "").startsWith("ggp")) {
      tools.push(button("confirm", "결과 확정", `data-index="${ctx.nextIndex}" aria-label="${escapeAttr(g.name)} 결과 확정"`, "view-primary"));
    }
    return tools.join("");
  }

  function focus(ctx) {
    const i = ctx.nextIndex, g = ctx.groups[i], next = ctx.groups.find((_, j) => j > i && !ctx.completed[j]);
    const title = ctx.ri === -1 && ctx.groups.length === 1 ? ctx.label : g?.name;
    const hint = ctx.stage.type === "points" ? "점수 입력" : ctx.stage.type === "pointTieBreak" ? "낮은 순위부터 선택"
      : isGgpMode() ? "선택 후 결과 확정" : isCrowMode() && isManualLaneStage(ctx.stage) ? "순위대로 선택"
      : ctx.ri === -1 && ctx.stage.type !== "crowSemi" ? "우승자 선택" : "진출자 선택";
    return `<div class="focus-top">
        <div><p>${escapeHtml(state.tournament.name)} · ${escapeHtml(ctx.label)}</p>
        <h1>${g ? escapeHtml(title) : "입력 완료"}${g ? `<small>${hint}</small>` : ""}</h1></div>
        <div class="view-tools">${extraControls(ctx)}</div>
      </div>
      ${ctx.groups.length > 1 ? `<div class="heat-strip" aria-label="경기 순서">${ctx.groups.map((group,j) =>
        button("open", (ctx.completed[j] ? raceIcon("check") : "") + escapeHtml(group.name), `data-index="${j}" ${i === j ? 'aria-current="step"' : ""}`)).join("")}</div>` : ""}
      ${g ? `<div class="race-pads" style="--columns:${g.slots.length}">${g.slots.map((p,j) => playerMarkup(ctx,i,p,j,true)).join("")}</div>`
        : `<div class="view-finished">${button("race", "경기 진행에서 다음 단계 확인", "", "view-primary")}</div>`}
      <div class="focus-bottom">${receipt(ctx)}${next ? button("open", `<small>다음 ${escapeHtml(next.name)}</small><span>${escapeHtml(getActiveGroupPlayersV280(next).map(p=>p.name).join(" · "))}</span>${raceIcon("next")}`, `data-index="${ctx.groups.indexOf(next)}"`, "view-next") : ""}</div>`;
  }

  function board(ctx) {
    const count = Math.max(1, ...ctx.groups.map(g => g.slots.length));
    const stacked = count >= 5 || ctx.stage.type === "points" || ctx.groups.some(g => g.slots.some(p => String(p.name || "").length > 7));
    const order = ctx.editable && movableHeatPositions(ctx.stage).length > 1;
    const labels = {all:"전체", pending:"대기", complete:"완료"};
    const rows = ctx.groups.map((g, i) => {
      const current = ctx.editable && ctx.nextIndex === i;
      const status = ctx.completed[i] ? "complete" : current ? "current" : "pending";
      const content = g.slots.map((p,j) => playerMarkup(ctx,i,p,j,false)).join("");
      const entry = ctx.completed[i] && getActiveGroupPlayersV280(g).length ? button("correct","정정",`data-index="${i}" aria-label="${escapeAttr(g.name)} 결과 정정"`)
        : button("open",current ? "상세" : "명단",`data-index="${i}"`);
      return `<div class="draw-line" data-index="${i}" data-status="${status}">
        <div class="draw-index"><b>${escapeHtml(g.name)}</b><small>${current ? "진행" : labels[status]}</small></div>
        ${content}${'<span class="draw-cell vacant">—</span>'.repeat(count-g.slots.length)}
        <div class="draw-end">${ctx.editable ? entry : ctx.completed[i] ? "완료" : "—"}</div></div>`;
    }).join("");
    return `<div class="board-heading"><div><p>${escapeHtml(state.tournament.name)}</p><h1>대진 관리</h1></div>
      <div class="board-select"><select aria-label="경기 단계" data-view-stage>${ctx.list.map(item=>`<option value="${item.key}" ${ctx.key === item.key ? "selected":""}>${escapeHtml(item.label)}</option>`).join("")}</select></div></div>
      <div class="draw-table${stacked ? " stacked-draw" : ""}" style="--columns:${count}">
        <div class="board-filters"><div class="board-search"><input type="search" name="drawSearch" autocomplete="off" aria-label="선수, 팀, 조 검색" placeholder="선수, 팀, 조 검색…" value="${escapeAttr(query)}"></div>
          <div class="view-tools">${Object.entries(labels).map(([k,v])=>button("filter",v,`data-filter="${k}" aria-pressed="${filterName === k}"`)).join("")}</div>
          ${order ? button("order",raceIcon("order")+"순서 변경") : ""}</div>
        <div class="board-current"><b>${ctx.done}/${ctx.total}조 완료</b>${ctx.editable && ctx.nextIndex >= 0 ? button("locate",`${escapeHtml(ctx.groups[ctx.nextIndex].name)} 찾기`) : ""}${extraControls(ctx)}</div>
        <div class="draw-line draw-labels"><span>조</span>${Array.from({length:count},(_,i)=>`<span>${i+1}레인</span>`).join("")}<span>관리</span></div>
        ${rows}<p class="draw-empty" hidden>일치하는 조가 없습니다.</p>${receipt(ctx)}
      </div>`;
  }

  function filter(input) {
    if (input?.name !== "drawSearch" || !active()) return;
    query = input.value;
    const find = query.toLocaleLowerCase().trim();
    let matches = 0;
    for (const row of app.querySelectorAll(".draw-line[data-index]")) {
      const group = shown.groups[Number(row.dataset.index)];
      const text = [group.name,...group.slots.flatMap(p=>[p.name,p.team])].join(" ").toLocaleLowerCase();
      row.hidden = !(filterName === "all" || filterName === row.dataset.status) || !text.includes(find);
      if (!row.hidden) matches++;
    }
    el(".draw-empty").hidden = matches > 0;
  }

  function browse(input) {
    if (!input?.matches("[data-view-stage]") || !active()) return;
    history = input.value;
    query = "";
    filterName = "all";
    sync();
    el("[data-view-stage]")?.focus();
  }

  function leave() {
    el(".race-alternate")?.remove();
    el(".race-workbench")?.removeAttribute("inert");
    reset();
    const nav = el(".race-workbench .view-switch");
    if (nav) nav.outerHTML = navigation();
  }

  function sync() {
    const base = el(".race-workbench");
    if (!base || mode === "race") return;
    if (state.tournament.status !== "running" || session !== identity()) return leave();
    const ctx = context();
    if (!ctx || (mode === "focus" && !ctx.editable)) return leave();
    const previous = shown;
    shown = ctx;
    const before = el(".race-alternate");
    const panel = document.createElement("main");
    panel.className = "race-alternate";
    panel.dataset.mode = mode;
    panel.innerHTML = `${navigation()}${raceSave.render()}<div class="view-error" data-view-error role="alert"></div>${mode === "focus" ? focus(ctx) : board(ctx)}`;
    base.inert = true;
    if (before) before.replaceWith(panel);
    else base.before(panel);
    filter(panel.querySelector("input"));
    const chip = panel.querySelector('[aria-current="step"]');
    if (chip) chip.parentElement.scrollLeft = chip.offsetLeft - (chip.parentElement.clientWidth - chip.offsetWidth) / 2;
    if (ctx.editable && previous?.stage === ctx.stage && previous.nextIndex !== ctx.nextIndex) locate();
  }

  function locate() {
    if (mode === "draw") {
      query = "";
      filterName = "all";
      const input = el(".board-filters input");
      input.value = "";
      filter(input);
      for (const btn of app.querySelectorAll("[data-filter]")) btn.setAttribute("aria-pressed",String(btn.dataset.filter === "all"));
      el('.draw-line[data-status="current"]')?.scrollIntoView({block:"center"});
    } else if (mode === "focus") window.scrollTo(0,0);
  }

  function showOriginal(ctx, i) {
    leave();
    const card = ctx.ri === -1 ? el(`.final-box [data-final-index="${i}"]`) : el(`.current-stage [data-operator-group-index="${i}"]`);
    if (!card) return;
    if (card.tagName === "DETAILS") {
      card.open = true;
      loadScheduledHeat(card);
    }
    card.scrollIntoView({block:"center"});
    card.querySelector("summary,button:not(:disabled)")?.focus({preventScroll:true});
  }

  function showRecords(ctx) {
    const g = ctx.groups[ctx.nextIndex];
    if (!g) return;
    const dialog = document.createElement("dialog");
    dialog.className = "heat-correction view-history";
    dialog.setAttribute("aria-labelledby","record-title");
    dialog.innerHTML = `<h2 id="record-title">${escapeHtml(g.name)} 전적</h2>
      ${getActiveGroupPlayersV280(g).map(p=>`<div class="history-entry"><b>${Number(p.lane)}레인 · ${escapeHtml(p.name)}</b>${renderPlayerMatchMetrics(p,g,true)}</div>`).join("")}
      <button type="button" autofocus>닫기</button>`;
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});
    document.body.appendChild(dialog);
    dialog.showModal();
  }

  function act(control) {
    if (!app.contains(control) || isPublicViewerRoute()) return;
    const action = control.dataset.view;
    if (["race","focus","draw"].includes(action)) {
      if (action === "race") {
        leave();
        window.scrollTo(0,0);
        el(".view-switch [data-view=race]")?.focus({preventScroll:true});
        return;
      }
      mode = action;
      session = identity();
      history = query = "";
      filterName = "all";
      sync();
      window.scrollTo(0,0);
      el(`.race-alternate [data-view="${action}"]`)?.focus({preventScroll:true});
      if (action === "draw" && el('[data-status="current"]')?.getBoundingClientRect().bottom > innerHeight) locate();
      return;
    }
    const ctx = context();
    if (!ctx) return;
    if (action === "roll-call") return showRollCall(ctx,control);
    if (action === "records" && !active()) return showRecords(ctx);
    if (!active() || !control.closest(".race-alternate")) return;
    if (session !== identity() || shown.stage !== ctx.stage || shown.nextIndex !== ctx.nextIndex) return sync();
    if (action === "locate") return locate();
    if (action === "filter") {
      filterName = control.dataset.filter;
      for (const btn of app.querySelectorAll("[data-filter]")) btn.setAttribute("aria-pressed",String(btn === control));
      return filter(el(".board-filters input"));
    }
    if (!ctx.editable) return;
    if (action === "records") return showRecords(ctx);
    if (action === "undo") return restoreOperatorUndoV266();
    if (action === "order") {
      const original = document.getElementById(`heat-order-${ctx.ri}-${ctx.si}`);
      if (original) openHeatOrder(original,ctx.ri,ctx.si);
      return;
    }
    const i = Number(control.dataset.index), g = ctx.groups[i];
    if (!g || shown.groups[i] !== g) return sync();
    if (action === "open") return showOriginal(ctx,i);
    if (action === "correct") {
      Object.assign(control.dataset,{round:ctx.ri,stage:ctx.si,correctHeat:i});
      return openHeatCorrection(control);
    }
    if (i !== ctx.nextIndex) return;
    if (action === "confirm") return confirmGgpGroup(ctx.ri,ctx.si,g.id);
    const p = g.slots[Number(control.dataset.pos)];
    if (!p || p.isEmptyLane || isPlayerWithdrawn(p.id) || Number(p.lane) !== Number(control.dataset.lane)) return;
    if (contact && contact.group !== g && performance.now() - contact.time < 350) return;
    contact = {group:g,time:performance.now()};
    if (action === "score" && ctx.stage.type === "points" && ctx.stage.pointOptions.map(Number).includes(Number(control.dataset.value))) {
      setPointScore(ctx.ri,ctx.si,g.id,p.id,control.dataset.value);
    } else if (action === "pick" && ctx.stage.type !== "points") {
      if (ctx.ri === -1) toggleFinalWinner(p.id,g.id);
      else toggleAdvance(ctx.ri,ctx.si,g.id,p.id);
    }
  }

  function key(event) {
    if (!active() || event.defaultPrevented || document.querySelector("dialog[open]") || event.isComposing || event.repeat ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.target.matches?.("input,select,textarea,[contenteditable]")) return;
    if (event.key === "Escape") return act(el('.race-alternate [data-view="race"]'));
    if (mode === "focus" && /^[1-5]$/.test(event.key)) {
      const pick = el(`.race-pads [data-view="pick"][data-lane="${event.key}"]`);
      if (pick) { event.preventDefault(); pick.click(); }
    }
  }

  return { active, act, rollCall, guardNextHeat, browse, filter, key, leave, locate, navigation, recordsButton, reset, sync };
}
