"use strict";

async function checkAutoClose(page, logs, failures) {
  const remoteAutoClosePrivacyV278 = await page.evaluate(async () => {
    const staleId = "qa-stale-private-v278";
    const refreshedId = "qa-refreshed-before-close-v278";
    const legacyId = "qa-legacy-flat-close-v278";
    const rollbackId = "qa-public-close-reject-v278";
    const freshnessId = "qa-public-freshness-reject-v278";
    const doubleFailureId = "qa-public-and-rollback-reject-v278";
    const parentFreshId = "qa-parent-timestamp-fresh-v278";
    const concurrentId = "qa-concurrent-publisher-lease-v278";
    const finalizeFailureId = "qa-finalize-marker-reject-v278";
    const divergentFinishId = "qa-divergent-terminal-finish-v278";
    const divergentAutoId = "qa-divergent-terminal-auto-v278";
    const finishConflictId = "qa-finish-pending-newer-running-v278";
    const competingActiveId = "qa-competing-active-v278";
    const supersededFinishId = "qa-superseded-finish-v278";
    const supersededAutoId = "qa-superseded-auto-close-v278";
    const generationConflictId = "qa-generation-conflict-v278";
    const registryReleaseRaceId = "qa-registry-release-race-v278";
    const cleanupRaceOldId = "qa-cleanup-race-old-v278";
    const cleanupRaceNewId = "qa-cleanup-race-new-v278";
    const twoPhaseId = "qa-private-public-compensation-v278";
    const twoPhaseRaceId = "qa-private-public-cas-race-v278";
    const futurePublisherAutoId = "qa-future-publisher-auto-close-v279";
    const strictNumericAutoId = "qa-strict-numeric-auto-close-v279";
    const staleAt = Date.now() - (61 * 60 * 1000);
    const makePrivateState = (id, updatedAt) => {
      const next = makeInitialState(3);
      next.remoteWriteProtocolV279 = 279;
      const rawPlayerId = `${id}-phone-01012345678`;
      const secondRawPlayerId = `${id}-phone-01087654321`;
      next.inputText = `PRIVATE_STALE_INPUT_${id}`;
      next.settings = { ...next.settings, laneCount: 3, matchMode: "basic" };
      next.tournament = {
        ...next.tournament,
        remoteWriteProtocolV279: 279,
        name: `Auto close ${id}`,
        venue: "QA Venue",
        venueId: "qa-venue",
        raceClass: "오픈",
        status: "running",
        liveId: id,
        liveSignature: `${id}-signature`,
        lockedParticipants: `PRIVATE_LOCKED_PARTICIPANTS_${id}`,
        privateTournamentField: `PRIVATE_TOURNAMENT_${id}`
      };
      next.broadcast = { mode: "stage", roundIndex: 0, stageIndex: 0 };
      next.qualifierRounds = [{
        id: `${id}-round`,
        index: 1,
        title: "1차 라운드",
        stagePlan: ["예선"],
        stages: [{
          id: `${id}-stage`,
          qualifierIndex: 1,
          stageIndex: 1,
          name: "예선",
          groups: [{
            id: `${id}-group`,
            name: "예선 1조",
            slots: [{
              id: rawPlayerId,
              name: `REAL_NAME_SECRET_${id}`,
              nickname: `Public ${id}`,
              team: "QA",
              lane: 1,
              realName: `REAL_NAME_FIELD_${id}`,
              contact: `CONTACT_SECRET_${id}`,
              privatePlayerField: `PRIVATE_PLAYER_${id}`
            }, {
              id: secondRawPlayerId,
              name: `SECOND_REAL_SECRET_${id}`,
              nickname: `Second ${id}`,
              team: "QB",
              lane: 2,
              realName: `SECOND_REAL_FIELD_${id}`,
              contact: `SECOND_CONTACT_SECRET_${id}`,
              privatePlayerField: `SECOND_PRIVATE_PLAYER_${id}`
            }],
            advanceIds: [rawPlayerId],
            points: {}
          }]
        }],
        finalist: null,
        crowFinalists: []
      }];
      next.updatedAt = updatedAt;
      return next;
    };

    const store = window.__qaFirebaseStore;
    const activeRegistryBackup = store.activeTournaments?.["qa-venue"]
      ? JSON.parse(JSON.stringify(store.activeTournaments["qa-venue"]))
      : undefined;
    const privateHistoryBackup = store.privateResultLogs?.["qa-venue"]
      ? JSON.parse(JSON.stringify(store.privateResultLogs["qa-venue"]))
      : undefined;
    const publicHistoryBackup = JSON.parse(JSON.stringify(store.publicHistory || {}));
    const serverInfoBackup = store[".info"] === undefined ? undefined : JSON.parse(JSON.stringify(store[".info"]));
    const serverClock = window.__mini4wdFirebaseServerClockV279;
    const serverClockOffsetBackup = Number(serverClock?.offset?.() || 0);
    const publisherOriginalDateNow = Date.now;
    store.tournaments[staleId] = { state: makePrivateState(staleId, staleAt), updatedAt: staleAt };
    store.tournaments[refreshedId] = { state: makePrivateState(refreshedId, staleAt + 1000), updatedAt: staleAt + 1000 };
    store.tournaments[legacyId] = makePrivateState(legacyId, staleAt + 500);
    store.tournaments[legacyId].tournament.venue = "";
    store.tournaments[legacyId].tournament.venueName = "Legacy QA Venue";
    store.tournaments[parentFreshId] = { state: makePrivateState(parentFreshId, staleAt + 600), updatedAt: Date.now() };
    window.__qaBeforeFirebaseTransaction = path => {
      if (path !== `tournaments/${refreshedId}`) return;
      const freshAt = Date.now();
      store.tournaments[refreshedId].state.updatedAt = freshAt;
      store.tournaments[refreshedId].updatedAt = freshAt;
    };

    try {
      await window.requestActiveTournamentListV135();
      const privateClosed = store.tournaments?.[staleId]?.state;
      const publicClosed = store.publicLive?.[staleId];
      const legacyClosed = store.tournaments?.[legacyId]?.state;
      const publicLegacy = store.publicLive?.[legacyId];
      const parentFreshState = store.tournaments?.[parentFreshId]?.state;
      const publicJson = JSON.stringify([publicClosed || {}, publicLegacy || {}]);
      const forbiddenKeys = new Set(["inputText", "lockedParticipants", "realName", "contact", "privateTournamentField", "privatePlayerField"]);
      const forbiddenKeyPaths = [];
      const visit = (value, path = "publicLive") => {
        if (!value || typeof value !== "object") return;
        Object.entries(value).forEach(([key, child]) => {
          const childPath = `${path}.${key}`;
          if (forbiddenKeys.has(key)) forbiddenKeyPaths.push(childPath);
          visit(child, childPath);
        });
      };
      visit(publicClosed);
      visit(publicLegacy, "publicLiveLegacy");
      const leakedTokens = [
        "PRIVATE_STALE_INPUT_", "PRIVATE_LOCKED_PARTICIPANTS_", "REAL_NAME_SECRET_",
        "REAL_NAME_FIELD_", "CONTACT_SECRET_", "PRIVATE_TOURNAMENT_", "PRIVATE_PLAYER_", "01012345678", "01087654321"
      ].filter(token => publicJson.includes(token));
      const requiredEnvelopePreserved = Boolean(
        publicClosed?.id === staleId
        && publicClosed?.status === "finished"
        && publicClosed?.live === false
        && publicClosed?.venueId === "qa-venue"
        && publicClosed?.venueName === "QA Venue"
        && publicClosed?.tournamentName === `Auto close ${staleId}`
        && publicClosed?.raceClass === "오픈"
        && publicClosed?.state?.tournament?.status === "finished"
        && Number(publicClosed?.updatedAt) > staleAt
      );
      const privateStatePreserved = Boolean(
        privateClosed?.tournament?.status === "finished"
        && privateClosed?.tournament?.autoClosePublishPending === false
        && privateClosed?.inputText === `PRIVATE_LOCKED_PARTICIPANTS_${staleId}`
        && privateClosed?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0]?.slots?.[0]?.contact === `CONTACT_SECRET_${staleId}`
      );
      const autoCloseHistoryPublished = Boolean(
        store.privateResultLogs?.["qa-venue"]?.[staleId]?.id === staleId
        && store.privateResultLogs?.["qa-venue"]?.[staleId]?.sourceTournamentId === staleId
        && store.publicHistory?.[staleId]?.id === staleId
        && store.publicHistory?.[staleId]?.sourceTournamentId === staleId
      );
      const refreshed = store.tournaments?.[refreshedId]?.state;
      const freshTournamentNotClosed = Boolean(
        refreshed?.tournament?.status === "running"
        && Number(refreshed?.updatedAt) > staleAt
        && !store.publicLive?.[refreshedId]
      );
      const legacyFlatRecordClosed = Boolean(
        legacyClosed?.tournament?.status === "finished"
        && publicLegacy?.id === legacyId
        && publicLegacy?.venueName === "Legacy QA Venue"
        && publicLegacy?.liveKeyLabel?.startsWith("Legacy QA Venue ·")
        && publicLegacy?.state?.tournament?.status === "finished"
        && !publicJson.includes(`CONTACT_SECRET_${legacyId}`)
      );
      const parentTimestampNotClosed = Boolean(
        parentFreshState?.tournament?.status === "running"
        && !store.publicLive?.[parentFreshId]
      );

      window.__qaBeforeFirebaseTransaction = null;
      store.tournaments[rollbackId] = { state: makePrivateState(rollbackId, staleAt + 750), updatedAt: staleAt + 750 };
      store.activeTournaments["qa-venue"] = { venueId: "qa-venue", tournamentId: rollbackId, status: "running", updatedAt: staleAt + 750 };
      window.__qaRejectFirebaseTransactionPaths = [`publicLive/${rollbackId}`];
      await window.requestActiveTournamentListV135();
      window.__qaRejectFirebaseTransactionPaths = [];
      const pendingAfterPublicFailure = Boolean(
        store.tournaments?.[rollbackId]?.state?.tournament?.status === "finished"
        && store.tournaments?.[rollbackId]?.state?.tournament?.autoClosePublishPending === true
        && !store.publicLive?.[rollbackId]
      );
      const pendingRegistryPreservedBeforeRepair = store.activeTournaments?.["qa-venue"]?.tournamentId === rollbackId;
      store.tournaments[rollbackId].state.tournament.autoClosePublisherAt = 0;
      await window.requestActiveTournamentListV135();
      const rollbackState = store.tournaments?.[rollbackId]?.state;
      const publicFailureStayedRetryable = Boolean(
        pendingAfterPublicFailure
        && rollbackState?.tournament?.status === "finished"
        && rollbackState?.tournament?.autoClosePublishPending === false
        && store.publicLive?.[rollbackId]?.status === "finished"
      );
      if (store.activeTournaments?.["qa-venue"]?.tournamentId === rollbackId) delete store.activeTournaments["qa-venue"];

      const newerPublicAt = Date.now() + 60000;
      const staleFreshnessState = makePrivateState(freshnessId, staleAt + 800);
      // Both clients started from the same durable private aliases. The newer
      // writer carries them forward while changing public slot order/progress.
      makePublicStatePayload(staleFreshnessState);
      staleFreshnessState.tournament.activeRegistryGeneration = "freshness-generation";
      const newerPublicSource = normalizeImportedState(JSON.parse(JSON.stringify(staleFreshnessState)));
      newerPublicSource.tournament.status = "running";
      newerPublicSource.updatedAt = newerPublicAt;
      const freshnessRawPlayerId = `${freshnessId}-phone-01012345678`;
      const freshnessSecondRawPlayerId = `${freshnessId}-phone-01087654321`;
      const newerFreshnessGroup = newerPublicSource.qualifierRounds[0].stages[0].groups[0];
      newerFreshnessGroup.points[freshnessRawPlayerId] = 7;
      newerFreshnessGroup.points[freshnessSecondRawPlayerId] = 2;
      newerFreshnessGroup.advanceIds = [freshnessSecondRawPlayerId];
      newerFreshnessGroup.slots.reverse();
      newerFreshnessGroup.slots[0].lane = 1;
      newerFreshnessGroup.slots[1].lane = 2;
      newerPublicSource.tournament.activeRegistryGeneration = "freshness-generation";
      store.tournaments[freshnessId] = { state: staleFreshnessState, updatedAt: staleAt + 800 };
      store.activeTournaments["qa-venue"] = { venueId: "qa-venue", tournamentId: freshnessId, registryGeneration: "freshness-generation", status: "running", updatedAt: staleAt + 800 };
      store.publicLive[freshnessId] = {
        id: freshnessId,
        registryGeneration: "freshness-generation",
        status: "running",
        live: true,
        updatedAt: newerPublicAt,
        state: makePublicStatePayload(newerPublicSource)
      };
      await window.requestActiveTournamentListV135();
      await window.requestActiveTournamentListV135();
      const freshnessState = store.tournaments?.[freshnessId]?.state;
      const freshnessRejectedAndRolledBack = Boolean(
        freshnessState?.tournament?.status === "running"
        && Number(freshnessState?.updatedAt) === newerPublicAt
        && store.publicLive?.[freshnessId]?.status === "running"
        && Number(store.publicLive?.[freshnessId]?.updatedAt) === newerPublicAt
      );
      const autoCloseRollbackRegistryRestored = store.activeTournaments?.["qa-venue"]?.tournamentId === freshnessId;
      const freshnessGroup = freshnessState?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0];
      const freshnessPlayer = freshnessGroup?.slots?.find(player => player?.id === freshnessRawPlayerId);
      const freshnessSecondPlayer = freshnessGroup?.slots?.find(player => player?.id === freshnessSecondRawPlayerId);
      const autoCloseRollbackMergedNewerProgress = Boolean(
        freshnessGroup?.points?.[freshnessRawPlayerId] === 7
        && freshnessGroup?.points?.[freshnessSecondRawPlayerId] === 2
        && freshnessGroup?.advanceIds?.[0] === freshnessSecondRawPlayerId
        && freshnessGroup?.slots?.[0]?.id === freshnessSecondRawPlayerId
        && freshnessPlayer?.id === freshnessRawPlayerId
        && freshnessPlayer?.lane === 2
        && freshnessPlayer?.contact === `CONTACT_SECRET_${freshnessId}`
        && freshnessSecondPlayer?.lane === 1
        && freshnessSecondPlayer?.contact === `SECOND_CONTACT_SECRET_${freshnessId}`
        && freshnessState?.tournament?.activeRegistryGeneration === "freshness-generation"
        && !Object.keys(freshnessGroup?.points || {}).some(id => id.startsWith("pub-"))
      );

      delete store.tournaments[rollbackId];
      delete store.publicLive[rollbackId];
      delete store.tournaments[freshnessId];
      delete store.publicLive[freshnessId];
      if (store.activeTournaments?.["qa-venue"]?.tournamentId === freshnessId) delete store.activeTournaments["qa-venue"];
      store.tournaments[doubleFailureId] = { state: makePrivateState(doubleFailureId, staleAt + 900), updatedAt: staleAt + 900 };
      window.__qaBeforeFirebaseTransaction = path => {
        if (path === `publicLive/${doubleFailureId}`) {
          window.__qaRejectFirebaseTransactionPaths = [`publicLive/${doubleFailureId}`, `tournaments/${doubleFailureId}`];
        }
      };
      await window.requestActiveTournamentListV135();
      const pendingAfterDoubleFailure = Boolean(
        store.tournaments?.[doubleFailureId]?.state?.tournament?.status === "finished"
        && store.tournaments?.[doubleFailureId]?.state?.tournament?.autoClosePublishPending === true
        && !store.publicLive?.[doubleFailureId]
      );
      window.__qaBeforeFirebaseTransaction = null;
      window.__qaRejectFirebaseTransactionPaths = [];
      store.tournaments[doubleFailureId].state.tournament.autoClosePublisherAt = 0;
      await window.requestActiveTournamentListV135();
      const repairedState = store.tournaments?.[doubleFailureId]?.state;
      const doubleFailureSelfHealed = Boolean(
        pendingAfterDoubleFailure
        && repairedState?.tournament?.status === "finished"
        && repairedState?.tournament?.autoClosePublishPending === false
        && store.publicLive?.[doubleFailureId]?.status === "finished"
        && store.publicLive?.[doubleFailureId]?.state?.tournament?.status === "finished"
      );

      delete store.tournaments[doubleFailureId];
      delete store.publicLive[doubleFailureId];
      store.tournaments[finalizeFailureId] = { state: makePrivateState(finalizeFailureId, staleAt + 925), updatedAt: staleAt + 925 };
      window.__qaBeforeFirebaseTransaction = path => {
        if (path === `publicLive/${finalizeFailureId}`) {
          window.__qaRejectFirebaseTransactionPaths = [`tournaments/${finalizeFailureId}`];
        }
      };
      await window.requestActiveTournamentListV135();
      const pendingAfterFinalizeFailure = Boolean(
        store.tournaments?.[finalizeFailureId]?.state?.tournament?.status === "finished"
        && store.tournaments?.[finalizeFailureId]?.state?.tournament?.autoClosePublishPending === true
        && store.publicLive?.[finalizeFailureId]?.status === "finished"
      );
      window.__qaBeforeFirebaseTransaction = null;
      window.__qaRejectFirebaseTransactionPaths = [];
      store.tournaments[finalizeFailureId].state.tournament.autoClosePublisherAt = 0;
      await window.requestActiveTournamentListV135();
      const finalizeFailureState = store.tournaments?.[finalizeFailureId]?.state;
      const finalizeFailureSelfHealed = Boolean(
        pendingAfterFinalizeFailure
        && finalizeFailureState?.tournament?.status === "finished"
        && finalizeFailureState?.tournament?.autoClosePublishPending === false
        && store.publicLive?.[finalizeFailureId]?.status === "finished"
      );

      delete store.tournaments[finalizeFailureId];
      delete store.publicLive[finalizeFailureId];
      store.tournaments[concurrentId] = { state: makePrivateState(concurrentId, staleAt + 950), updatedAt: staleAt + 950 };
      window.__qaFirebaseTransactionCounts[`publicLive/${concurrentId}`] = 0;
      await Promise.all([
        window.requestActiveTournamentListV135(),
        window.requestActiveTournamentListV135()
      ]);
      const concurrentState = store.tournaments?.[concurrentId]?.state;
      const concurrentPublisherLeaseHeld = Boolean(
        concurrentState?.tournament?.status === "finished"
        && concurrentState?.tournament?.autoClosePublishPending === false
        && store.publicLive?.[concurrentId]?.status === "finished"
        && Number(window.__qaFirebaseTransactionCounts[`publicLive/${concurrentId}`] || 0) === 1
      );

      const divergentFinishRecordId = `record-${divergentFinishId}`;
      const divergentFinishState = makePrivateState(divergentFinishId, staleAt + 960);
      divergentFinishState.tournament.status = "finished";
      divergentFinishState.tournament.activeRegistryGeneration = "divergent-finish-generation";
      divergentFinishState.tournament.endedAtISO = "2026-08-22T01:00:00.000Z";
      divergentFinishState.tournament.finishSyncPending = true;
      divergentFinishState.tournament.finishSyncTerminalUpdatedAt = staleAt + 960;
      divergentFinishState.tournament.finishSyncRecord = {
        id: divergentFinishRecordId,
        venueId: "qa-venue",
        tournamentName: "Divergent private finish"
      };
      store.tournaments[divergentFinishId] = { state: divergentFinishState, updatedAt: divergentFinishState.updatedAt };
      store.activeTournaments["qa-venue"] = {
        venueId: "qa-venue",
        tournamentId: divergentFinishId,
        registryGeneration: "divergent-finish-generation",
        status: "running",
        updatedAt: staleAt + 960
      };
      const divergentFinishPublicSource = normalizeImportedState(JSON.parse(JSON.stringify(divergentFinishState)));
      divergentFinishPublicSource.tournament.endedAtISO = "2026-08-22T01:00:01.000Z";
      divergentFinishPublicSource.tournament.finishSyncPending = false;
      divergentFinishPublicSource.updatedAt = staleAt + 961;
      store.publicLive[divergentFinishId] = makePublicLivePayload(divergentFinishPublicSource);
      await window.requestActiveTournamentListV135();
      await new Promise(resolve => setTimeout(resolve, 30));
      const divergentFinishRetired = store.tournaments?.[divergentFinishId]?.state;
      const divergentFinishStoppedRetrying = Boolean(
        divergentFinishRetired?.tournament?.status === "finished"
        && divergentFinishRetired?.tournament?.finishSyncPending === false
        && divergentFinishRetired?.tournament?.terminalSyncConflictV278?.reason === "divergent-terminal-public"
        && divergentFinishRetired?.tournament?.terminalSyncConflictV278?.publicAttemptId === "ended:2026-08-22T01:00:01.000Z"
        && store.publicLive?.[divergentFinishId]?.state?.tournament?.endedAtISO === "2026-08-22T01:00:01.000Z"
        && !store.privateResultLogs?.["qa-venue"]?.[divergentFinishRecordId]
        && !store.publicHistory?.[divergentFinishRecordId]
      );

      const divergentAutoRecordId = `record-${divergentAutoId}`;
      const divergentAutoState = makePrivateState(divergentAutoId, staleAt + 970);
      divergentAutoState.tournament.status = "finished";
      divergentAutoState.tournament.activeRegistryGeneration = "divergent-auto-generation";
      divergentAutoState.tournament.endedAtISO = "2026-08-22T02:00:00.000Z";
      divergentAutoState.tournament.autoClosed = true;
      divergentAutoState.tournament.autoCloseAttemptId = "divergent-auto-private-attempt";
      divergentAutoState.tournament.autoClosePublishPending = true;
      divergentAutoState.tournament.autoClosePreviousUpdatedAt = staleAt + 970;
      divergentAutoState.tournament.recordId = divergentAutoRecordId;
      store.tournaments[divergentAutoId] = { state: divergentAutoState, updatedAt: divergentAutoState.updatedAt };
      store.activeTournaments["qa-venue"] = {
        venueId: "qa-venue",
        tournamentId: divergentAutoId,
        registryGeneration: "divergent-auto-generation",
        status: "running",
        updatedAt: staleAt + 970
      };
      const divergentAutoPublicSource = normalizeImportedState(JSON.parse(JSON.stringify(divergentAutoState)));
      divergentAutoPublicSource.tournament.endedAtISO = "2026-08-22T02:00:01.000Z";
      divergentAutoPublicSource.tournament.autoClosePublishPending = false;
      divergentAutoPublicSource.updatedAt = staleAt + 971;
      store.publicLive[divergentAutoId] = makePublicLivePayload(divergentAutoPublicSource);
      await window.requestActiveTournamentListV135();
      await new Promise(resolve => setTimeout(resolve, 30));
      const divergentAutoRetired = store.tournaments?.[divergentAutoId]?.state;
      const divergentAutoStoppedRetrying = Boolean(
        divergentAutoRetired?.tournament?.status === "finished"
        && divergentAutoRetired?.tournament?.autoClosePublishPending === false
        && divergentAutoRetired?.tournament?.terminalSyncConflictV278?.reason === "divergent-terminal-public"
        && divergentAutoRetired?.tournament?.terminalSyncConflictV278?.publicAttemptId === "ended:2026-08-22T02:00:01.000Z"
        && store.publicLive?.[divergentAutoId]?.state?.tournament?.endedAtISO === "2026-08-22T02:00:01.000Z"
        && !store.privateResultLogs?.["qa-venue"]?.[divergentAutoRecordId]
        && !store.publicHistory?.[divergentAutoRecordId]
      );
      const divergentTerminalConflictsRetired = divergentFinishStoppedRetrying && divergentAutoStoppedRetrying;

      const finishConflictBaseState = makePrivateState(finishConflictId, staleAt + 975);
      makePublicStatePayload(finishConflictBaseState);
      const finishConflictState = normalizeImportedState(JSON.parse(JSON.stringify(finishConflictBaseState)));
      finishConflictState.tournament.status = "finished";
      finishConflictState.tournament.endedAtISO = new Date(staleAt + 975).toISOString();
      finishConflictState.tournament.finishSyncPending = true;
      finishConflictState.tournament.finishSyncPreviousUpdatedAt = staleAt + 975;
      finishConflictState.tournament.finishSyncPreviousEndedAtISO = "";
      finishConflictState.tournament.finishSyncPreviousEndedAtDisplay = "";
      finishConflictState.tournament.finishSyncPreviousLiveStopped = false;
      finishConflictState.tournament.finishSyncPreviousFirebaseAutoSave = true;
      finishConflictState.tournament.activeRegistryGeneration = "finish-generation";
      store.tournaments[finishConflictId] = { state: finishConflictState, updatedAt: staleAt + 975 };
      const newerRunningAt = Date.now() + 60000;
      const newerFinishPublicSource = normalizeImportedState(JSON.parse(JSON.stringify(finishConflictBaseState)));
      newerFinishPublicSource.tournament.status = "running";
      newerFinishPublicSource.updatedAt = newerRunningAt;
      const finishRawPlayerId = `${finishConflictId}-phone-01012345678`;
      const finishSecondRawPlayerId = `${finishConflictId}-phone-01087654321`;
      const newerFinishGroup = newerFinishPublicSource.qualifierRounds[0].stages[0].groups[0];
      newerFinishGroup.points[finishRawPlayerId] = 9;
      newerFinishGroup.points[finishSecondRawPlayerId] = 4;
      newerFinishGroup.advanceIds = [finishSecondRawPlayerId];
      newerFinishGroup.slots.reverse();
      newerFinishGroup.slots[0].lane = 1;
      newerFinishGroup.slots[1].lane = 3;
      newerFinishPublicSource.tournament.activeRegistryGeneration = "finish-generation";
      store.publicLive[finishConflictId] = {
        id: finishConflictId,
        registryGeneration: "finish-generation",
        status: "running",
        live: true,
        updatedAt: newerRunningAt,
        state: makePublicStatePayload(newerFinishPublicSource)
      };
      store.activeTournaments["qa-venue"] = {
        venueId: "qa-venue",
        tournamentId: finishConflictId,
        registryGeneration: "finish-generation",
        status: "running",
        updatedAt: staleAt + 975
      };
      const pendingCleanupResult = await window.cleanupActiveTournamentForVenueV151("qa-venue");
      const finishPendingRegistryPreserved = Boolean(
        pendingCleanupResult?.removed === false
        && pendingCleanupResult?.reason === "terminal-sync-pending"
        && store.activeTournaments?.["qa-venue"]?.tournamentId === finishConflictId
      );
      await window.requestActiveTournamentListV135();
      await window.requestActiveTournamentListV135();
      const finishConflictPrivate = store.tournaments?.[finishConflictId]?.state;
      const finishPendingHonorsNewerRunning = Boolean(
        finishConflictPrivate?.tournament?.status === "running"
        && finishConflictPrivate?.tournament?.finishSyncPending !== true
        && Number(finishConflictPrivate?.updatedAt) === newerRunningAt
        && store.publicLive?.[finishConflictId]?.status === "running"
        && Number(store.publicLive?.[finishConflictId]?.updatedAt) === newerRunningAt
        && store.activeTournaments?.["qa-venue"]?.tournamentId === finishConflictId
      );
      const finishConflictGroup = finishConflictPrivate?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0];
      const finishConflictPlayer = finishConflictGroup?.slots?.find(player => player?.id === finishRawPlayerId);
      const finishConflictSecondPlayer = finishConflictGroup?.slots?.find(player => player?.id === finishSecondRawPlayerId);
      const finishRollbackMergedNewerProgress = Boolean(
        finishConflictGroup?.points?.[finishRawPlayerId] === 9
        && finishConflictGroup?.points?.[finishSecondRawPlayerId] === 4
        && finishConflictGroup?.advanceIds?.[0] === finishSecondRawPlayerId
        && finishConflictGroup?.slots?.[0]?.id === finishSecondRawPlayerId
        && finishConflictPlayer?.id === finishRawPlayerId
        && finishConflictPlayer?.lane === 3
        && finishConflictPlayer?.contact === `CONTACT_SECRET_${finishConflictId}`
        && finishConflictSecondPlayer?.lane === 1
        && finishConflictSecondPlayer?.contact === `SECOND_CONTACT_SECRET_${finishConflictId}`
        && finishConflictPrivate?.tournament?.activeRegistryGeneration === "finish-generation"
        && !Object.keys(finishConflictGroup?.points || {}).some(id => id.startsWith("pub-"))
      );

      const generationPendingState = makePrivateState(generationConflictId, staleAt + 978);
      generationPendingState.tournament.status = "finished";
      generationPendingState.tournament.finishSyncPending = true;
      generationPendingState.tournament.finishSyncPreviousUpdatedAt = staleAt + 978;
      generationPendingState.tournament.finishSyncPreviousEndedAtISO = "";
      generationPendingState.tournament.finishSyncPreviousEndedAtDisplay = "";
      generationPendingState.tournament.finishSyncPreviousLiveStopped = false;
      generationPendingState.tournament.finishSyncPreviousFirebaseAutoSave = true;
      generationPendingState.tournament.activeRegistryGeneration = "generation-a";
      store.tournaments[generationConflictId] = { state: generationPendingState, updatedAt: staleAt + 978 };
      const generationPublicAt = Date.now() + 70000;
      const generationPublicSource = makePrivateState(generationConflictId, generationPublicAt);
      generationPublicSource.tournament.activeRegistryGeneration = "generation-a";
      store.publicLive[generationConflictId] = {
        id: generationConflictId,
        registryGeneration: "generation-a",
        status: "running",
        live: true,
        updatedAt: generationPublicAt,
        state: makePublicStatePayload(generationPublicSource)
      };
      store.activeTournaments["qa-venue"] = {
        venueId: "qa-venue",
        tournamentId: generationConflictId,
        registryGeneration: "generation-b",
        status: "running",
        updatedAt: generationPublicAt
      };
      await window.requestActiveTournamentListV135();
      const generationConflictProtected = Boolean(
        store.tournaments?.[generationConflictId]?.state?.tournament?.status === "finished"
        && store.tournaments?.[generationConflictId]?.state?.tournament?.finishSyncPending === true
        && store.publicLive?.[generationConflictId]?.status === "running"
        && store.publicLive?.[generationConflictId]?.registryGeneration === "generation-a"
        && store.activeTournaments?.["qa-venue"]?.registryGeneration === "generation-b"
      );

      store.activeTournaments["qa-venue"] = {
        venueId: "qa-venue",
        tournamentId: registryReleaseRaceId,
        registryGeneration: "release-a",
        status: "running",
        updatedAt: Date.now()
      };
      window.__qaBeforeFirebaseTransaction = path => {
        if (path !== "activeTournaments/qa-venue") return;
        window.__qaBeforeFirebaseTransaction = null;
        store.activeTournaments["qa-venue"] = {
          venueId: "qa-venue",
          tournamentId: registryReleaseRaceId,
          registryGeneration: "release-b",
          status: "running",
          updatedAt: Date.now() + 1
        };
      };
      await releaseActiveTournamentForVenue("finished-clear", registryReleaseRaceId, "release-a", "qa-venue");
      const oldGenerationReleasePreservedNewClaim = store.activeTournaments?.["qa-venue"]?.registryGeneration === "release-b";
      await releaseActiveTournamentForVenue("finished-clear", registryReleaseRaceId, "", "qa-venue");
      const legacyReleasePreservedTokenizedClaim = store.activeTournaments?.["qa-venue"]?.registryGeneration === "release-b";
      await releaseActiveTournamentForVenue("finished-clear", registryReleaseRaceId, "release-b", "qa-venue");
      const matchingGenerationReleaseSucceeded = !store.activeTournaments?.["qa-venue"];

      const cleanupOldState = makePrivateState(cleanupRaceOldId, Date.now());
      cleanupOldState.tournament.status = "finished";
      cleanupOldState.tournament.activeRegistryGeneration = "cleanup-old";
      store.tournaments[cleanupRaceOldId] = { state: cleanupOldState, updatedAt: cleanupOldState.updatedAt };
      const cleanupNewState = makePrivateState(cleanupRaceNewId, Date.now() + 1);
      cleanupNewState.tournament.activeRegistryGeneration = "cleanup-new";
      store.tournaments[cleanupRaceNewId] = { state: cleanupNewState, updatedAt: cleanupNewState.updatedAt };
      store.publicLive[cleanupRaceNewId] = {
        id: cleanupRaceNewId,
        registryGeneration: "cleanup-new",
        status: "running",
        live: true,
        updatedAt: cleanupNewState.updatedAt,
        state: makePublicStatePayload(cleanupNewState)
      };
      store.activeTournaments["qa-venue"] = {
        venueId: "qa-venue",
        tournamentId: cleanupRaceOldId,
        registryGeneration: "cleanup-old",
        status: "running",
        updatedAt: cleanupOldState.updatedAt
      };
      window.__qaBeforeFirebaseTransaction = path => {
        if (path !== "activeTournaments/qa-venue") return;
        window.__qaBeforeFirebaseTransaction = null;
        store.activeTournaments["qa-venue"] = {
          venueId: "qa-venue",
          tournamentId: cleanupRaceNewId,
          registryGeneration: "cleanup-new",
          status: "running",
          updatedAt: cleanupNewState.updatedAt
        };
      };
      const cleanupRaceResult = await window.cleanupActiveTournamentForVenueV151("qa-venue");
      const activeCleanupRacePreservedNewClaim = Boolean(
        cleanupRaceResult?.removed === false
        && cleanupRaceResult?.reason === "active-registry-changed"
        && store.activeTournaments?.["qa-venue"]?.tournamentId === cleanupRaceNewId
        && store.activeTournaments?.["qa-venue"]?.registryGeneration === "cleanup-new"
      );

      const competingAt = Date.now();
      const competingState = makePrivateState(competingActiveId, competingAt);
      store.tournaments[competingActiveId] = { state: competingState, updatedAt: competingAt };
      store.publicLive[competingActiveId] = {
        id: competingActiveId,
        status: "running",
        live: true,
        updatedAt: competingAt,
        state: { tournament: { status: "running" }, updatedAt: competingAt }
      };
      store.activeTournaments["qa-venue"] = {
        venueId: "qa-venue",
        tournamentId: competingActiveId,
        status: "running",
        updatedAt: competingAt
      };

      const supersededFinishState = makePrivateState(supersededFinishId, staleAt + 980);
      supersededFinishState.tournament.status = "finished";
      supersededFinishState.tournament.finishSyncPending = true;
      supersededFinishState.tournament.finishSyncPreviousUpdatedAt = staleAt + 980;
      supersededFinishState.tournament.finishSyncPreviousEndedAtISO = "";
      supersededFinishState.tournament.finishSyncPreviousEndedAtDisplay = "";
      supersededFinishState.tournament.finishSyncPreviousLiveStopped = false;
      supersededFinishState.tournament.finishSyncPreviousFirebaseAutoSave = true;
      store.tournaments[supersededFinishId] = { state: supersededFinishState, updatedAt: staleAt + 980 };
      const supersededFinishPublicAt = competingAt + 60000;
      store.publicLive[supersededFinishId] = {
        id: supersededFinishId,
        status: "running",
        live: true,
        updatedAt: supersededFinishPublicAt,
        state: { tournament: { status: "running" }, updatedAt: supersededFinishPublicAt }
      };
      await window.requestActiveTournamentListV135();
      const supersededFinishPrivate = store.tournaments?.[supersededFinishId]?.state;
      const registryConflictConverged = Boolean(
        supersededFinishPrivate?.tournament?.status === "finished"
        && supersededFinishPrivate?.tournament?.finishSyncPending !== true
        && !store.publicLive?.[supersededFinishId]
        && store.tournaments?.[competingActiveId]?.state?.tournament?.status === "running"
        && store.publicLive?.[competingActiveId]?.status === "running"
        && store.activeTournaments?.["qa-venue"]?.tournamentId === competingActiveId
      );

      store.tournaments[supersededAutoId] = {
        state: makePrivateState(supersededAutoId, staleAt + 990),
        updatedAt: staleAt + 990
      };
      const supersededAutoPublicAt = competingAt + 120000;
      store.publicLive[supersededAutoId] = {
        id: supersededAutoId,
        status: "running",
        live: true,
        updatedAt: supersededAutoPublicAt,
        state: { tournament: { status: "running" }, updatedAt: supersededAutoPublicAt }
      };
      await window.requestActiveTournamentListV135();
      const supersededAutoPrivate = store.tournaments?.[supersededAutoId]?.state;
      const autoCloseRegistryConflictConverged = Boolean(
        supersededAutoPrivate?.tournament?.status === "finished"
        && supersededAutoPrivate?.tournament?.autoClosePublishPending === false
        && !store.publicLive?.[supersededAutoId]
        && store.tournaments?.[competingActiveId]?.state?.tournament?.status === "running"
        && store.publicLive?.[competingActiveId]?.status === "running"
        && store.activeTournaments?.["qa-venue"]?.tournamentId === competingActiveId
      );

      const localStateBeforeTwoPhase = exportState();
      const localRoundBeforeTwoPhase = activeRoundIndex;
      const localFirebaseIdBeforeTwoPhase = firebaseTournamentId;
      const twoPhaseStorageKeys = ["mini4wdTournamentId", "mini4wdActiveLiveId", "mini4wdActiveLiveSignature", "mini4wdActiveLiveDate"];
      const twoPhaseStorageBefore = Object.fromEntries(twoPhaseStorageKeys.map(key => [key, localStorage.getItem(key)]));
      const makeTwoPhaseFixture = (id, generation, at) => {
        const fixture = makePrivateState(id, at);
        fixture.tournament.activeRegistryGeneration = generation;
        makePublicStatePayload(fixture);
        return fixture;
      };
      const db = initFirebase();
      const twoPhaseGeneration = "two-phase-generation";
      const twoPhaseAttempted = makeTwoPhaseFixture(twoPhaseId, twoPhaseGeneration, Date.now() + 1000);
      const twoPhaseOlder = normalizeImportedState(JSON.parse(JSON.stringify(twoPhaseAttempted)));
      twoPhaseOlder.updatedAt = twoPhaseAttempted.updatedAt - 1000;
      const twoPhaseNewer = normalizeImportedState(JSON.parse(JSON.stringify(twoPhaseAttempted)));
      twoPhaseNewer.tournament.name = "QA newer public progression";
      twoPhaseNewer.updatedAt = twoPhaseAttempted.updatedAt + 1000;
      const twoPhaseRawA = `${twoPhaseId}-phone-01012345678`;
      const twoPhaseGroup = twoPhaseNewer.qualifierRounds[0].stages[0].groups[0];
      twoPhaseGroup.points[twoPhaseRawA] = 11;
      twoPhaseGroup.advanceIds = [twoPhaseRawA];
      store.tournaments[twoPhaseId] = { state: JSON.parse(JSON.stringify(twoPhaseOlder)), updatedAt: twoPhaseOlder.updatedAt };
      store.publicLive[twoPhaseId] = makePublicLivePayload(twoPhaseNewer);
      state = normalizeImportedState(JSON.parse(JSON.stringify(twoPhaseAttempted)));
      activeRoundIndex = 0;
      state.activeRoundIndex = 0;
      firebaseTournamentId = twoPhaseId;
      localStorage.setItem("mini4wdTournamentId", twoPhaseId);
      localStorage.setItem("mini4wdActiveLiveId", twoPhaseId);
      try {
        await writePrivateThenPublicLiveV278(db, twoPhaseId, twoPhaseAttempted, makePublicLivePayload(twoPhaseAttempted), "qa-two-phase-reconcile-v278");
      } catch (error) {}
      const twoPhasePrivateAfter = store.tournaments?.[twoPhaseId]?.state;
      const twoPhasePrivateGroup = twoPhasePrivateAfter?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0];
      const privatePublicFreshnessRejectReconciled = Boolean(
        twoPhasePrivateAfter?.tournament?.name === "QA newer public progression"
        && Number(twoPhasePrivateAfter?.updatedAt) === Number(twoPhaseNewer.updatedAt)
        && twoPhasePrivateGroup?.points?.[twoPhaseRawA] === 11
        && twoPhasePrivateGroup?.slots?.find(player => player?.id === twoPhaseRawA)?.contact === `CONTACT_SECRET_${twoPhaseId}`
        && state.tournament?.name === "QA newer public progression"
        && Number(state.updatedAt) === Number(twoPhaseNewer.updatedAt)
      );

      const raceGeneration = "two-phase-race-generation";
      const raceAttempted = makeTwoPhaseFixture(twoPhaseRaceId, raceGeneration, Date.now() + 4000);
      const raceOlder = normalizeImportedState(JSON.parse(JSON.stringify(raceAttempted)));
      raceOlder.updatedAt = raceAttempted.updatedAt - 1000;
      const raceRejectedPublic = normalizeImportedState(JSON.parse(JSON.stringify(raceAttempted)));
      raceRejectedPublic.tournament.name = "QA rejected public T2";
      raceRejectedPublic.updatedAt = raceAttempted.updatedAt + 1000;
      const raceConcurrent = normalizeImportedState(JSON.parse(JSON.stringify(raceAttempted)));
      raceConcurrent.tournament.name = "QA concurrent private T3";
      raceConcurrent.updatedAt = raceAttempted.updatedAt + 2000;
      raceConcurrent.liveSyncAttemptIdV278 = "qa-other-writer-token";
      const raceRawA = `${twoPhaseRaceId}-phone-01012345678`;
      raceConcurrent.qualifierRounds[0].stages[0].groups[0].points[raceRawA] = 23;
      store.tournaments[twoPhaseRaceId] = { state: JSON.parse(JSON.stringify(raceOlder)), updatedAt: raceOlder.updatedAt };
      store.publicLive[twoPhaseRaceId] = makePublicLivePayload(raceRejectedPublic);
      state = normalizeImportedState(JSON.parse(JSON.stringify(raceAttempted)));
      activeRoundIndex = 0;
      state.activeRoundIndex = 0;
      firebaseTournamentId = twoPhaseRaceId;
      localStorage.setItem("mini4wdTournamentId", twoPhaseRaceId);
      localStorage.setItem("mini4wdActiveLiveId", twoPhaseRaceId);
      window.__qaFirebaseTransactionCounts[`tournaments/${twoPhaseRaceId}`] = 0;
      window.__qaBeforeFirebaseTransaction = path => {
        if (path !== `tournaments/${twoPhaseRaceId}`) return;
        if (Number(window.__qaFirebaseTransactionCounts[path] || 0) !== 2) return;
        store.tournaments[twoPhaseRaceId] = {
          state: JSON.parse(JSON.stringify(raceConcurrent)),
          updatedAt: raceConcurrent.updatedAt
        };
        store.publicLive[twoPhaseRaceId] = makePublicLivePayload(raceConcurrent);
      };
      try {
        await writePrivateThenPublicLiveV278(db, twoPhaseRaceId, raceAttempted, makePublicLivePayload(raceAttempted), "qa-two-phase-cas-v278");
      } catch (error) {}
      window.__qaBeforeFirebaseTransaction = null;
      const racePrivateAfter = store.tournaments?.[twoPhaseRaceId]?.state;
      const racePublicAfter = store.publicLive?.[twoPhaseRaceId];
      const privatePublicCompensationCasPreservedConcurrentWrite = Boolean(
        racePrivateAfter?.tournament?.name === "QA concurrent private T3"
        && Number(racePrivateAfter?.updatedAt) === Number(raceConcurrent.updatedAt)
        && racePrivateAfter?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0]?.points?.[raceRawA] === 23
        && racePublicAfter?.tournamentName === "QA concurrent private T3"
        && Number(racePublicAfter?.updatedAt) === Number(raceConcurrent.updatedAt)
        && state.tournament?.name === "QA concurrent private T3"
      );
      state = normalizeImportedState(localStateBeforeTwoPhase);
      activeRoundIndex = localRoundBeforeTwoPhase;
      state.activeRoundIndex = activeRoundIndex;
      firebaseTournamentId = localFirebaseIdBeforeTwoPhase;
      twoPhaseStorageKeys.forEach(key => {
        const value = twoPhaseStorageBefore[key];
        if (value == null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      });

      const legacyMapId = "qa-legacy-pub-reorder-v278";
      const legacyPrivate = makePrivateState(legacyMapId, staleAt + 995);
      delete legacyPrivate.tournament.publicParticipantAliases;
      const legacyRawA = `${legacyMapId}-phone-01012345678`;
      const legacyRawB = `${legacyMapId}-phone-01087654321`;
      const legacyPublicState = makePublicStatePayload(legacyPrivate);
      const legacyPublicGroup = legacyPublicState.qualifierRounds[0].stages[0].groups[0];
      legacyPublicGroup.slots = [
        { id: "pub-1", name: `Second ${legacyMapId}`, nickname: `Second ${legacyMapId}`, team: "QB", lane: 1 },
        { id: "pub-2", name: `Public ${legacyMapId}`, nickname: `Public ${legacyMapId}`, team: "QA", lane: 2 }
      ];
      legacyPublicGroup.points = { "pub-1": 5, "pub-2": 9 };
      legacyPublicGroup.advanceIds = ["pub-2"];
      legacyPublicState.updatedAt = Date.now() + 180000;
      const legacyMerged = window.__mini4wdMergeNewerPublicRunningStateV278(legacyPrivate, {
        id: legacyMapId,
        status: "running",
        live: true,
        updatedAt: legacyPublicState.updatedAt,
        state: legacyPublicState
      });
      const legacyMergedGroup = legacyMerged.qualifierRounds[0].stages[0].groups[0];
      const legacyPubReorderMappedByIdentity = Boolean(
        legacyMergedGroup.slots[0]?.id === legacyRawB
        && legacyMergedGroup.slots[0]?.contact === `SECOND_CONTACT_SECRET_${legacyMapId}`
        && legacyMergedGroup.slots[1]?.id === legacyRawA
        && legacyMergedGroup.slots[1]?.contact === `CONTACT_SECRET_${legacyMapId}`
        && legacyMergedGroup.points?.[legacyRawB] === 5
        && legacyMergedGroup.points?.[legacyRawA] === 9
        && legacyMergedGroup.advanceIds?.[0] === legacyRawA
      );

      const ambiguousPrivate = makePrivateState("qa-legacy-pub-ambiguous-v278", staleAt + 996);
      delete ambiguousPrivate.tournament.publicParticipantAliases;
      ambiguousPrivate.qualifierRounds[0].stages[0].groups[0].slots.forEach(player => {
        player.nickname = "Twin";
        player.team = "Same";
      });
      const ambiguousPublicState = makePublicStatePayload(ambiguousPrivate);
      const ambiguousPublicGroup = ambiguousPublicState.qualifierRounds[0].stages[0].groups[0];
      ambiguousPublicGroup.slots = [
        { id: "pub-2", name: "Twin", nickname: "Twin", team: "Same", lane: 1 },
        { id: "pub-1", name: "Twin", nickname: "Twin", team: "Same", lane: 2 }
      ];
      ambiguousPublicGroup.points = { "pub-1": 3, "pub-2": 7 };
      ambiguousPublicGroup.advanceIds = ["pub-2"];
      ambiguousPublicState.updatedAt = Date.now() + 180001;
      const ambiguousMerged = window.__mini4wdMergeNewerPublicRunningStateV278(ambiguousPrivate, {
        id: "qa-legacy-pub-ambiguous-v278",
        status: "running",
        live: true,
        updatedAt: ambiguousPublicState.updatedAt,
        state: ambiguousPublicState
      });
      const ambiguousMergedGroup = ambiguousMerged.qualifierRounds[0].stages[0].groups[0];
      const legacyPubAmbiguousStayedOpaque = Boolean(
        ambiguousMergedGroup.slots.map(player => player?.id).join(",") === "pub-2,pub-1"
        && ambiguousMergedGroup.slots.every(player => !player?.contact && !player?.realName)
        && Object.keys(ambiguousMergedGroup.points || {}).sort().join(",") === "pub-1,pub-2"
        && ambiguousMergedGroup.advanceIds?.[0] === "pub-2"
      );

      let autoClosePublisherClockRefetched = false;
      let futureAutoPublisherClaimReplaced = false;
      let strictNumericUpdatedAtWonOverFutureStartedAt = false;
      let publisherClockDebug = {};
      try {
        const publisherClientBase = publisherOriginalDateNow();
        const rollbackClientNow = publisherClientBase - 120000;
        const publisherServerOffset = 240000;
        const foreignPublisherAt = publisherClientBase + 60000;
        const foreignPublisherToken = "qa-foreign-future-auto-publisher-v279";
        const futureGeneration = "qa-future-auto-publisher-generation-v279";
        const futurePending = makePrivateState(futurePublisherAutoId, publisherClientBase - (61 * 60 * 1000));
        futurePending.tournament = {
          ...futurePending.tournament,
          status: "finished",
          activeRegistryGeneration: futureGeneration,
          endedAtISO: new Date(publisherClientBase - 1000).toISOString(),
          endedAtDisplay: formatDateTimeLocal(new Date(publisherClientBase - 1000)),
          liveStopped: true,
          autoClosed: true,
          autoCloseReason: "qa future publisher retry v279",
          autoClosedAt: new Date(publisherClientBase - 1000).toISOString(),
          autoCloseAttemptId: "qa-future-auto-attempt-v279",
          recordId: "record-qa-future-auto-attempt-v279",
          autoClosePublishPending: true,
          autoClosePreviousUpdatedAt: publisherClientBase - (61 * 60 * 1000),
          autoClosePreviousEndedAtISO: "",
          autoClosePreviousEndedAtDisplay: "",
          autoClosePreviousLiveStopped: false,
          autoClosePublisherToken: foreignPublisherToken,
          autoClosePublisherAt: foreignPublisherAt
        };
        futurePending.updatedAt = publisherClientBase - 1000;
        store.tournaments[futurePublisherAutoId] = {
          protocolVersion: 279,
          venueId: "qa-venue",
          registryGeneration: futureGeneration,
          status: "finished",
          state: futurePending,
          updatedAt: futurePending.updatedAt
        };
        delete store.publicLive[futurePublisherAutoId];
        store.activeTournaments["qa-venue"] = {
          protocolVersion: 279,
          venueId: "qa-venue",
          venueName: "QA Venue",
          uid: "qa-uid",
          tournamentId: futurePublisherAutoId,
          registryGeneration: futureGeneration,
          tournamentName: futurePending.tournament.name,
          status: "running",
          fenceToken: "qa-future-auto-fence-v279",
          fenceSequence: 1501,
          updatedAt: publisherClientBase - 1000
        };

        const numericGeneration = "qa-strict-numeric-generation-v279";
        const authoritativeNumericAt = publisherClientBase - (61 * 60 * 1000);
        const futureStartedAt = new Date(publisherClientBase + (24 * 60 * 60 * 1000)).toISOString();
        const strictNumeric = makePrivateState(strictNumericAutoId, authoritativeNumericAt);
        strictNumeric.tournament = {
          ...strictNumeric.tournament,
          activeRegistryGeneration: numericGeneration,
          startedAtISO: futureStartedAt
        };
        strictNumeric.updatedAt = authoritativeNumericAt;
        store.tournaments[strictNumericAutoId] = {
          protocolVersion: 279,
          venueId: "qa-venue",
          registryGeneration: numericGeneration,
          status: "running",
          state: strictNumeric,
          updatedAt: authoritativeNumericAt
        };
        delete store.publicLive[strictNumericAutoId];

        let futureClaimAtPublic = null;
        let numericPreviousAtPublic = 0;
        window.__qaBeforeFirebaseTransaction = path => {
          if (path === `publicLive/${futurePublisherAutoId}`) {
            const pending = store.tournaments?.[futurePublisherAutoId]?.state || store.tournaments?.[futurePublisherAutoId];
            futureClaimAtPublic = {
              token: String(pending?.tournament?.autoClosePublisherToken || ""),
              at: Number(pending?.tournament?.autoClosePublisherAt || 0)
            };
          }
          if (path === `publicLive/${strictNumericAutoId}`) {
            const pending = store.tournaments?.[strictNumericAutoId]?.state || store.tournaments?.[strictNumericAutoId];
            numericPreviousAtPublic = Number(pending?.tournament?.autoClosePreviousUpdatedAt || 0);
          }
        };
        store[".info"] = { ...(store[".info"] || {}), serverTimeOffset: publisherServerOffset };
        Date.now = () => rollbackClientNow;
        await window.requestActiveTournamentListV135();
        window.__qaBeforeFirebaseTransaction = null;
        autoClosePublisherClockRefetched = Boolean(
          serverClock
          && Number(serverClock.offset()) === publisherServerOffset
        );
        const futureFinal = store.tournaments?.[futurePublisherAutoId]?.state || store.tournaments?.[futurePublisherAutoId];
        const futurePublic = store.publicLive?.[futurePublisherAutoId];
        futureAutoPublisherClaimReplaced = Boolean(
          futureClaimAtPublic?.token
          && futureClaimAtPublic.token !== foreignPublisherToken
          && futureClaimAtPublic.at >= foreignPublisherAt
          && futureFinal?.tournament?.status === "finished"
          && futureFinal?.tournament?.autoClosePublishPending === false
          && !futureFinal?.tournament?.autoClosePublisherToken
          && !futureFinal?.tournament?.autoClosePublisherAt
          && futurePublic?.status === "finished"
          && futurePublic?.live === false
        );
        const numericFinal = store.tournaments?.[strictNumericAutoId]?.state || store.tournaments?.[strictNumericAutoId];
        const numericPublic = store.publicLive?.[strictNumericAutoId];
        strictNumericUpdatedAtWonOverFutureStartedAt = Boolean(
          Date.parse(futureStartedAt) > publisherClientBase
          && numericPreviousAtPublic === authoritativeNumericAt
          && numericFinal?.tournament?.status === "finished"
          && numericFinal?.tournament?.autoClosePublishPending === false
          && numericFinal?.tournament?.startedAtISO === futureStartedAt
          && numericPublic?.status === "finished"
          && numericPublic?.live === false
        );
        publisherClockDebug = {
          publisherServerOffset,
          loadedOffset: Number(serverClock?.offset?.() || 0),
          foreignPublisherAt,
          futureClaimAtPublic,
          futurePending: Boolean(futureFinal?.tournament?.autoClosePublishPending),
          futurePublicStatus: futurePublic?.status || "",
          authoritativeNumericAt,
          numericPreviousAtPublic,
          numericStatus: numericFinal?.tournament?.status || "",
          numericPublicStatus: numericPublic?.status || ""
        };
      } finally {
        Date.now = publisherOriginalDateNow;
        window.__qaBeforeFirebaseTransaction = null;
        if (serverClock) {
          store[".info"] = { ...(store[".info"] || {}), serverTimeOffset: serverClockOffsetBackup };
          await serverClock.refresh(true);
        }
        if (serverInfoBackup === undefined) delete store[".info"];
        else store[".info"] = JSON.parse(JSON.stringify(serverInfoBackup));
      }
      return {
        forbiddenKeyPaths,
        leakedTokens,
        requiredEnvelopePreserved,
        privateStatePreserved,
        autoCloseHistoryPublished,
        freshTournamentNotClosed,
        legacyFlatRecordClosed,
        parentTimestampNotClosed,
        pendingRegistryPreservedBeforeRepair,
        publicFailureStayedRetryable,
        freshnessRejectedAndRolledBack,
        autoCloseRollbackRegistryRestored,
        autoCloseRollbackMergedNewerProgress,
        doubleFailureSelfHealed,
        finalizeFailureSelfHealed,
        concurrentPublisherLeaseHeld,
        divergentTerminalConflictsRetired,
        finishPendingRegistryPreserved,
        finishPendingHonorsNewerRunning,
        finishRollbackMergedNewerProgress,
        generationConflictProtected,
        oldGenerationReleasePreservedNewClaim,
        legacyReleasePreservedTokenizedClaim,
        matchingGenerationReleaseSucceeded,
        activeCleanupRacePreservedNewClaim,
        registryConflictConverged,
        autoCloseRegistryConflictConverged,
        legacyPubReorderMappedByIdentity,
        legacyPubAmbiguousStayedOpaque,
        autoClosePublisherClockRefetched,
        futureAutoPublisherClaimReplaced,
        strictNumericUpdatedAtWonOverFutureStartedAt,
        publisherClockDebug,
        privatePublicFreshnessRejectReconciled,
        privatePublicCompensationCasPreservedConcurrentWrite,
        privateStatus: privateClosed?.tournament?.status || "",
        publicStatus: publicClosed?.state?.tournament?.status || "",
        refreshedStatus: refreshed?.tournament?.status || "",
        legacyStatus: legacyClosed?.tournament?.status || "",
        rollbackStatus: rollbackState?.tournament?.status || "",
        repairedStatus: repairedState?.tournament?.status || ""
      };
    } finally {
      Date.now = publisherOriginalDateNow;
      window.__qaBeforeFirebaseTransaction = null;
      window.__qaRejectFirebaseTransactionPaths = [];
      delete store.tournaments[staleId];
      delete store.tournaments[refreshedId];
      delete store.tournaments[legacyId];
      delete store.tournaments[rollbackId];
      delete store.tournaments[freshnessId];
      delete store.tournaments[doubleFailureId];
      delete store.tournaments[parentFreshId];
      delete store.tournaments[concurrentId];
      delete store.tournaments[finalizeFailureId];
      delete store.tournaments[divergentFinishId];
      delete store.tournaments[divergentAutoId];
      delete store.tournaments[finishConflictId];
      delete store.tournaments[competingActiveId];
      delete store.tournaments[supersededFinishId];
      delete store.tournaments[supersededAutoId];
      delete store.tournaments[generationConflictId];
      delete store.tournaments[cleanupRaceOldId];
      delete store.tournaments[cleanupRaceNewId];
      delete store.tournaments[twoPhaseId];
      delete store.tournaments[twoPhaseRaceId];
      delete store.tournaments[futurePublisherAutoId];
      delete store.tournaments[strictNumericAutoId];
      delete store.publicLive[staleId];
      delete store.publicLive[refreshedId];
      delete store.publicLive[legacyId];
      delete store.publicLive[rollbackId];
      delete store.publicLive[freshnessId];
      delete store.publicLive[doubleFailureId];
      delete store.publicLive[parentFreshId];
      delete store.publicLive[concurrentId];
      delete store.publicLive[finalizeFailureId];
      delete store.publicLive[divergentFinishId];
      delete store.publicLive[divergentAutoId];
      delete store.publicLive[finishConflictId];
      delete store.publicLive[competingActiveId];
      delete store.publicLive[supersededFinishId];
      delete store.publicLive[supersededAutoId];
      delete store.publicLive[generationConflictId];
      delete store.publicLive[cleanupRaceOldId];
      delete store.publicLive[cleanupRaceNewId];
      delete store.publicLive[twoPhaseId];
      delete store.publicLive[twoPhaseRaceId];
      delete store.publicLive[futurePublisherAutoId];
      delete store.publicLive[strictNumericAutoId];
      if (activeRegistryBackup === undefined) delete store.activeTournaments["qa-venue"];
      else store.activeTournaments["qa-venue"] = activeRegistryBackup;
      store.privateResultLogs = store.privateResultLogs || {};
      if (privateHistoryBackup === undefined) delete store.privateResultLogs["qa-venue"];
      else store.privateResultLogs["qa-venue"] = privateHistoryBackup;
      store.publicHistory = publicHistoryBackup;
      if (serverClock) {
        store[".info"] = { ...(store[".info"] || {}), serverTimeOffset: serverClockOffsetBackup };
        await serverClock.refresh(true);
      }
      if (serverInfoBackup === undefined) delete store[".info"];
      else store[".info"] = JSON.parse(JSON.stringify(serverInfoBackup));
      renderOperator();
    }
  });
  logs.push({ step: "remote-auto-close-privacy-v278", info: { remoteAutoClosePrivacyV278 } });
  if (remoteAutoClosePrivacyV278.forbiddenKeyPaths.length || remoteAutoClosePrivacyV278.leakedTokens.length) {
    failures.push(`remote auto-close leaked private state ${JSON.stringify(remoteAutoClosePrivacyV278)}`);
  }
  if (!remoteAutoClosePrivacyV278.requiredEnvelopePreserved || !remoteAutoClosePrivacyV278.privateStatePreserved || !remoteAutoClosePrivacyV278.autoCloseHistoryPublished || !remoteAutoClosePrivacyV278.freshTournamentNotClosed || !remoteAutoClosePrivacyV278.legacyFlatRecordClosed || !remoteAutoClosePrivacyV278.parentTimestampNotClosed || !remoteAutoClosePrivacyV278.pendingRegistryPreservedBeforeRepair || !remoteAutoClosePrivacyV278.publicFailureStayedRetryable || !remoteAutoClosePrivacyV278.freshnessRejectedAndRolledBack || !remoteAutoClosePrivacyV278.autoCloseRollbackRegistryRestored || !remoteAutoClosePrivacyV278.autoCloseRollbackMergedNewerProgress || !remoteAutoClosePrivacyV278.doubleFailureSelfHealed || !remoteAutoClosePrivacyV278.finalizeFailureSelfHealed || !remoteAutoClosePrivacyV278.concurrentPublisherLeaseHeld || !remoteAutoClosePrivacyV278.divergentTerminalConflictsRetired || !remoteAutoClosePrivacyV278.finishPendingRegistryPreserved || !remoteAutoClosePrivacyV278.finishPendingHonorsNewerRunning || !remoteAutoClosePrivacyV278.finishRollbackMergedNewerProgress || !remoteAutoClosePrivacyV278.generationConflictProtected || !remoteAutoClosePrivacyV278.oldGenerationReleasePreservedNewClaim || !remoteAutoClosePrivacyV278.legacyReleasePreservedTokenizedClaim || !remoteAutoClosePrivacyV278.matchingGenerationReleaseSucceeded || !remoteAutoClosePrivacyV278.activeCleanupRacePreservedNewClaim || !remoteAutoClosePrivacyV278.registryConflictConverged || !remoteAutoClosePrivacyV278.autoCloseRegistryConflictConverged || !remoteAutoClosePrivacyV278.legacyPubReorderMappedByIdentity || !remoteAutoClosePrivacyV278.legacyPubAmbiguousStayedOpaque || !remoteAutoClosePrivacyV278.privatePublicFreshnessRejectReconciled || !remoteAutoClosePrivacyV278.privatePublicCompensationCasPreservedConcurrentWrite || !remoteAutoClosePrivacyV278.autoClosePublisherClockRefetched || !remoteAutoClosePrivacyV278.futureAutoPublisherClaimReplaced || !remoteAutoClosePrivacyV278.strictNumericUpdatedAtWonOverFutureStartedAt) {
    failures.push(`remote auto-close safety regression ${JSON.stringify(remoteAutoClosePrivacyV278)}`);
  }
}

module.exports = { checkAutoClose };
