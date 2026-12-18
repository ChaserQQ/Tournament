"use strict";

async function checkOperatorFinals(page, logs, failures) {
  const pointFinalNextRound = await page.evaluate(async () => {
    state.inputText = ["A/QA", "B/QA", "C/QA", "D/QA", "E/QA", "F/QA"].join("\n");
    const parsed = parseParticipants();
    const pointFinalists = parsed.slice(0, 3).map((player, index) => ({ ...player, lane: index + 1 }));
    state.settings.matchMode = "points3";
    state.settings.laneCount = 3;
    state.settings.excludeFinalists = true;
    state.tournament.status = "running";
    state.tournament.name = "QA Point Final Next";
    state.tournament.venue = "QA Venue";
    state.finalRace = null;
    state.qualifierRounds = [0, 1, 2].map(index => ({
      id: `qa-point-next-round-${index + 1}`,
      index: index + 1,
      title: `${index + 1}차 라운드`,
      finalist: null,
      stagePlan: [],
      stages: []
    }));
    state.qualifierRounds[0].stages = [{
      id: "qa-point-next-final-stage",
      name: "포인트 상위 결정전",
      type: "pointFinal",
      pointFinalRule: "top-score",
      groups: [{ id: "qa-point-next-final-group", name: "1조", slots: pointFinalists, advanceIds: [pointFinalists[0].id] }]
    }];
    activeRoundIndex = 0;
    state.activeRoundIndex = 0;
    state.broadcast = { mode: "stage", roundIndex: 0, stageIndex: 0 };
    renderOperator();
    const primary = [...document.querySelectorAll("button")]
      .find(button => {
        const onclick = String(button.getAttribute("onclick") || "");
        const rect = button.getBoundingClientRect();
        return onclick.includes("goToNextRoundAfterFinalist(0)") && rect.width > 0 && rect.height > 0;
      });
    const before = {
      buttonText: String(primary?.innerText || primary?.textContent || "").replace(/\s+/g, " ").trim(),
      onClick: String(primary?.getAttribute("onclick") || ""),
      activeRoundIndex,
      finalist: state.qualifierRounds[0].finalist?.id || "",
      nextStageCount: state.qualifierRounds[1].stages.length
    };
    if (primary) primary.click();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return {
      before,
      after: {
        activeRoundIndex,
        stateActiveRoundIndex: state.activeRoundIndex,
        finalist: state.qualifierRounds[0].finalist?.id || "",
        nextStageCount: state.qualifierRounds[1].stages.length,
        broadcastRoundIndex: state.broadcast?.roundIndex,
        broadcastStageIndex: state.broadcast?.stageIndex,
        nextStagePlayerIds: (state.qualifierRounds[1].stages[0]?.groups || [])
          .flatMap(group => group.slots || [])
          .filter(player => !player.isEmptyLane)
          .map(player => player.id)
      }
    };
  });
  const legacyPointFinalNextRound = await page.evaluate(async () => {
    state.inputText = ["Legacy A/QA", "Legacy B/QA", "Legacy C/QA", "Legacy D/QA", "Legacy E/QA", "Legacy F/QA"].join("\n");
    const parsed = parseParticipants();
    const pointFinalists = parsed.slice(0, 3).map((player, index) => ({ ...player, lane: index + 1 }));
    state.settings.matchMode = "points3";
    state.settings.laneCount = 3;
    state.settings.excludeFinalists = true;
    state.tournament.status = "running";
    state.tournament.name = "QA Legacy Point Final Next";
    state.tournament.venue = "QA Venue";
    state.finalRace = null;
    state.qualifierRounds = [0, 1, 2].map(index => ({
      id: `qa-legacy-point-next-round-${index + 1}`,
      index: index + 1,
      title: `${index + 1}차 라운드`,
      finalist: null,
      stagePlan: [],
      stages: []
    }));
    state.qualifierRounds[0].stages = [{
      id: "qa-legacy-point-next-final-stage",
      name: "포인트 상위 3명 결정전",
      groups: [{ id: "qa-legacy-point-next-final-group", name: "1조", slots: pointFinalists, advanceIds: [pointFinalists[0].id] }]
    }];
    activeRoundIndex = 0;
    state.activeRoundIndex = 0;
    state.broadcast = { mode: "stage", roundIndex: 0, stageIndex: 0 };
    renderOperator();
    const primary = [...document.querySelectorAll("button")]
      .find(button => {
        const onclick = String(button.getAttribute("onclick") || "");
        const rect = button.getBoundingClientRect();
        return onclick.includes("goToNextRoundAfterFinalist(0)") && rect.width > 0 && rect.height > 0;
      });
    const before = {
      buttonText: String(primary?.innerText || primary?.textContent || "").replace(/\s+/g, " ").trim(),
      onClick: String(primary?.getAttribute("onclick") || ""),
      stageType: state.qualifierRounds[0].stages[0].type || "",
      finalist: state.qualifierRounds[0].finalist?.id || "",
      nextStageCount: state.qualifierRounds[1].stages.length
    };
    if (primary) primary.click();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const rows = getStageResultRows();
    const selectedRow = rows.find(row => row["단계"] === "포인트 상위 3명 결정전" && row["선수명"] === pointFinalists[0].name);
    return {
      before,
      after: {
        activeRoundIndex,
        stateActiveRoundIndex: state.activeRoundIndex,
        finalist: state.qualifierRounds[0].finalist?.id || "",
        nextStageCount: state.qualifierRounds[1].stages.length,
        broadcastRoundIndex: state.broadcast?.roundIndex,
        broadcastStageIndex: state.broadcast?.stageIndex,
        selectedResult: selectedRow?.["결과"] || "",
        nextStagePlayerIds: (state.qualifierRounds[1].stages[0]?.groups || [])
          .flatMap(group => group.slots || [])
          .filter(player => !player.isEmptyLane)
          .map(player => player.id)
      }
    };
  });
  const pointFinalRoundTwoAdvance = await page.evaluate(async () => {
    const round = state.qualifierRounds[1];
    const stage = round?.stages?.[0];
    const group = stage?.groups?.find(item => (item.slots || []).some(slot => !slot.isEmptyLane));
    const player = group?.slots?.find(slot => !slot.isEmptyLane);
    const button = player ? [...document.querySelectorAll("button.operator-slot-v227")]
      .find(item => String(item.getAttribute("onclick") || "").includes(`'${player.id}'`)) : null;
    const before = {
      activeRoundIndex,
      stateActiveRoundIndex: state.activeRoundIndex,
      stageType: stage?.type || "",
      groupId: group?.id || "",
      playerId: player?.id || "",
      onClick: String(button?.getAttribute("onclick") || ""),
      advanceIds: [...(group?.advanceIds || [])]
    };
    if (button) button.click();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const completedHeat = document.querySelector('.current-stage details[data-operator-group-index="' + stage.groups.indexOf(group) + '"]');
    if (completedHeat && !completedHeat.open) {
      const opened = new Promise(resolve => completedHeat.addEventListener("toggle", resolve, { once: true }));
      completedHeat.querySelector("summary").click();
      await opened;
    }
    const freshButton = player ? [...document.querySelectorAll("button.operator-slot-v227")]
      .find(item => String(item.getAttribute("onclick") || "").includes(`'${player.id}'`)) : null;
    const freshStyle = freshButton ? getComputedStyle(freshButton) : null;
    return {
      before,
      after: {
        activeRoundIndex,
        stateActiveRoundIndex: state.activeRoundIndex,
        advanceIds: [...(group?.advanceIds || [])],
        selectedClass: !!freshButton?.classList.contains("selected"),
        selectedBackground: freshStyle?.backgroundColor || "",
        selectedBorder: freshStyle?.borderTopColor || "",
        selectedShadow: freshStyle?.boxShadow || "",
        freshText: String(freshButton?.innerText || freshButton?.textContent || "").replace(/\s+/g, " ").trim(),
        storedSelected: (() => {
          try {
            const stored = JSON.parse(localStorage.getItem("mini4wdTournamentLiveState") || "{}");
            return (stored.qualifierRounds?.[1]?.stages?.[0]?.groups || [])
              .some(storedGroup => (storedGroup.advanceIds || []).includes(player?.id));
          } catch (error) {
            return false;
          }
        })()
      }
    };
  });
  const pointFinalConfirmedDock = await page.evaluate(async () => {
    state.inputText = ["A/QA", "B/QA", "C/QA", "D/QA", "E/QA", "F/QA"].join("\n");
    const parsed = parseParticipants();
    const pointFinalists = parsed.slice(0, 3).map((player, index) => ({ ...player, lane: index + 1 }));
    state.settings.matchMode = "points3";
    state.settings.laneCount = 3;
    state.settings.excludeFinalists = true;
    state.tournament.status = "running";
    state.tournament.name = "QA Point Final Confirmed Dock";
    state.tournament.venue = "QA Venue";
    state.finalRace = null;
    state.qualifierRounds = [0, 1, 2].map(index => ({
      id: `qa-point-confirmed-dock-${index + 1}`,
      index: index + 1,
      title: `${index + 1}차 라운드`,
      finalist: null,
      stagePlan: [],
      stages: []
    }));
    state.qualifierRounds[0].stages = [{
      id: "qa-point-confirmed-dock-stage",
      name: "포인트 상위 결정전",
      type: "pointFinal",
      pointFinalRule: "top-score",
      groups: [{ id: "qa-point-confirmed-dock-group", name: "1조", slots: pointFinalists, advanceIds: [pointFinalists[0].id] }]
    }];
    activeRoundIndex = 0;
    state.activeRoundIndex = 0;
    state.broadcast = { mode: "stage", roundIndex: 0, stageIndex: 0 };
    renderOperator();
    const dockBefore = document.querySelector(".operator-mobile-dock-v233 > button");
    const confirmButton = [...document.querySelectorAll("button")]
      .find(button => String(button.getAttribute("onclick") || "").includes("confirmRoundFinalist(0)") && button.getBoundingClientRect().width > 0);
    const before = {
      dockText: String(dockBefore?.innerText || dockBefore?.textContent || "").replace(/\s+/g, " ").trim(),
      dockOnClick: String(dockBefore?.getAttribute("onclick") || ""),
      confirmText: String(confirmButton?.innerText || confirmButton?.textContent || "").replace(/\s+/g, " ").trim(),
      confirmOnClick: String(confirmButton?.getAttribute("onclick") || "")
    };
    if (confirmButton) confirmButton.click();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const dockAfter = document.querySelector(".operator-mobile-dock-v233 > button");
    const rect = dockAfter?.getBoundingClientRect();
    let textOverflow = false;
    try {
      const range = document.createRange();
      range.selectNodeContents(dockAfter);
      const textRects = [...range.getClientRects()].filter(item => item.width > 0 && item.height > 0);
      if (rect && textRects.length) {
        textOverflow = Math.min(...textRects.map(item => item.left)) < rect.left - 1
          || Math.max(...textRects.map(item => item.right)) > rect.right + 1;
      }
      range.detach();
    } catch (error) {}
    return {
      before,
      after: {
        activeRoundIndex,
        stateActiveRoundIndex: state.activeRoundIndex,
        finalist: state.qualifierRounds[0].finalist?.id || "",
        nextStageCount: state.qualifierRounds[1].stages.length,
        dockText: String(dockAfter?.innerText || dockAfter?.textContent || "").replace(/\s+/g, " ").trim(),
        dockOnClick: String(dockAfter?.getAttribute("onclick") || ""),
        dockWidth: rect ? Math.round(rect.width) : 0,
        textOverflow
      }
    };
  });
  const pointFinalReadyDockClick = await page.evaluate(async () => {
    state.inputText = ["A/QA", "B/QA", "C/QA", "D/QA", "E/QA", "F/QA"].join("\n");
    const parsed = parseParticipants();
    const pointFinalists = parsed.slice(0, 3).map((player, index) => ({ ...player, lane: index + 1 }));
    state.settings.matchMode = "points3";
    state.settings.laneCount = 3;
    state.settings.excludeFinalists = true;
    state.tournament.status = "running";
    state.tournament.name = "QA Point Final Ready Dock";
    state.tournament.venue = "QA Venue";
    state.finalRace = null;
    state.qualifierRounds = [0, 1, 2].map(index => ({
      id: `qa-point-ready-dock-${index + 1}`,
      index: index + 1,
      title: `${index + 1}차 라운드`,
      finalist: null,
      stagePlan: [],
      stages: []
    }));
    state.qualifierRounds[0].finalist = pointFinalists[0];
    state.qualifierRounds[0].stages = [{
      id: "qa-point-ready-dock-stage",
      name: "포인트 상위 결정전",
      type: "pointFinal",
      pointFinalRule: "top-score",
      groups: [{ id: "qa-point-ready-dock-group", name: "1조", slots: pointFinalists, advanceIds: [pointFinalists[0].id] }]
    }];
    activeRoundIndex = 0;
    state.activeRoundIndex = 0;
    state.broadcast = { mode: "stage", roundIndex: 0, stageIndex: 0 };
    renderOperator();
    const dockBefore = document.querySelector(".operator-mobile-dock-v233 > button");
    const before = {
      dockText: String(dockBefore?.innerText || dockBefore?.textContent || "").replace(/\s+/g, " ").trim(),
      dockOnClick: String(dockBefore?.getAttribute("onclick") || "")
    };
    if (dockBefore) dockBefore.click();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const dockAfter = document.querySelector(".operator-mobile-dock-v233 > button");
    return {
      before,
      after: {
        activeRoundIndex,
        stateActiveRoundIndex: state.activeRoundIndex,
        nextStageCount: state.qualifierRounds[1].stages.length,
        dockText: String(dockAfter?.innerText || dockAfter?.textContent || "").replace(/\s+/g, " ").trim(),
        broadcastRoundIndex: state.broadcast?.roundIndex
      }
    };
  });
  const pointFinalNoFinalistV275 = await page.evaluate(async () => {
    state.inputText = ["NF A/QA", "NF B/QA", "NF C/QA", "NF D/QA", "NF E/QA", "NF F/QA"].join("\n");
    const parsed = parseParticipants();
    const pointFinalists = parsed.slice(0, 3).map((player, index) => ({ ...player, lane: index + 1 }));
    state.settings.matchMode = "points3";
    state.settings.laneCount = 3;
    state.settings.excludeFinalists = true;
    state.tournament.status = "running";
    state.tournament.name = "QA Point Final No Finalist";
    state.tournament.venue = "QA Venue";
    state.tournament.withdrawnPlayerIds = pointFinalists.map(player => player.id);
    state.finalRace = null;
    state.qualifierRounds = [0, 1, 2].map(index => ({
      id: `qa-point-no-finalist-${index + 1}`,
      index: index + 1,
      title: `${index + 1}차 라운드`,
      finalist: null,
      noFinalist: false,
      finalistStatus: "",
      stagePlan: [],
      stages: []
    }));
    state.qualifierRounds[0].stages = [{
      id: "qa-point-no-finalist-stage",
      name: "포인트 상위 결정전",
      type: "pointFinal",
      pointFinalRule: "top-score",
      groups: [{ id: "qa-point-no-finalist-group", name: "1조", slots: pointFinalists, advanceIds: [pointFinalists[0].id] }]
    }];
    activeRoundIndex = 0;
    state.activeRoundIndex = 0;
    state.broadcast = { mode: "stage", roundIndex: 0, stageIndex: 0 };
    renderOperator();
    const dockBefore = document.querySelector(".operator-mobile-dock-v233 > button");
    const noFinalistButton = [...document.querySelectorAll("button")]
      .find(button => String(button.getAttribute("onclick") || "").includes("confirmNoFinalistV275(0)") && button.getBoundingClientRect().width > 0);
    const before = {
      dockText: String(dockBefore?.innerText || dockBefore?.textContent || "").replace(/\s+/g, " ").trim(),
      dockOnClick: String(dockBefore?.getAttribute("onclick") || ""),
      noFinalistText: String(noFinalistButton?.innerText || noFinalistButton?.textContent || "").replace(/\s+/g, " ").trim(),
      noFinalistOnClick: String(noFinalistButton?.getAttribute("onclick") || "")
    };
    if (dockBefore) dockBefore.click();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const nextPlayers = (state.qualifierRounds[1].stages[0]?.groups || [])
      .flatMap(group => group.slots || [])
      .filter(player => !player.isEmptyLane)
      .map(player => player.id);
    return {
      before,
      after: {
        roundNoFinalist: !!state.qualifierRounds[0].noFinalist,
        finalist: state.qualifierRounds[0].finalist?.id || "",
        activeRoundIndex,
        stateActiveRoundIndex: state.activeRoundIndex,
        broadcastRoundIndex: state.broadcast?.roundIndex,
        nextStageCount: state.qualifierRounds[1].stages.length,
        nextPlayers,
        withdrawnIds: state.tournament.withdrawnPlayerIds.slice(),
        roundStatus: getRoundStatus(state.qualifierRounds[0])
      }
    };
  });
  const finalRaceNoFinalistV275 = await page.evaluate(() => {
    state.inputText = ["F A/QA", "F B/QA", "F C/QA", "F D/QA"].join("\n");
    const parsed = parseParticipants();
    state.settings.matchMode = "points3";
    state.settings.laneCount = 5;
    state.tournament.status = "running";
    state.tournament.name = "QA Partial Final";
    state.tournament.venue = "QA Venue";
    state.finalRace = null;
    state.qualifierRounds = [0, 1, 2].map(index => ({
      id: `qa-partial-final-${index + 1}`,
      index: index + 1,
      title: `${index + 1}차 라운드`,
      finalist: null,
      noFinalist: false,
      finalistStatus: "",
      stagePlan: [],
      stages: []
    }));
    state.qualifierRounds[0].finalist = parsed[0];
    state.qualifierRounds[1].noFinalist = true;
    state.qualifierRounds[1].finalistStatus = "none";
    state.qualifierRounds[2].finalist = parsed[1];
    activeRoundIndex = 2;
    state.activeRoundIndex = 2;
    renderOperator();
    createFinalRace();
    const groups = getFinalGroups();
    const actualFinalists = groups.flatMap(group => group.slots || []).filter(player => !player.isEmptyLane);
    const twoFinalists = {
      finalExists: !!state.finalRace,
      groupSize: state.finalRace?.groupSize || 0,
      settingLaneCount: state.settings.laneCount,
      actualFinalistCount: actualFinalists.length,
      finalistIds: actualFinalists.map(player => player.id)
    };
    state.finalRace = null;
    state.qualifierRounds.forEach(round => {
      round.finalist = null;
      round.noFinalist = true;
      round.finalistStatus = "none";
    });
    renderOperator();
    createFinalRace();
    const unavailableError = String(document.getElementById("error")?.textContent || "");
    return {
      twoFinalists,
      zeroFinalists: {
        finalExists: !!state.finalRace,
        error: unavailableError,
        dockText: String(document.querySelector(".operator-mobile-dock-v233 > button")?.innerText || "").replace(/\s+/g, " ").trim()
      }
    };
  });
  const crowNoFinalistV275 = await page.evaluate(() => {
    state.inputText = ["C A/QA", "C B/QA", "C C/QA", "C D/QA", "C E/QA", "C F/QA", "C G/QA", "C H/QA", "C I/QA"].join("\n");
    const parsed = parseParticipants();
    state.settings.matchMode = "crow";
    state.settings.laneCount = 3;
    state.tournament.status = "running";
    state.tournament.name = "QA Crow No Finalist";
    state.tournament.venue = "QA Venue";
    state.finalRace = null;
    state.qualifierRounds = [0, 1, 2].map(index => ({
      id: `qa-crow-no-finalist-${index + 1}`,
      index: index + 1,
      title: `${index + 1}차 라운드`,
      finalist: null,
      crowFinalists: [],
      noFinalist: false,
      finalistStatus: "",
      stagePlan: [],
      stages: []
    }));
    [0, 1].forEach(roundIndex => {
      const crowFinalists = parsed.slice(roundIndex * 3, roundIndex * 3 + 3).map((player, index) => ({
        ...player,
        crowRank: index + 1,
        sourceRoundIndex: roundIndex + 1
      }));
      state.qualifierRounds[roundIndex].crowFinalists = crowFinalists;
      state.qualifierRounds[roundIndex].finalist = crowFinalists[0];
    });
    state.qualifierRounds[2].noFinalist = true;
    state.qualifierRounds[2].finalistStatus = "none";
    state.qualifierRounds[2].noFinalistReason = "all-withdrawn";
    activeRoundIndex = 2;
    state.activeRoundIndex = 2;
    renderOperator();
    const dockBefore = document.querySelector(".operator-mobile-dock-v233 > button");
    const before = {
      dockText: String(dockBefore?.innerText || dockBefore?.textContent || "").replace(/\s+/g, " ").trim(),
      dockOnClick: String(dockBefore?.getAttribute("onclick") || "")
    };
    createFinalRace();
    const error = String(document.getElementById("error")?.textContent || "");
    return {
      before,
      after: {
        finalExists: !!state.finalRace,
        error,
        qualifiedCount: getCrowQualifiedCountV275(),
        allComplete: areCrowRoundsCompleteV275()
      }
    };
  });
  logs.push({ step: "point-final-next-round", info: { pointFinalNextRound } });
  logs.push({ step: "legacy-point-final-next-round", info: { legacyPointFinalNextRound } });
  logs.push({ step: "point-final-round-two-advance", info: { pointFinalRoundTwoAdvance } });
  logs.push({ step: "point-final-confirmed-dock", info: { pointFinalConfirmedDock } });
  logs.push({ step: "point-final-ready-dock-click", info: { pointFinalReadyDockClick } });
  logs.push({ step: "point-final-no-finalist-v275", info: { pointFinalNoFinalistV275 } });
  logs.push({ step: "final-race-no-finalist-v275", info: { finalRaceNoFinalistV275 } });
  logs.push({ step: "crow-no-finalist-v275", info: { crowNoFinalistV275 } });
  if (!pointFinalNextRound.before.onClick.includes("goToNextRoundAfterFinalist(0)")) {
    failures.push(`point final next-round primary missing ${JSON.stringify(pointFinalNextRound)}`);
  }
  if (!pointFinalNextRound.after.finalist || pointFinalNextRound.after.activeRoundIndex !== 1 || pointFinalNextRound.after.stateActiveRoundIndex !== 1 || pointFinalNextRound.after.broadcastRoundIndex !== 1 || pointFinalNextRound.after.nextStageCount < 1) {
    failures.push(`point final next-round button did not confirm and advance ${JSON.stringify(pointFinalNextRound)}`);
  }
  if (pointFinalNextRound.after.nextStagePlayerIds.includes(pointFinalNextRound.after.finalist)) {
    failures.push(`point final next-round did not exclude finalist ${JSON.stringify(pointFinalNextRound)}`);
  }
  if (legacyPointFinalNextRound.before.stageType || !legacyPointFinalNextRound.before.onClick.includes("goToNextRoundAfterFinalist(0)") || legacyPointFinalNextRound.before.buttonText !== "진출 확정") {
    failures.push(`legacy point final primary did not normalize to confirm-and-next ${JSON.stringify(legacyPointFinalNextRound)}`);
  }
  if (!legacyPointFinalNextRound.after.finalist || legacyPointFinalNextRound.after.activeRoundIndex !== 1 || legacyPointFinalNextRound.after.stateActiveRoundIndex !== 1 || legacyPointFinalNextRound.after.broadcastRoundIndex !== 1 || legacyPointFinalNextRound.after.nextStageCount < 1 || legacyPointFinalNextRound.after.selectedResult !== "최종결승진출") {
    failures.push(`legacy point final next-round did not confirm as finalist and advance ${JSON.stringify(legacyPointFinalNextRound)}`);
  }
  if (legacyPointFinalNextRound.after.nextStagePlayerIds.includes(legacyPointFinalNextRound.after.finalist)) {
    failures.push(`legacy point final next-round did not exclude finalist ${JSON.stringify(legacyPointFinalNextRound)}`);
  }
  if (pointFinalConfirmedDock.before.dockText !== "진출 확정" || !pointFinalConfirmedDock.before.confirmOnClick.includes("confirmRoundFinalist(0)")) {
    failures.push(`point final confirm path setup mismatch ${JSON.stringify(pointFinalConfirmedDock)}`);
  }
  if (!pointFinalConfirmedDock.after.finalist || pointFinalConfirmedDock.after.activeRoundIndex !== 1 || pointFinalConfirmedDock.after.stateActiveRoundIndex !== 1 || pointFinalConfirmedDock.after.nextStageCount < 1 || pointFinalConfirmedDock.after.textOverflow) {
    failures.push(`point final confirm path did not advance cleanly ${JSON.stringify(pointFinalConfirmedDock)}`);
  }
  if (pointFinalReadyDockClick.before.dockText !== "다음 라운드" || !pointFinalReadyDockClick.before.dockOnClick.includes("goToNextRoundAfterFinalist(0)")) {
    failures.push(`point final ready dock label/click mismatch ${JSON.stringify(pointFinalReadyDockClick)}`);
  }
  if (pointFinalReadyDockClick.after.activeRoundIndex !== 1 || pointFinalReadyDockClick.after.stateActiveRoundIndex !== 1 || pointFinalReadyDockClick.after.nextStageCount < 1 || pointFinalReadyDockClick.after.broadcastRoundIndex !== 1) {
    failures.push(`point final ready dock click did not advance ${JSON.stringify(pointFinalReadyDockClick)}`);
  }
  if (!pointFinalNoFinalistV275.before.dockOnClick.includes("confirmNoFinalistV275(0") || !pointFinalNoFinalistV275.before.noFinalistOnClick.includes("confirmNoFinalistV275(0")) {
    failures.push(`point final no-finalist controls missing ${JSON.stringify(pointFinalNoFinalistV275)}`);
  }
  if (!pointFinalNoFinalistV275.after.roundNoFinalist || pointFinalNoFinalistV275.after.finalist || pointFinalNoFinalistV275.after.activeRoundIndex !== 1 || pointFinalNoFinalistV275.after.nextStageCount < 1) {
    failures.push(`point final no-finalist did not complete and advance ${JSON.stringify(pointFinalNoFinalistV275)}`);
  }
  if (pointFinalNoFinalistV275.after.nextPlayers.some(id => pointFinalNoFinalistV275.after.withdrawnIds.includes(id))) {
    failures.push(`point final no-finalist next round kept withdrawn players ${JSON.stringify(pointFinalNoFinalistV275)}`);
  }
  if (!finalRaceNoFinalistV275.twoFinalists.finalExists || finalRaceNoFinalistV275.twoFinalists.groupSize !== 2 || finalRaceNoFinalistV275.twoFinalists.settingLaneCount !== 5 || finalRaceNoFinalistV275.twoFinalists.actualFinalistCount !== 2) {
    failures.push(`partial final race creation failed ${JSON.stringify(finalRaceNoFinalistV275)}`);
  }
  if (finalRaceNoFinalistV275.zeroFinalists.finalExists || !finalRaceNoFinalistV275.zeroFinalists.error.includes("최종 결승 진출자가 없습니다") || finalRaceNoFinalistV275.zeroFinalists.dockText !== "결승 미성립") {
    failures.push(`zero-finalist unavailable state failed ${JSON.stringify(finalRaceNoFinalistV275)}`);
  }
  if (crowNoFinalistV275.before.dockText !== "9강 미성립" || !crowNoFinalistV275.before.dockOnClick.includes("showCrowSemiUnavailableV275")) {
    failures.push(`crow no-finalist dock unavailable state failed ${JSON.stringify(crowNoFinalistV275)}`);
  }
  if (crowNoFinalistV275.after.finalExists || crowNoFinalistV275.after.qualifiedCount !== 6 || !crowNoFinalistV275.after.allComplete || !crowNoFinalistV275.after.error.includes("9강 준결 진출자가 6명")) {
    failures.push(`crow no-finalist unavailable action failed ${JSON.stringify(crowNoFinalistV275)}`);
  }
  const pointFinalRoundTwoSelectedVisual = pointFinalRoundTwoAdvance.after.selectedBackground
    && pointFinalRoundTwoAdvance.after.selectedBackground !== "rgb(255, 255, 255)";
  if (!pointFinalRoundTwoAdvance.before.playerId || !pointFinalRoundTwoAdvance.before.onClick.includes("toggleAdvance(1, 0") || !pointFinalRoundTwoAdvance.after.advanceIds.includes(pointFinalRoundTwoAdvance.before.playerId) || !pointFinalRoundTwoAdvance.after.selectedClass || !pointFinalRoundTwoSelectedVisual) {
    failures.push(`point final round-two advance click did not select winner ${JSON.stringify(pointFinalRoundTwoAdvance)}`);
  }

  const finalistRows = await page.evaluate(() => {
    const park = { id: "qa-park", name: "박태진", team: "Brilliant", lane: 1 };
    const rival = id => ({ id, name: `상대${id}`, team: "QA", lane: 2 });
    state.tournament.name = "QA Result Rows";
    state.tournament.venue = "QA Venue";
    state.tournament.raceClass = "오픈";
    state.qualifierRounds[2] = {
      id: "qa-round-3",
      index: 2,
      title: "3차 라운드",
      finalist: { id: park.id, name: park.name, team: park.team },
      stagePlan: [],
      stages: [
        {
          id: "qa-stage-3-semi-a",
          name: "준결승",
          type: "normal",
          groups: [{ id: "qa-group-3", name: "3조", slots: [{ ...park, lane: 2 }, { ...rival("A"), lane: 3 }], advanceIds: [park.id] }]
        },
        {
          id: "qa-stage-3-semi-b",
          name: "준결승",
          type: "normal",
          groups: [{ id: "qa-group-1", name: "1조", slots: [{ ...rival("B"), lane: 1 }, { ...park, lane: 3 }], advanceIds: [park.id] }]
        },
        {
          id: "qa-stage-3-final",
          name: "라운드 결승",
          type: "normal",
          groups: [{ id: "qa-group-final", name: "1조", slots: [{ ...rival("C"), lane: 1 }, { ...rival("D"), lane: 2 }, { ...park, lane: 3 }], advanceIds: [park.id] }]
        }
      ]
    };
    return getStageResultRows()
      .filter(row => row.차수 === "3차 라운드" && row.선수명 === "박태진")
      .map(row => ({ step: row.단계, group: row.조, result: row.결과 }));
  });
  const finalistResults = finalistRows.map(row => row.result);
  if (JSON.stringify(finalistResults) !== JSON.stringify(["진출", "진출", "최종결승진출"])) {
    failures.push(`finalist row regression ${JSON.stringify(finalistRows)}`);
  }
}

module.exports = { checkOperatorFinals };
