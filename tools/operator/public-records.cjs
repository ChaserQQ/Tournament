"use strict";

async function checkPublicRecords(page, logs, failures) {
  const publicPayloadPrivacy = await page.evaluate(() => {
    const rawIdA = "player-phone-01012345678";
    const rawIdB = "player-phone-01087654321";
    const playerA = {
      id: rawIdA,
      name: "REAL_NAME_SECRET_A",
      nickname: "Alpha",
      team: "QA",
      lane: 1,
      realName: "REAL_NAME_SECRET_A",
      contact: "CONTACT_SECRET_A",
      privatePlayerField: "PRIVATE_PLAYER_SECRET_A"
    };
    const playerB = {
      id: rawIdB,
      name: "REAL_NAME_SECRET_B",
      nickname: "Beta",
      team: "QB",
      lane: 2,
      realName: "REAL_NAME_SECRET_B",
      contact: "CONTACT_SECRET_B",
      privatePlayerField: "PRIVATE_PLAYER_SECRET_B"
    };
    const makeSensitiveGroup = (id, name) => ({
      id,
      name,
      slots: [playerA, playerB],
      advanceIds: [rawIdA],
      points: { [rawIdA]: 3, [rawIdB]: 0 },
      tiedScore: 3,
      realName: "GROUP_REAL_NAME_SECRET",
      contact: "GROUP_CONTACT_SECRET",
      privateGroupField: "PRIVATE_GROUP_SECRET"
    });
    const source = {
      inputText: "PRIVATE_INPUT_TEXT",
      privateTopLevelField: "PRIVATE_TOP_LEVEL_SECRET",
      settings: { laneCount: 3, matchMode: "points3", contact: "SETTINGS_CONTACT_SECRET" },
      tournament: {
        name: "Public DTO QA",
        venue: "QA Venue",
        venueId: "qa-venue",
        raceClass: "오픈",
        status: "running",
        realName: "TOURNAMENT_REAL_NAME_SECRET",
        contact: "TOURNAMENT_CONTACT_SECRET"
      },
      activeRoundIndex: 0,
      broadcast: { mode: "stage", roundIndex: 0, stageIndex: 0, privateBroadcastField: "PRIVATE_BROADCAST_SECRET" },
      qualifierRounds: [{
        id: "privacy-round",
        index: 1,
        title: "1차 라운드",
        stagePlan: ["포인트 결정전"],
        privateRoundField: "PRIVATE_ROUND_SECRET",
        finalist: { ...playerA },
        crowFinalists: [{ ...playerA, crowRank: 1 }],
        stages: [{
          id: "privacy-stage",
          qualifierIndex: 1,
          stageIndex: 1,
          name: "포인트 결정전",
          type: "pointFinal",
          pointOptions: [3, 2, 1, 0],
          pointFinalRule: "top-score",
          pointTreeStep: 2,
          pointTreeRanking: [
            { ...playerA, total: 3 },
            { ...playerB, total: 0 }
          ],
          pointFinalSource: [
            { ...playerA, total: 3 },
            { ...playerB, total: 0 }
          ],
          meta: { attempts: 4, score: 8, sameTeam: 1, groupSize: 2, privateMetaField: "PRIVATE_META_SECRET" },
          groups: [makeSensitiveGroup("privacy-stage-group", "예선 1조")],
          realName: "STAGE_REAL_NAME_SECRET",
          contact: "STAGE_CONTACT_SECRET",
          privateStageField: "PRIVATE_STAGE_SECRET"
        }]
      }],
      finalRace: {
        id: "privacy-final",
        name: "최종 결승",
        type: "pointFinal",
        groupSize: 2,
        group: makeSensitiveGroup("privacy-final-group", "FINAL"),
        realName: "FINAL_REAL_NAME_SECRET",
        contact: "FINAL_CONTACT_SECRET",
        privateFinalField: "PRIVATE_FINAL_SECRET"
      },
      updatedAt: 123456789
    };
    const payload = makePublicStatePayload(source);
    // makePublicStatePayload persists aliases on the private source. Clone that
    // persisted state, add a lexicographically earlier late racer, and verify
    // existing public IDs do not shift when the participant set grows.
    const rawIdC = "000-private-added-participant";
    const expandedSource = JSON.parse(JSON.stringify(source));
    const expandedGroup = expandedSource.qualifierRounds[0].stages[0].groups[0];
    expandedGroup.slots.push({
      id: rawIdC,
      name: "REAL_NAME_SECRET_C",
      nickname: "Gamma",
      team: "QC",
      lane: 3,
      contact: "CONTACT_SECRET_C"
    });
    expandedGroup.points[rawIdC] = 1;
    const expandedPayload = makePublicStatePayload(expandedSource);
    const json = JSON.stringify([payload, expandedPayload]);
    const stage = payload.qualifierRounds?.[0]?.stages?.[0];
    const stageGroup = stage?.groups?.[0];
    const finalGroup = payload.finalRace?.group;
    const alphaId = stageGroup?.slots?.find(player => player.name === "Alpha")?.id || "";
    const betaId = stageGroup?.slots?.find(player => player.name === "Beta")?.id || "";
    const expandedStageGroup = expandedPayload.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0];
    const expandedAlphaId = expandedStageGroup?.slots?.find(player => player.name === "Alpha")?.id || "";
    const expandedBetaId = expandedStageGroup?.slots?.find(player => player.name === "Beta")?.id || "";
    const expandedGammaId = expandedStageGroup?.slots?.find(player => player.name === "Gamma")?.id || "";
    const rankingIds = Object.fromEntries((stage?.pointTreeRanking || []).map(player => [player.name, player.id]));
    const sourceIds = Object.fromEntries((stage?.pointFinalSource || []).map(player => [player.name, player.id]));
    const h2hNames = Object.fromEntries((stageGroup?.slots || [])
      .filter(player => !player.isEmptyLane)
      .map(player => [player.name, (player.h2hMetrics || []).map(item => item.name)]));
    const forbiddenKeys = new Set([
      "contact", "realName", "privateTopLevelField", "privateBroadcastField", "privateRoundField",
      "privatePlayerField", "privateGroupField", "privateStageField", "privateMetaField", "privateFinalField",
      "publicParticipantAliases"
    ]);
    const forbiddenKeyPaths = [];
    const visit = (value, path = "payload") => {
      if (!value || typeof value !== "object") return;
      Object.entries(value).forEach(([key, child]) => {
        const childPath = `${path}.${key}`;
        if (forbiddenKeys.has(key)) forbiddenKeyPaths.push(childPath);
        visit(child, childPath);
      });
    };
    visit(payload);
    visit(expandedPayload, "expandedPayload");
    const forbiddenTokens = [
      rawIdA, rawIdB, rawIdC, "01012345678", "01087654321",
      "REAL_NAME_SECRET", "CONTACT_SECRET", "PRIVATE_", "PRIVATE_INPUT_TEXT"
    ];
    const leakedTokens = forbiddenTokens.filter(token => json.includes(token));
    const stagePointIdsConsistent = Boolean(
      alphaId && betaId && alphaId.startsWith("pub-") && betaId.startsWith("pub-") && alphaId !== betaId
      && stageGroup.advanceIds.length === 1 && stageGroup.advanceIds[0] === alphaId
      && stageGroup.points[alphaId] === 3 && stageGroup.points[betaId] === 0
      && rankingIds.Alpha === alphaId && rankingIds.Beta === betaId
      && sourceIds.Alpha === alphaId && sourceIds.Beta === betaId
    );
    const finalIdsConsistent = Boolean(
      finalGroup?.slots?.find(player => player.name === "Alpha")?.id === alphaId
      && finalGroup?.slots?.find(player => player.name === "Beta")?.id === betaId
      && finalGroup?.advanceIds?.[0] === alphaId
      && finalGroup?.points?.[alphaId] === 3
      && finalGroup?.points?.[betaId] === 0
    );
    const h2hNamesSanitized = h2hNames.Alpha?.join("|") === "Beta" && h2hNames.Beta?.join("|") === "Alpha";
    const participantSetChangeIdsStable = Boolean(
      expandedAlphaId === alphaId
      && expandedBetaId === betaId
      && expandedGammaId.startsWith("pub-")
      && expandedGammaId !== alphaId
      && expandedGammaId !== betaId
    );
    const allowlistPreserved = Boolean(
      stage?.id === "privacy-stage"
      && stage?.qualifierIndex === 1
      && stage?.stageIndex === 1
      && stage?.type === "pointFinal"
      && stage?.pointFinalRule === "top-score"
      && stage?.pointTreeStep === 2
      && stage?.meta?.attempts === 4
      && stageGroup?.tiedScore === 3
      && payload.finalRace?.id === "privacy-final"
      && payload.finalRace?.groupSize === 2
    );
    return {
      forbiddenKeyPaths,
      leakedTokens,
      stagePointIdsConsistent,
      finalIdsConsistent,
      h2hNamesSanitized,
      participantSetChangeIdsStable,
      allowlistPreserved,
      alphaId,
      betaId,
      h2hNames,
      stageKeys: Object.keys(stage || {}),
      groupKeys: Object.keys(stageGroup || {}),
      finalRaceKeys: Object.keys(payload.finalRace || {})
    };
  });
  logs.push({ step: "public-payload-privacy", info: { publicPayloadPrivacy } });
  if (publicPayloadPrivacy.forbiddenKeyPaths.length || publicPayloadPrivacy.leakedTokens.length) {
    failures.push(`public payload leaked private fields ${JSON.stringify(publicPayloadPrivacy)}`);
  }
  if (!publicPayloadPrivacy.stagePointIdsConsistent || !publicPayloadPrivacy.finalIdsConsistent || !publicPayloadPrivacy.h2hNamesSanitized || !publicPayloadPrivacy.participantSetChangeIdsStable || !publicPayloadPrivacy.allowlistPreserved) {
    failures.push(`public payload id mapping or allowlist regression ${JSON.stringify(publicPayloadPrivacy)}`);
  }
}

module.exports = { checkPublicRecords };
