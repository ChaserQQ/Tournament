"use strict";

async function checkStartRecoveryAndHistory(page, logs, failures) {
  const startCrashRecoveryV279 = await page.evaluate(async () => {
    const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    const store = window.__qaFirebaseStore;
    const backup = {
      store: clone(store),
      state: exportState(),
      activeRoundIndex,
      firebaseTournamentId,
      dbVenueIdDraft
    };
    const storageKeys = [STORAGE_KEY, LOCAL_SNAPSHOT_KEY, LOCAL_RESULT_LOGS_KEY, OPERATOR_UNDO_STORAGE_KEY_V266, "mini4wdTournamentId", "mini4wdActiveLiveId", "mini4wdActiveLiveSignature"];
    const storageBackup = Object.fromEntries(storageKeys.map(key => [key, localStorage.getItem(key)]));
    const sessionId = window.__mini4wdOperatorSession?.sessionId || "";
    const serverNow = () => window.__mini4wdFirebaseServerClockV279?.now?.() || Date.now();
    const restoreStore = snapshot => {
      Object.keys(store).forEach(key => delete store[key]);
      Object.assign(store, clone(snapshot));
    };
    const installDraft = venueId => {
      const next = makeInitialState(3);
      next.inputText = ["Start A/QA", "Start B/QA", "Start C/QA", "Start D/QA", "Start E/QA", "Start F/QA"].join("\n");
      next.settings = { ...next.settings, laneCount: 3, matchMode: "basic", firebaseAutoSave: false };
      next.tournament = {
        ...next.tournament,
        name: `QA Start Crash ${venueId}`,
        venue: `QA Venue ${venueId}`,
        venueId,
        raceClass: "오픈",
        status: "draft",
        liveId: "",
        liveSignature: "",
        activeRegistryGeneration: "",
        startedAtISO: "",
        startedAtDisplay: ""
      };
      state = normalizeImportedState(next);
      activeRoundIndex = 0;
      state.activeRoundIndex = 0;
      firebaseTournamentId = "";
      dbVenueIdDraft = "";
      localStorage.removeItem("mini4wdTournamentId");
      localStorage.removeItem("mini4wdActiveLiveId");
      localStorage.removeItem("mini4wdActiveLiveSignature");
      persistCurrentState();
    };
    const seedCrashOwner = ({ venueId, tournamentId, generation, fenceToken, fenceSequence, fresh }) => {
      const grace = Math.max(1000, Number(ACTIVE_REGISTRY_START_GRACE_MS_V278 || 120000));
      const activeUpdatedAt = fresh ? serverNow() - 1000 : serverNow() - grace - 5000;
      const leaseUntil = fresh ? serverNow() + 60000 : serverNow() - grace - 5000;
      store.tournaments = store.tournaments || {};
      store.publicLive = store.publicLive || {};
      store.activeTournaments = store.activeTournaments || {};
      store.operationLocks = store.operationLocks || {};
      store.operationLocks.leases = store.operationLocks.leases || {};
      delete store.tournaments[tournamentId];
      delete store.publicLive[tournamentId];
      store.activeTournaments[venueId] = {
        protocolVersion: 279,
        venueId,
        venueName: `QA Venue ${venueId}`,
        uid: "qa-foreign-same-venue-uid",
        email: "qa-foreign@example.com",
        tournamentId,
        registryGeneration: generation,
        tournamentName: `QA Crashed Start ${tournamentId}`,
        raceClass: "오픈",
        status: "running",
        fenceToken,
        fenceSequence,
        updatedAt: activeUpdatedAt
      };
      store.operationLocks.leases[venueId] = {
        protocolVersion: 279,
        scope: "venue",
        venueId,
        venueName: `QA Venue ${venueId}`,
        uid: "qa-foreign-same-venue-uid",
        email: "qa-foreign@example.com",
        sessionId: "qa-foreign-start-session-v279",
        sessionLineageId: "qa-foreign-start-lineage-v279",
        claimSequence: fenceSequence,
        fenceSequenceHighWater: fenceSequence,
        fenceToken,
        tournamentId,
        registryGeneration: generation,
        tournamentName: `QA Crashed Start ${tournamentId}`,
        status: "starting",
        reason: "qa-crashed-start-v279",
        leaseUntil,
        clientUpdatedAt: activeUpdatedAt,
        updatedAt: activeUpdatedAt,
        build: "qa-v279"
      };
      return { activeUpdatedAt, leaseUntil, grace };
    };

    try {
      const stale = {
        venueId: "qa-start-crash-stale-venue-v279",
        tournamentId: "qa-start-crash-orphan-v279",
        generation: "qa-start-crash-orphan-generation-v279",
        fenceToken: "qa-start-crash-orphan-fence-v279",
        fenceSequence: 1301,
        fresh: false
      };
      installDraft(stale.venueId);
      const staleTiming = seedCrashOwner(stale);
      window.__qaFirebaseTransactionLog = [];
      const staleStartResult = await window.startTournamentAsync();
      // startAllFirstStages() schedules LIVE fallback work that can still read
      // the mutable global state after the start promise resolves. Let those
      // retries settle before swapping in the negative fresh-owner fixture.
      await new Promise(resolve => setTimeout(resolve, 1800));
      const staleLog = [...window.__qaFirebaseTransactionLog];
      const staleCleanupIndex = staleLog.indexOf(`activeTournaments/${stale.venueId}`);
      const newLeaseClaimIndex = staleLog.indexOf(`operationLocks/leases/${stale.venueId}`);
      const startedId = String(state.tournament?.liveId || "");
      const startedPrivateRecord = store.tournaments?.[startedId];
      const startedPrivate = startedPrivateRecord?.state || startedPrivateRecord;
      const startedPublic = store.publicLive?.[startedId];
      const startedActive = store.activeTournaments?.[stale.venueId];
      const startedLease = store.operationLocks?.leases?.[stale.venueId];
      const staleCleanupBeforeNewLeaseClaim = Boolean(
        staleTiming.activeUpdatedAt < serverNow() - staleTiming.grace
        && staleTiming.leaseUntil < serverNow()
        && staleCleanupIndex >= 0
        && newLeaseClaimIndex > staleCleanupIndex
      );
      const staleStartConverged = Boolean(
        staleStartResult === true
        && startedId
        && startedId !== stale.tournamentId
        && state.tournament?.status === "running"
        && startedPrivateRecord?.protocolVersion === 279
        && startedPrivate?.remoteWriteProtocolV279 === 279
        && startedPrivate?.tournament?.remoteWriteProtocolV279 === 279
        && startedPrivate?.tournament?.status === "running"
        && startedPublic?.protocolVersion === 279
        && startedPublic?.status === "running"
        && startedPublic?.live === true
        && startedActive?.protocolVersion === 279
        && startedActive?.tournamentId === startedId
        && startedActive?.registryGeneration === startedPrivate?.tournament?.activeRegistryGeneration
        && startedActive?.fenceToken === startedLease?.fenceToken
        && Number(startedActive?.fenceSequence || 0) === Number(startedLease?.claimSequence || 0)
        && startedLease?.sessionId === sessionId
        && startedLease?.tournamentId === startedId
        && startedLease?.registryGeneration === startedPrivate?.tournament?.activeRegistryGeneration
        && !store.tournaments?.[stale.tournamentId]
        && !store.publicLive?.[stale.tournamentId]
      );
      const successDebug = {
        staleStartResult,
        staleLog,
        startedId,
        localStatus: state.tournament?.status,
        privateStatus: startedPrivate?.tournament?.status,
        publicStatus: startedPublic?.status,
        activeTournamentId: startedActive?.tournamentId,
        leaseTournamentId: startedLease?.tournamentId,
        leaseSessionId: startedLease?.sessionId
      };

      restoreStore(backup.store);
      const fresh = {
        venueId: "qa-start-crash-fresh-venue-v279",
        tournamentId: "qa-start-crash-fresh-owner-v279",
        generation: "qa-start-crash-fresh-generation-v279",
        fenceToken: "qa-start-crash-fresh-fence-v279",
        fenceSequence: 1302,
        fresh: true
      };
      installDraft(fresh.venueId);
      const freshTiming = seedCrashOwner(fresh);
      const privateKeysBefore = Object.keys(store.tournaments || {}).sort();
      const publicKeysBefore = Object.keys(store.publicLive || {}).sort();
      window.__qaFirebaseTransactionLog = [];
      const freshStartResult = await window.startTournamentAsync();
      await new Promise(resolve => setTimeout(resolve, 25));
      const freshLog = [...window.__qaFirebaseTransactionLog];
      const freshActive = store.activeTournaments?.[fresh.venueId];
      const freshLease = store.operationLocks?.leases?.[fresh.venueId];
      const freshOwnerPreservedAndStartAborted = Boolean(
        freshStartResult === false
        && freshTiming.activeUpdatedAt > serverNow() - freshTiming.grace
        && freshTiming.leaseUntil > serverNow()
        && state.tournament?.status === "draft"
        && freshActive?.tournamentId === fresh.tournamentId
        && freshActive?.registryGeneration === fresh.generation
        && freshActive?.uid === "qa-foreign-same-venue-uid"
        && freshLease?.tournamentId === fresh.tournamentId
        && freshLease?.registryGeneration === fresh.generation
        && freshLease?.sessionId === "qa-foreign-start-session-v279"
        && freshLease?.leaseUntil === freshTiming.leaseUntil
        && JSON.stringify(Object.keys(store.tournaments || {}).sort()) === JSON.stringify(privateKeysBefore)
        && JSON.stringify(Object.keys(store.publicLive || {}).sort()) === JSON.stringify(publicKeysBefore)
        && !store.tournaments?.[fresh.tournamentId]
        && !store.publicLive?.[fresh.tournamentId]
        && freshLog.includes(`operationLocks/leases/${fresh.venueId}`)
        && !freshLog.some(path => path.startsWith("tournaments/"))
        && !freshLog.some(path => path.startsWith("publicLive/"))
      );
      const negativeDebug = {
        freshStartResult,
        freshLog,
        localStatus: state.tournament?.status,
        activeTournamentId: freshActive?.tournamentId,
        leaseTournamentId: freshLease?.tournamentId,
        leaseSessionId: freshLease?.sessionId,
        privateKeyCountBefore: privateKeysBefore.length,
        privateKeyCountAfter: Object.keys(store.tournaments || {}).length,
        publicKeyCountBefore: publicKeysBefore.length,
        publicKeyCountAfter: Object.keys(store.publicLive || {}).length
      };

      return {
        staleCleanupBeforeNewLeaseClaim,
        staleStartConverged,
        freshOwnerPreservedAndStartAborted,
        successDebug,
        negativeDebug
      };
    } finally {
      window.__qaBeforeFirebaseTransaction = null;
      window.__qaRejectFirebaseTransactionPaths = [];
      restoreStore(backup.store);
      state = normalizeImportedState(backup.state);
      activeRoundIndex = backup.activeRoundIndex;
      state.activeRoundIndex = backup.activeRoundIndex;
      firebaseTournamentId = backup.firebaseTournamentId;
      dbVenueIdDraft = backup.dbVenueIdDraft;
      storageKeys.forEach(key => {
        const value = storageBackup[key];
        if (value == null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      });
      if (typeof refreshOperationLeaseV178 === "function") await refreshOperationLeaseV178();
      persistCurrentState();
      renderOperator();
    }
  });
  logs.push({ step: "start-crash-recovery-v279", info: { startCrashRecoveryV279 } });
  if (!startCrashRecoveryV279.staleCleanupBeforeNewLeaseClaim || !startCrashRecoveryV279.staleStartConverged || !startCrashRecoveryV279.freshOwnerPreservedAndStartAborted) {
    failures.push(`start crash recovery v279 failed ${JSON.stringify(startCrashRecoveryV279)}`);
  }

  const resultRecordKeyCollisionV279 = await page.evaluate(async () => {
    const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    const store = window.__qaFirebaseStore;
    const backup = {
      store: clone(store),
      state: exportState(),
      activeRoundIndex,
      firebaseTournamentId,
      dbVenueIdDraft
    };
    const storageKeys = [STORAGE_KEY, LOCAL_SNAPSHOT_KEY, LOCAL_RESULT_LOGS_KEY, "mini4wdTournamentId", "mini4wdActiveLiveId", "mini4wdActiveLiveSignature"];
    const storageBackup = Object.fromEntries(storageKeys.map(key => [key, localStorage.getItem(key)]));
    const legacyMinuteId = "tournament-20260822-1234";
    const sourceAId = "qa-result-source-a-live-v279";
    const sourceBId = "qa-result-source-b-live-v279";
    const venueAId = "qa-result-source-a-venue-v279";
    const venueBId = "qa-result-source-b-venue-v279";
    const generationA = "qa-result-source-a-generation-v279";
    const generationB = "qa-result-source-b-generation-v279";
    const fenceTokenB = "qa-result-source-b-fence-v279";
    const fenceSequenceB = 1402;
    const terminalAt = (window.__mini4wdFirebaseServerClockV279?.now?.() || Date.now()) - 1000;
    const sessionId = window.__mini4wdOperatorSession?.sessionId || "";

    const makeTerminalSource = ({ liveId, venueId, generation, suffix, fenceToken, fenceSequence }) => {
      const next = makeInitialState(3);
      next.inputText = `Result ${suffix} A/QA\nResult ${suffix} B/QA`;
      next.settings = { ...next.settings, laneCount: 3, matchMode: "basic", firebaseAutoSave: false };
      next.remoteWriteProtocolV279 = 279;
      next.tournament = {
        ...next.tournament,
        remoteWriteProtocolV279: 279,
        id: legacyMinuteId,
        recordId: "",
        name: `QA Result ${suffix}`,
        venue: `QA Result Venue ${suffix}`,
        venueId,
        raceClass: "오픈",
        status: "finished",
        liveId,
        liveSignature: `${liveId}-signature`,
        activeRegistryGeneration: generation,
        liveWriteFenceV278: fenceToken,
        liveWriteFenceSequenceV278: fenceSequence,
        startedAtISO: new Date(terminalAt - 60000).toISOString(),
        endedAtISO: new Date(terminalAt).toISOString(),
        endedAtDisplay: formatDateTimeLocal(new Date(terminalAt)),
        liveStopped: true,
        finishSyncPending: false,
        finishSyncPreviousUpdatedAt: terminalAt - 1000,
        finishSyncPreviousEndedAtISO: "",
        finishSyncPreviousEndedAtDisplay: "",
        finishSyncPreviousLiveStopped: false,
        finishSyncPreviousFirebaseAutoSave: true,
        finishSyncTerminalUpdatedAt: terminalAt
      };
      next.activeRoundIndex = 0;
      next.updatedAt = terminalAt;
      return normalizeImportedState(next);
    };

    try {
      const sourceA = makeTerminalSource({
        liveId: sourceAId,
        venueId: venueAId,
        generation: generationA,
        suffix: "A",
        fenceToken: "qa-result-source-a-fence-v279",
        fenceSequence: 1401
      });
      const sourceB = makeTerminalSource({
        liveId: sourceBId,
        venueId: venueBId,
        generation: generationB,
        suffix: "B",
        fenceToken: fenceTokenB,
        fenceSequence: fenceSequenceB
      });
      const recordA = makeTournamentRecordFromStateV278(sourceA);
      const recordBFromState = makeTournamentRecordFromStateV278(sourceB);

      state = normalizeImportedState(sourceB);
      activeRoundIndex = 0;
      state.activeRoundIndex = 0;
      firebaseTournamentId = sourceBId;
      dbVenueIdDraft = "";
      localStorage.setItem("mini4wdTournamentId", sourceBId);
      localStorage.setItem("mini4wdActiveLiveId", sourceBId);
      localStorage.setItem("mini4wdActiveLiveSignature", sourceB.tournament.liveSignature);
      const recordB = makeTournamentRecord();
      const staleImportedRecordB = { ...recordB, id: legacyMinuteId };
      state.tournament.finishSyncRecord = clone(staleImportedRecordB);
      persistCurrentState();

      store.publicHistory = store.publicHistory || {};
      const legacySourceASeed = {
        ...makePublicRecord(recordA),
        id: legacyMinuteId,
        legacyRecordKeyV279: true
      };
      store.publicHistory[legacyMinuteId] = clone(legacySourceASeed);
      const legacySourceABefore = JSON.stringify(store.publicHistory[legacyMinuteId]);
      store.tournaments = store.tournaments || {};
      store.publicLive = store.publicLive || {};
      delete store.tournaments[sourceBId];
      delete store.publicLive[sourceBId];
      store.activeTournaments = store.activeTournaments || {};
      store.activeTournaments[venueBId] = {
        protocolVersion: 279,
        venueId: venueBId,
        venueName: sourceB.tournament.venue,
        uid: "qa-uid",
        email: "qa-venue@example.com",
        tournamentId: sourceBId,
        registryGeneration: generationB,
        tournamentName: sourceB.tournament.name,
        raceClass: "오픈",
        status: "running",
        fenceToken: fenceTokenB,
        fenceSequence: fenceSequenceB,
        updatedAt: terminalAt - 1000
      };
      store.operationLocks = store.operationLocks || {};
      store.operationLocks.leases = store.operationLocks.leases || {};
      store.operationLocks.leases[venueBId] = {
        protocolVersion: 279,
        scope: "venue",
        venueId: venueBId,
        venueName: sourceB.tournament.venue,
        uid: "qa-uid",
        email: "qa-venue@example.com",
        sessionId,
        sessionLineageId: "qa-result-source-b-lineage-v279",
        claimSequence: fenceSequenceB,
        fenceSequenceHighWater: fenceSequenceB,
        fenceToken: fenceTokenB,
        tournamentId: sourceBId,
        registryGeneration: generationB,
        tournamentName: sourceB.tournament.name,
        status: "running",
        reason: "qa-result-key-collision-v279",
        leaseUntil: terminalAt + 60000,
        clientUpdatedAt: terminalAt,
        updatedAt: terminalAt,
        build: "qa-v279"
      };
      await refreshOperationLeaseV178();
      window.__qaFirebaseTransactionLog = [];
      const syncResult = await syncFinishedTournamentAndAdvanceV278("qa-result-key-collision-v279");
      await new Promise(resolve => setTimeout(resolve, 25));

      const remotePrivateRecord = store.tournaments?.[sourceBId];
      const remotePrivate = remotePrivateRecord?.state || remotePrivateRecord;
      const remotePublic = store.publicLive?.[sourceBId];
      const privateHistoryB = store.privateResultLogs?.[venueBId]?.[sourceBId];
      const publicHistoryB = store.publicHistory?.[sourceBId];
      const finalLease = store.operationLocks?.leases?.[venueBId];
      const buildersUseExactDistinctLiveIds = Boolean(
        sourceA.tournament.id === legacyMinuteId
        && sourceB.tournament.id === legacyMinuteId
        && sourceA.tournament.liveId !== sourceB.tournament.liveId
        && sourceA.tournament.activeRegistryGeneration !== sourceB.tournament.activeRegistryGeneration
        && sourceA.tournament.venueId !== sourceB.tournament.venueId
        && recordA?.id === sourceAId
        && recordA?.sourceTournamentId === sourceAId
        && recordBFromState?.id === sourceBId
        && recordBFromState?.sourceTournamentId === sourceBId
        && recordB?.id === sourceBId
        && recordB?.sourceTournamentId === sourceBId
        && recordA.id !== recordB.id
      );
      const legacySourceAPreserved = Boolean(
        JSON.stringify(store.publicHistory?.[legacyMinuteId]) === legacySourceABefore
        && store.publicHistory?.[legacyMinuteId]?.sourceTournamentId === sourceAId
        && store.publicHistory?.[legacyMinuteId]?.legacyRecordKeyV279 === true
      );
      const sourceBPublishedAtExactKey = Boolean(
        syncResult === true
        && privateHistoryB?.id === sourceBId
        && privateHistoryB?.sourceTournamentId === sourceBId
        && privateHistoryB?.registryGeneration === generationB
        && publicHistoryB?.id === sourceBId
        && publicHistoryB?.sourceTournamentId === sourceBId
        && publicHistoryB?.registryGeneration === generationB
        && store.publicHistory?.[legacyMinuteId]?.sourceTournamentId !== sourceBId
      );
      const strictStaleRecordIdNormalizedToSourceKey = Boolean(
        staleImportedRecordB.id === legacyMinuteId
        && staleImportedRecordB.sourceTournamentId === sourceBId
        && privateHistoryB?.id === sourceBId
        && publicHistoryB?.id === sourceBId
        && JSON.stringify(store.publicHistory?.[legacyMinuteId]) === legacySourceABefore
      );
      const sourceBFinishConverged = Boolean(
        remotePrivateRecord?.protocolVersion === 279
        && remotePrivate?.tournament?.status === "finished"
        && remotePrivate?.tournament?.finishSyncPending !== true
        && !remotePrivate?.tournament?.finishSyncPublisherToken
        && remotePublic?.protocolVersion === 279
        && remotePublic?.status === "finished"
        && remotePublic?.live === false
        && !store.activeTournaments?.[venueBId]
        && finalLease?.status === "released"
        && !finalLease?.sessionId
        && Number(finalLease?.leaseUntil || 0) === 0
        && state.tournament?.status === "draft"
      );

      return {
        buildersUseExactDistinctLiveIds,
        legacySourceAPreserved,
        sourceBPublishedAtExactKey,
        strictStaleRecordIdNormalizedToSourceKey,
        sourceBFinishConverged,
        debug: {
          legacyMinuteId,
          recordAId: recordA?.id,
          recordBFromStateId: recordBFromState?.id,
          recordBId: recordB?.id,
          staleImportedRecordBId: staleImportedRecordB.id,
          syncResult,
          remotePrivateStatus: remotePrivate?.tournament?.status,
          remotePrivatePending: Boolean(remotePrivate?.tournament?.finishSyncPending),
          remotePublicStatus: remotePublic?.status,
          publicHistoryKeys: [legacyMinuteId, sourceBId].filter(key => Boolean(store.publicHistory?.[key])),
          transactionLog: [...window.__qaFirebaseTransactionLog]
        }
      };
    } finally {
      window.__qaBeforeFirebaseTransaction = null;
      window.__qaRejectFirebaseTransactionPaths = [];
      Object.keys(store).forEach(key => delete store[key]);
      Object.assign(store, clone(backup.store));
      state = normalizeImportedState(backup.state);
      activeRoundIndex = backup.activeRoundIndex;
      state.activeRoundIndex = backup.activeRoundIndex;
      firebaseTournamentId = backup.firebaseTournamentId;
      dbVenueIdDraft = backup.dbVenueIdDraft;
      storageKeys.forEach(key => {
        const value = storageBackup[key];
        if (value == null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      });
      if (typeof refreshOperationLeaseV178 === "function") await refreshOperationLeaseV178();
      persistCurrentState();
      renderOperator();
    }
  });
  logs.push({ step: "result-record-key-collision-v279", info: { resultRecordKeyCollisionV279 } });
  if (!resultRecordKeyCollisionV279.buildersUseExactDistinctLiveIds || !resultRecordKeyCollisionV279.legacySourceAPreserved || !resultRecordKeyCollisionV279.sourceBPublishedAtExactKey || !resultRecordKeyCollisionV279.strictStaleRecordIdNormalizedToSourceKey || !resultRecordKeyCollisionV279.sourceBFinishConverged) {
    failures.push(`result record key collision v279 failed ${JSON.stringify(resultRecordKeyCollisionV279)}`);
  }
}

module.exports = { checkStartRecoveryAndHistory };
