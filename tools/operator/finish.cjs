"use strict";

async function checkFinishRecovery(page, logs, failures) {
  const finishSyncFailureV278 = await page.evaluate(async () => {
    const backupState = exportState();
    const backupActiveRoundIndex = activeRoundIndex;
    const backupFirebaseTournamentId = firebaseTournamentId;
    const backupDbVenueIdDraft = dbVenueIdDraft;
    const storageKeys = [STORAGE_KEY, LOCAL_SNAPSHOT_KEY, OPERATOR_UNDO_STORAGE_KEY_V266, "mini4wdTournamentId", "mini4wdActiveLiveId", "mini4wdActiveLiveSignature", "mini4wdActiveLiveDate"];
    const storageBackup = Object.fromEntries(storageKeys.map(key => [key, localStorage.getItem(key)]));
    const activeRegistryBackup = window.__qaFirebaseStore?.activeTournaments?.["qa-venue"]
      ? JSON.parse(JSON.stringify(window.__qaFirebaseStore.activeTournaments["qa-venue"]))
      : undefined;
    const operationLeaseBackup = window.__qaFirebaseStore?.operationLocks?.leases?.["qa-venue"]
      ? JSON.parse(JSON.stringify(window.__qaFirebaseStore.operationLocks.leases["qa-venue"]))
      : undefined;
    const finishServerInfoBackup = window.__qaFirebaseStore?.[".info"] === undefined
      ? undefined
      : JSON.parse(JSON.stringify(window.__qaFirebaseStore[".info"]));
    const finishServerClock = window.__mini4wdFirebaseServerClockV279;
    const finishServerClockOffsetBackup = Number(finishServerClock?.offset?.() || 0);
    const finishOriginalDateNow = Date.now;
    const finishNullFirstPathsBackup = [...(window.__qaFirebaseNullFirstTransactionPathsV287 || [])];
    const finishNullFirstCountsBackup = { ...(window.__qaFirebaseNullFirstTransactionCountsV287 || {}) };
    let repairNullFirstTransactionCount = 0;
    let tournamentId = "";
    let canonicalTournamentId = "";
    let staleConflictId = "";
    let finishRecordId = "";
    let staleFalseHistoryId = "";
    let completedTerminalId = "";
    let snapshotRestoreId = "";
    let mixedGenerationSnapshotId = "";
    let exactVenueSnapshotId = "";
    let exactVenueCompetitorId = "";
    const exactSnapshotVenueId = "qa-snapshot-exact-venue";
    const currentDraftVenueId = "qa-current-venue";
    try {
      state = makeInitialState(3);
      state.inputText = "Finish A/QA\nFinish B/QB";
      state.tournament = {
        ...state.tournament,
        name: "QA Finish Sync Failure",
        venue: "QA Venue",
        venueId: "qa-venue",
        raceClass: "오픈",
        status: "finished",
        startedAtISO: new Date().toISOString(),
        endedAtISO: new Date().toISOString(),
        endedAtDisplay: formatDateTimeLocal(new Date())
      };
      state.updatedAt = Date.now();
      activeRoundIndex = 0;
      state.activeRoundIndex = 0;
      canonicalTournamentId = buildAutoTournamentId();
      tournamentId = "qa-recovered-noncanonical-live-v278";
      state.tournament.liveId = tournamentId;
      state.tournament.liveSignature = canonicalTournamentId;
      state.tournament.finishSyncRecord = makeTournamentRecord();
      finishRecordId = state.tournament.finishSyncRecord.id;
      firebaseTournamentId = tournamentId;
      localStorage.setItem("mini4wdTournamentId", tournamentId);
      localStorage.setItem("mini4wdActiveLiveId", tournamentId);
      localStorage.setItem("mini4wdActiveLiveSignature", canonicalTournamentId);
      window.__qaRejectFirebaseTransactionPaths = [`publicLive/${tournamentId}`];
      window.__qaFirebaseTransactionLog = [];

      const firstResult = await syncFinishedTournamentAndAdvanceV278("qa-finish-sync-failure-v278");
      const firstSyncTransactionLog = [...window.__qaFirebaseTransactionLog];
      const privatePendingWrittenBeforePublic = firstSyncTransactionLog.indexOf(`tournaments/${tournamentId}`) >= 0
        && firstSyncTransactionLog.indexOf(`tournaments/${tournamentId}`) < firstSyncTransactionLog.indexOf(`publicLive/${tournamentId}`);
      const pendingAfterFailure = Boolean(state.tournament.finishSyncPending);
      const statusAfterFailure = state.tournament.status;
      const syncErrorAfterFailure = state.tournament.finishSyncError || "";
      const remotePrivatePendingAfterFailure = Boolean(window.__qaFirebaseStore?.tournaments?.[tournamentId]?.state?.tournament?.finishSyncPending);
      const noHistoryBeforeTerminalPublic = Boolean(
        !window.__qaFirebaseStore?.privateResultLogs?.["qa-venue"]?.[finishRecordId]
        && !window.__qaFirebaseStore?.publicHistory?.[finishRecordId]
      );
      prepareNewTournamentFromFinished();
      const statusAfterBlockedPrepare = state.tournament.status;

      window.__qaRejectFirebaseTransactionPaths = [];
      const repairBridgeLeaseExpiredAt = firebaseServerNowV279() - 1000;
      window.__qaFirebaseStore.operationLocks = window.__qaFirebaseStore.operationLocks || {};
      window.__qaFirebaseStore.operationLocks.leases = window.__qaFirebaseStore.operationLocks.leases || {};
      window.__qaFirebaseStore.operationLocks.leases["qa-venue"] = {
        protocolVersion: 279,
        scope: "venue",
        venueId: "qa-venue",
        venueName: "QA Venue",
        uid: "qa-uid",
        email: "qa-venue@example.com",
        sessionId: window.__mini4wdOperatorSession?.sessionId || "",
        sessionLineageId: window.__mini4wdOperatorSession?.lineageId || "qa-finish-retry-lineage-v279",
        claimSequence: 640,
        fenceSequenceHighWater: 640,
        fenceToken: "qa-finish-retry-fence-v279",
        tournamentId,
        registryGeneration: String(state.tournament?.activeRegistryGeneration || ""),
        tournamentName: state.tournament?.name || "QA Finish Sync Failure",
        status: "running",
        reason: "qa-expired-finish-retry-v279",
        leaseUntil: repairBridgeLeaseExpiredAt,
        clientUpdatedAt: repairBridgeLeaseExpiredAt,
        updatedAt: repairBridgeLeaseExpiredAt,
        build: "qa-v279"
      };
      if (typeof refreshOperationLeaseV178 === "function") await refreshOperationLeaseV178();
      const repairBridgeLeaseExpiredBeforeRetry = Number(window.__qaFirebaseStore.operationLocks.leases["qa-venue"].leaseUntil || 0) < firebaseServerNowV279();
      const finishPublisherClientBase = finishOriginalDateNow();
      const finishPublisherRollbackNow = finishPublisherClientBase - 120000;
      const finishPublisherServerOffset = 240000;
      const finishForeignPublisherAt = finishPublisherClientBase + 60000;
      const finishForeignPublisherToken = "qa-foreign-future-finish-publisher-v279";
      const pendingRemoteFinish = window.__qaFirebaseStore?.tournaments?.[tournamentId]?.state
        || window.__qaFirebaseStore?.tournaments?.[tournamentId];
      pendingRemoteFinish.tournament.finishSyncPublisherToken = finishForeignPublisherToken;
      pendingRemoteFinish.tournament.finishSyncPublisherAt = finishForeignPublisherAt;
      window.__qaFirebaseStore[".info"] = {
        ...(window.__qaFirebaseStore[".info"] || {}),
        serverTimeOffset: finishPublisherServerOffset
      };
      Date.now = () => finishPublisherRollbackNow;
      const repairBridgeEvents = [];
      window.__qaFirebaseTransactionLog = [];
      window.__qaBeforeFirebaseTransaction = path => {
        if (![ `tournaments/${tournamentId}`, `publicLive/${tournamentId}` ].includes(path)) return;
        const pendingPrivate = window.__qaFirebaseStore?.tournaments?.[tournamentId]?.state || window.__qaFirebaseStore?.tournaments?.[tournamentId];
        repairBridgeEvents.push({
          path,
          status: pendingPrivate?.tournament?.status || "",
          pending: Boolean(pendingPrivate?.tournament?.finishSyncPending),
          publisherToken: String(pendingPrivate?.tournament?.finishSyncPublisherToken || ""),
          publisherAt: Number(pendingPrivate?.tournament?.finishSyncPublisherAt || 0)
        });
      };
      window.__qaFirebaseNullFirstTransactionPathsV287 = [`tournaments/${tournamentId}`];
      window.__qaFirebaseNullFirstTransactionCountsV287[`tournaments/${tournamentId}`] = 0;
      const retryResult = await window.retryFinishSyncV278();
      repairNullFirstTransactionCount = Number(
        window.__qaFirebaseNullFirstTransactionCountsV287[`tournaments/${tournamentId}`] || 0
      );
      window.__qaFirebaseNullFirstTransactionPathsV287 = finishNullFirstPathsBackup;
      window.__qaBeforeFirebaseTransaction = null;
      const finishPublisherClockRefetched = Boolean(
        finishServerClock
        && Number(finishServerClock.offset()) === finishPublisherServerOffset
      );
      Date.now = finishOriginalDateNow;
      if (finishServerClock) {
        window.__qaFirebaseStore[".info"] = {
          ...(window.__qaFirebaseStore[".info"] || {}),
          serverTimeOffset: finishServerClockOffsetBackup
        };
        await finishServerClock.refresh(true);
      }
      if (finishServerInfoBackup === undefined) delete window.__qaFirebaseStore[".info"];
      else window.__qaFirebaseStore[".info"] = JSON.parse(JSON.stringify(finishServerInfoBackup));
      const repairBridgeTransactionLog = [...window.__qaFirebaseTransactionLog];
      const repairClaimIndex = repairBridgeTransactionLog.indexOf(`tournaments/${tournamentId}`);
      const repairPublicIndex = repairBridgeTransactionLog.indexOf(`publicLive/${tournamentId}`);
      const repairFinalizeIndex = repairBridgeTransactionLog.lastIndexOf(`tournaments/${tournamentId}`);
      const repairPublicEntry = repairBridgeEvents.find(event => event.path === `publicLive/${tournamentId}`) || null;
      const repairClaimEntry = repairBridgeEvents.filter(event => event.path === `tournaments/${tournamentId}`)[0] || null;
      const repairFinalizeEntry = repairBridgeEvents.filter(event => event.path === `tournaments/${tournamentId}`)[1] || null;
      const repairBridgePublisherClaimBeforeTerminalAndFinalize = Boolean(
        repairClaimIndex >= 0
        && repairPublicIndex > repairClaimIndex
        && repairFinalizeIndex > repairPublicIndex
        && repairPublicEntry?.status === "finished"
        && repairPublicEntry?.pending === true
        && repairPublicEntry?.publisherToken
        && repairFinalizeEntry?.publisherToken === repairPublicEntry.publisherToken
      );
      const finishFuturePublisherClaimReplaced = Boolean(
        finishPublisherClockRefetched
        && repairClaimEntry?.publisherToken === finishForeignPublisherToken
        && repairClaimEntry?.publisherAt === finishForeignPublisherAt
        && repairPublicEntry?.publisherToken
        && repairPublicEntry.publisherToken !== finishForeignPublisherToken
        && repairPublicEntry.publisherAt >= finishForeignPublisherAt
        && repairFinalizeEntry?.publisherToken === repairPublicEntry.publisherToken
        && repairFinalizeEntry?.publisherAt === repairPublicEntry.publisherAt
      );
      const remoteScanRecoveredPendingFinish = Boolean(
        window.__qaFirebaseStore?.tournaments?.[tournamentId]?.state?.tournament?.status === "finished"
        && window.__qaFirebaseStore?.tournaments?.[tournamentId]?.state?.tournament?.finishSyncPending === false
        && window.__qaFirebaseStore?.publicLive?.[tournamentId]?.status === "finished"
      );
      const historyPublishedAfterTerminalAcceptance = Boolean(
        window.__qaFirebaseStore?.privateResultLogs?.["qa-venue"]?.[finishRecordId]
        && window.__qaFirebaseStore?.publicHistory?.[finishRecordId]
      );
      const statusAfterRetry = state.tournament.status;
      const remotePrivate = window.__qaFirebaseStore?.tournaments?.[tournamentId]?.state;
      const remotePublic = window.__qaFirebaseStore?.publicLive?.[tournamentId];
      const repairBridgePublisherTokenCleared = Boolean(
        remotePrivate?.tournament?.finishSyncPending === false
        && !remotePrivate?.tournament?.finishSyncPublisherToken
        && !remotePrivate?.tournament?.finishSyncPublisherAt
      );
      const canonicalRemote = window.__qaFirebaseStore?.tournaments?.[canonicalTournamentId] || window.__qaFirebaseStore?.publicLive?.[canonicalTournamentId];

      // Simulate the original failed tab retrying after another session has
      // resumed the tournament. The semantic finish timestamp must stay old;
      // retry time itself must not make the stale finish look newer.
      staleConflictId = "qa-stale-local-finish-retry-v278";
      const staleTerminalAt = Date.now() - 120000;
      const newerRunningAt = Date.now() - 60000;
      const remoteRunningState = makeInitialState(3);
      remoteRunningState.inputText = "Resume A/QA\nResume B/QB";
      remoteRunningState.tournament = {
        ...remoteRunningState.tournament,
        name: "QA Newer Remote Resume",
        venue: "QA Venue",
        venueId: "qa-venue",
        raceClass: "오픈",
        status: "running",
        startedAtISO: new Date(staleTerminalAt - 60000).toISOString(),
        liveId: staleConflictId,
        liveSignature: ""
      };
      const staleCanonicalSignature = (() => {
        const previousState = state;
        state = remoteRunningState;
        try { return buildAutoTournamentId(); }
        finally { state = previousState; }
      })();
      remoteRunningState.tournament.liveSignature = staleCanonicalSignature;
      remoteRunningState.updatedAt = newerRunningAt;
      remoteRunningState.activeRoundIndex = 0;
      // Keep this as a legacy flat record: a child /state transaction would
      // blindly create stale terminal state and mask the newer flat runner.
      window.__qaFirebaseStore.tournaments[staleConflictId] = JSON.parse(JSON.stringify(remoteRunningState));
      window.__qaFirebaseStore.publicLive[staleConflictId] = {
        id: staleConflictId,
        status: "running",
        live: true,
        updatedAt: newerRunningAt,
        state: makePublicStatePayload(remoteRunningState)
      };
      window.__qaFirebaseStore.activeTournaments["qa-venue"] = {
        venueId: "qa-venue",
        tournamentId: staleConflictId,
        status: "running",
        updatedAt: newerRunningAt
      };
      state = normalizeImportedState(remoteRunningState);
      // Queue the installed v104 batcher while still running, then transition
      // locally to pending before its 220ms timer fires.
      queueFirebaseSave();
      state.tournament.status = "finished";
      state.tournament.finishSyncPending = true;
      state.tournament.finishSyncTerminalUpdatedAt = staleTerminalAt;
      state.tournament.finishSyncPreviousUpdatedAt = staleTerminalAt - 1000;
      state.tournament.finishSyncPreviousEndedAtISO = "";
      state.tournament.finishSyncPreviousEndedAtDisplay = "";
      state.tournament.finishSyncPreviousLiveStopped = false;
      state.tournament.finishSyncPreviousFirebaseAutoSave = true;
      staleFalseHistoryId = "qa-stale-finish-history-v278";
      state.tournament.finishSyncRecord = {
        id: staleFalseHistoryId,
        venueId: "qa-venue",
        venueName: "QA Venue",
        tournamentName: "Stale false terminal",
        rows: []
      };
      state.tournament.endedAtISO = new Date(staleTerminalAt).toISOString();
      state.tournament.endedAtDisplay = formatDateTimeLocal(new Date(staleTerminalAt));
      // A pagehide/save may have refreshed this local field after the finish.
      // finishSyncTerminalUpdatedAt remains the authoritative comparison time.
      state.updatedAt = Date.now();
      firebaseTournamentId = staleConflictId;
      localStorage.setItem("mini4wdTournamentId", staleConflictId);
      localStorage.setItem("mini4wdActiveLiveId", staleConflictId);
      localStorage.setItem("mini4wdActiveLiveSignature", staleCanonicalSignature);
      renderOperator();
      const pendingCancelHidden = !Array.from(document.querySelectorAll("button"))
        .some(button => button.textContent?.trim() === "종료 취소");
      const pendingPublicFallbackBlocked = await forcePublishPublicLiveV50("qa-pending-public-fallback-v278") === false;
      await new Promise(resolve => setTimeout(resolve, 950));
      const renderAutosaveHonorsNewerRunning = Boolean(
        pendingPublicFallbackBlocked
        &&
        state.tournament.status === "finished"
        && state.tournament.finishSyncPending === true
        && (window.__qaFirebaseStore?.tournaments?.[staleConflictId]?.state || window.__qaFirebaseStore?.tournaments?.[staleConflictId])?.tournament?.status === "running"
        && Number((window.__qaFirebaseStore?.tournaments?.[staleConflictId]?.state || window.__qaFirebaseStore?.tournaments?.[staleConflictId])?.updatedAt) === newerRunningAt
        && window.__qaFirebaseStore?.publicLive?.[staleConflictId]?.status === "running"
        && Number(window.__qaFirebaseStore?.publicLive?.[staleConflictId]?.updatedAt) === newerRunningAt
      );
      window.__qaFirebaseTransactionLog = [];
      const staleLocalRetryResult = await window.retryFinishSyncV278();
      const staleLocalRetryTransactionLog = [...window.__qaFirebaseTransactionLog];
      const staleConflictPrivate = window.__qaFirebaseStore?.tournaments?.[staleConflictId]?.state || window.__qaFirebaseStore?.tournaments?.[staleConflictId];
      const staleConflictPublic = window.__qaFirebaseStore?.publicLive?.[staleConflictId];
      const staleLocalRetryDebug = {
        result: staleLocalRetryResult,
        localStatus: state.tournament.status,
        localPending: Boolean(state.tournament.finishSyncPending),
        localUpdatedAt: Number(state.updatedAt),
        privateStatus: staleConflictPrivate?.tournament?.status || "",
        privateUpdatedAt: Number(staleConflictPrivate?.updatedAt),
        publicStatus: staleConflictPublic?.status || "",
        publicUpdatedAt: Number(staleConflictPublic?.updatedAt),
        registryTournamentId: window.__qaFirebaseStore?.activeTournaments?.["qa-venue"]?.tournamentId || "",
        expectedTournamentId: staleConflictId,
        expectedUpdatedAt: newerRunningAt,
        transactionLog: staleLocalRetryTransactionLog
      };
      const staleLocalRetryHonorsNewerRunning = Boolean(
        staleLocalRetryDebug.result === false
        && staleLocalRetryDebug.localStatus === "running"
        && staleLocalRetryDebug.localPending === false
        && staleLocalRetryDebug.localUpdatedAt >= newerRunningAt
        && staleLocalRetryDebug.privateStatus === "running"
        && staleLocalRetryDebug.privateUpdatedAt === newerRunningAt
        && staleLocalRetryDebug.publicStatus === "running"
        && staleLocalRetryDebug.publicUpdatedAt === newerRunningAt
        && staleLocalRetryDebug.registryTournamentId === staleConflictId
      );
      const staleTerminalCreatedNoFalseHistory = Boolean(
        !window.__qaFirebaseStore?.privateResultLogs?.["qa-venue"]?.[staleFalseHistoryId]
        && !window.__qaFirebaseStore?.publicHistory?.[staleFalseHistoryId]
      );
      const staleLocalRetryMadeNoTerminalWrites = Boolean(
        !staleLocalRetryTransactionLog.includes(`tournaments/${staleConflictId}`)
        && !staleLocalRetryTransactionLog.includes(`publicLive/${staleConflictId}`)
      );

      completedTerminalId = "qa-completed-terminal-generic-block-v278";
      const completedRemoteAt = Date.now() + 90000;
      const completedRemoteRunning = normalizeImportedState(remoteRunningState);
      completedRemoteRunning.tournament.liveId = completedTerminalId;
      completedRemoteRunning.tournament.liveSignature = staleCanonicalSignature;
      completedRemoteRunning.tournament.status = "running";
      completedRemoteRunning.tournament.activeRegistryGeneration = "completed-new-generation";
      completedRemoteRunning.updatedAt = completedRemoteAt;
      window.__qaFirebaseStore.tournaments[completedTerminalId] = {
        state: JSON.parse(JSON.stringify(completedRemoteRunning)),
        updatedAt: completedRemoteAt
      };
      window.__qaFirebaseStore.publicLive[completedTerminalId] = {
        id: completedTerminalId,
        registryGeneration: "completed-new-generation",
        status: "running",
        live: true,
        updatedAt: completedRemoteAt,
        state: makePublicStatePayload(completedRemoteRunning)
      };
      window.__qaFirebaseStore.activeTournaments["qa-venue"] = {
        venueId: "qa-venue",
        tournamentId: completedTerminalId,
        registryGeneration: "completed-new-generation",
        status: "running",
        updatedAt: completedRemoteAt
      };
      state = normalizeImportedState(completedRemoteRunning);
      state.tournament.status = "finished";
      state.tournament.finishSyncPending = false;
      state.tournament.finishSyncTerminalUpdatedAt = completedRemoteAt - 120000;
      state.tournament.activeRegistryGeneration = "completed-old-generation";
      state.updatedAt = Date.now();
      firebaseTournamentId = completedTerminalId;
      localStorage.setItem("mini4wdTournamentId", completedTerminalId);
      localStorage.setItem("mini4wdActiveLiveId", completedTerminalId);
      localStorage.setItem("mini4wdActiveLiveSignature", staleCanonicalSignature);
      renderOperator();
      queueFirebaseSave();
      const completedForceBlocked = await forceLiveBroadcastSync("qa-completed-terminal-v278") === false;
      const completedPublicBlocked = await forcePublishPublicLiveV50("qa-completed-terminal-public-v278") === false;
      await new Promise(resolve => setTimeout(resolve, 950));
      const completedPrivateAfter = window.__qaFirebaseStore?.tournaments?.[completedTerminalId]?.state;
      const completedPublicAfter = window.__qaFirebaseStore?.publicLive?.[completedTerminalId];
      const completedTerminalGenericSyncBlocked = Boolean(
        completedForceBlocked
        && completedPublicBlocked
        && completedPrivateAfter?.tournament?.status === "running"
        && Number(completedPrivateAfter?.updatedAt) === completedRemoteAt
        && completedPublicAfter?.status === "running"
        && Number(completedPublicAfter?.updatedAt) === completedRemoteAt
      );

      snapshotRestoreId = "qa-snapshot-terminal-resurrection-v278";
      const snapshotRunningState = normalizeImportedState(remoteRunningState);
      snapshotRunningState.tournament.liveId = snapshotRestoreId;
      snapshotRunningState.tournament.liveSignature = staleCanonicalSignature;
      snapshotRunningState.tournament.status = "running";
      snapshotRunningState.tournament.activeRegistryGeneration = "snapshot-generation";
      snapshotRunningState.updatedAt = Date.now() - 120000;
      const snapshotTerminalState = normalizeImportedState(snapshotRunningState);
      snapshotTerminalState.tournament.status = "finished";
      snapshotTerminalState.tournament.endedAtISO = new Date().toISOString();
      snapshotTerminalState.tournament.endedAtDisplay = formatDateTimeLocal(new Date());
      snapshotTerminalState.updatedAt = Date.now() + 120000;
      window.__qaFirebaseStore.tournaments[snapshotRestoreId] = {
        state: JSON.parse(JSON.stringify(snapshotTerminalState)),
        updatedAt: snapshotTerminalState.updatedAt
      };
      window.__qaFirebaseStore.publicLive[snapshotRestoreId] = {
        id: snapshotRestoreId,
        registryGeneration: "snapshot-generation",
        status: "finished",
        live: false,
        updatedAt: snapshotTerminalState.updatedAt,
        state: makePublicStatePayload(snapshotTerminalState)
      };
      delete window.__qaFirebaseStore.activeTournaments["qa-venue"];
      const snapshotKey = "qa-snapshot-terminal-resurrection-key-v278";
      const snapshotId = "qa-snapshot-terminal-resurrection-entry-v278";
      saveSnapshotMapV278({
        [snapshotKey]: {
          id: snapshotId,
          key: snapshotKey,
          tournamentId: snapshotRestoreId,
          label: "QA stale running snapshot",
          createdAt: new Date().toISOString(),
          state: JSON.parse(JSON.stringify(snapshotRunningState))
        }
      }, snapshotKey);
      state = normalizeImportedState(snapshotRunningState);
      firebaseTournamentId = snapshotRestoreId;
      localStorage.setItem("mini4wdTournamentId", snapshotRestoreId);
      localStorage.setItem("mini4wdActiveLiveId", snapshotRestoreId);
      localStorage.setItem("mini4wdActiveLiveSignature", staleCanonicalSignature);
      await restoreSnapshot(snapshotId);
      const snapshotRemoteAfter = window.__qaFirebaseStore?.tournaments?.[snapshotRestoreId]?.state;
      const snapshotPublicAfter = window.__qaFirebaseStore?.publicLive?.[snapshotRestoreId];
      const snapshotRestoreCannotReviveTerminal = Boolean(
        state.tournament?.status === "finished"
        && snapshotRemoteAfter?.tournament?.status === "finished"
        && Number(snapshotRemoteAfter?.updatedAt) === Number(snapshotTerminalState.updatedAt)
        && snapshotPublicAfter?.status === "finished"
        && snapshotPublicAfter?.live === false
        && !window.__qaFirebaseStore?.activeTournaments?.["qa-venue"]
      );

      state = normalizeImportedState(snapshotRunningState);
      firebaseTournamentId = snapshotRestoreId;
      localStorage.setItem("mini4wdTournamentId", snapshotRestoreId);
      localStorage.setItem("mini4wdActiveLiveId", snapshotRestoreId);
      localStorage.setItem("mini4wdActiveLiveSignature", staleCanonicalSignature);
      safeSetItem(OPERATOR_UNDO_STORAGE_KEY_V266, JSON.stringify({
        id: "qa-operator-undo-terminal-entry-v278",
        key: currentSnapshotKey(),
        tournamentId: snapshotRestoreId,
        label: "QA stale running undo",
        createdAt: new Date().toISOString(),
        activeRoundIndex: snapshotRunningState.activeRoundIndex || 0,
        state: JSON.parse(JSON.stringify(snapshotRunningState))
      }));
      await restoreOperatorUndoV266();
      const undoRemoteAfter = window.__qaFirebaseStore?.tournaments?.[snapshotRestoreId]?.state;
      const undoPublicAfter = window.__qaFirebaseStore?.publicLive?.[snapshotRestoreId];
      const operatorUndoCannotReviveTerminal = Boolean(
        state.tournament?.status === "finished"
        && undoRemoteAfter?.tournament?.status === "finished"
        && Number(undoRemoteAfter?.updatedAt) === Number(snapshotTerminalState.updatedAt)
        && undoPublicAfter?.status === "finished"
        && undoPublicAfter?.live === false
        && !window.__qaFirebaseStore?.activeTournaments?.["qa-venue"]
      );

      mixedGenerationSnapshotId = "qa-snapshot-mixed-generation-v278";
      const tokenizedCurrentState = normalizeImportedState(remoteRunningState);
      tokenizedCurrentState.tournament.name = "QA tokenized current instance";
      tokenizedCurrentState.tournament.liveId = mixedGenerationSnapshotId;
      tokenizedCurrentState.tournament.liveSignature = staleCanonicalSignature;
      tokenizedCurrentState.tournament.status = "running";
      tokenizedCurrentState.tournament.activeRegistryGeneration = "snapshot-current-generation";
      tokenizedCurrentState.updatedAt = Date.now() + 180000;
      window.__qaFirebaseStore.tournaments[mixedGenerationSnapshotId] = {
        state: JSON.parse(JSON.stringify(tokenizedCurrentState)),
        updatedAt: tokenizedCurrentState.updatedAt
      };
      window.__qaFirebaseStore.publicLive[mixedGenerationSnapshotId] = {
        id: mixedGenerationSnapshotId,
        registryGeneration: "snapshot-current-generation",
        status: "running",
        live: true,
        updatedAt: tokenizedCurrentState.updatedAt,
        state: makePublicStatePayload(tokenizedCurrentState)
      };
      window.__qaFirebaseStore.activeTournaments["qa-venue"] = {
        venueId: "qa-venue",
        tournamentId: mixedGenerationSnapshotId,
        registryGeneration: "snapshot-current-generation",
        status: "running",
        updatedAt: tokenizedCurrentState.updatedAt
      };
      const legacySnapshotState = normalizeImportedState(tokenizedCurrentState);
      legacySnapshotState.tournament.name = "QA legacy stale snapshot";
      delete legacySnapshotState.tournament.activeRegistryGeneration;
      legacySnapshotState.updatedAt = Date.now() - 180000;
      const mixedSnapshotKey = "qa-snapshot-mixed-generation-key-v278";
      const mixedSnapshotEntryId = "qa-snapshot-mixed-generation-entry-v278";
      saveSnapshotMapV278({
        [mixedSnapshotKey]: {
          id: mixedSnapshotEntryId,
          key: mixedSnapshotKey,
          tournamentId: mixedGenerationSnapshotId,
          label: "QA legacy generation snapshot",
          createdAt: new Date().toISOString(),
          state: JSON.parse(JSON.stringify(legacySnapshotState))
        }
      }, mixedSnapshotKey);
      state = normalizeImportedState(tokenizedCurrentState);
      firebaseTournamentId = mixedGenerationSnapshotId;
      localStorage.setItem("mini4wdTournamentId", mixedGenerationSnapshotId);
      localStorage.setItem("mini4wdActiveLiveId", mixedGenerationSnapshotId);
      localStorage.setItem("mini4wdActiveLiveSignature", staleCanonicalSignature);
      await restoreSnapshot(mixedSnapshotEntryId);
      const mixedRemoteAfter = window.__qaFirebaseStore?.tournaments?.[mixedGenerationSnapshotId]?.state;
      const mixedPublicAfter = window.__qaFirebaseStore?.publicLive?.[mixedGenerationSnapshotId];
      const snapshotRestoreRejectsLegacyGenerationMix = Boolean(
        state.tournament?.name === "QA tokenized current instance"
        && state.tournament?.activeRegistryGeneration === "snapshot-current-generation"
        && mixedRemoteAfter?.tournament?.name === "QA tokenized current instance"
        && Number(mixedRemoteAfter?.updatedAt) === Number(tokenizedCurrentState.updatedAt)
        && mixedPublicAfter?.registryGeneration === "snapshot-current-generation"
        && window.__qaFirebaseStore?.activeTournaments?.["qa-venue"]?.registryGeneration === "snapshot-current-generation"
      );
      safeSetItem(OPERATOR_UNDO_STORAGE_KEY_V266, JSON.stringify({
        id: "qa-undo-mixed-generation-entry-v278",
        key: currentSnapshotKey(),
        tournamentId: mixedGenerationSnapshotId,
        label: "QA legacy generation undo",
        createdAt: new Date().toISOString(),
        activeRoundIndex: legacySnapshotState.activeRoundIndex || 0,
        state: JSON.parse(JSON.stringify(legacySnapshotState))
      }));
      await restoreOperatorUndoV266();
      const mixedUndoRemoteAfter = window.__qaFirebaseStore?.tournaments?.[mixedGenerationSnapshotId]?.state;
      const mixedUndoPublicAfter = window.__qaFirebaseStore?.publicLive?.[mixedGenerationSnapshotId];
      const operatorUndoRejectsLegacyGenerationMix = Boolean(
        state.tournament?.name === "QA tokenized current instance"
        && state.tournament?.activeRegistryGeneration === "snapshot-current-generation"
        && mixedUndoRemoteAfter?.tournament?.name === "QA tokenized current instance"
        && Number(mixedUndoRemoteAfter?.updatedAt) === Number(tokenizedCurrentState.updatedAt)
        && mixedUndoPublicAfter?.registryGeneration === "snapshot-current-generation"
        && window.__qaFirebaseStore?.activeTournaments?.["qa-venue"]?.registryGeneration === "snapshot-current-generation"
      );

      exactVenueSnapshotId = "qa-snapshot-exact-claim-v278";
      exactVenueCompetitorId = "qa-snapshot-other-venue-competitor-v278";
      const exactGeneration = "snapshot-exact-generation";
      const exactRunningState = normalizeImportedState(remoteRunningState);
      exactRunningState.tournament.name = "QA exact venue snapshot";
      exactRunningState.tournament.venue = "QA Snapshot Exact Venue";
      exactRunningState.tournament.venueId = exactSnapshotVenueId;
      exactRunningState.tournament.liveId = exactVenueSnapshotId;
      exactRunningState.tournament.liveSignature = staleCanonicalSignature;
      exactRunningState.tournament.status = "running";
      exactRunningState.tournament.activeRegistryGeneration = exactGeneration;
      exactRunningState.updatedAt = Date.now() - 5000;
      const exactPublicState = makePublicStatePayload(exactRunningState);
      window.__qaFirebaseStore.tournaments[exactVenueSnapshotId] = {
        state: JSON.parse(JSON.stringify(exactRunningState)),
        updatedAt: exactRunningState.updatedAt
      };
      window.__qaFirebaseStore.publicLive[exactVenueSnapshotId] = {
        id: exactVenueSnapshotId,
        registryGeneration: exactGeneration,
        status: "running",
        live: true,
        updatedAt: exactRunningState.updatedAt,
        state: exactPublicState
      };
      window.__qaFirebaseStore.activeTournaments[exactSnapshotVenueId] = {
        venueId: exactSnapshotVenueId,
        tournamentId: exactVenueSnapshotId,
        registryGeneration: exactGeneration,
        status: "running",
        updatedAt: exactRunningState.updatedAt
      };

      const competitorState = normalizeImportedState(remoteRunningState);
      competitorState.tournament.name = "QA current venue competitor";
      competitorState.tournament.venue = "QA Current Venue";
      competitorState.tournament.venueId = currentDraftVenueId;
      competitorState.tournament.liveId = exactVenueCompetitorId;
      competitorState.tournament.status = "running";
      competitorState.tournament.activeRegistryGeneration = "snapshot-competitor-generation";
      competitorState.updatedAt = Date.now() - 4000;
      const competitorPublicState = makePublicStatePayload(competitorState);
      window.__qaFirebaseStore.tournaments[exactVenueCompetitorId] = {
        state: JSON.parse(JSON.stringify(competitorState)),
        updatedAt: competitorState.updatedAt
      };
      window.__qaFirebaseStore.publicLive[exactVenueCompetitorId] = {
        id: exactVenueCompetitorId,
        registryGeneration: "snapshot-competitor-generation",
        status: "running",
        live: true,
        updatedAt: competitorState.updatedAt,
        state: competitorPublicState
      };
      window.__qaFirebaseStore.activeTournaments[currentDraftVenueId] = {
        venueId: currentDraftVenueId,
        tournamentId: exactVenueCompetitorId,
        registryGeneration: "snapshot-competitor-generation",
        status: "running",
        updatedAt: competitorState.updatedAt
      };
      const exactSnapshotKey = "qa-snapshot-exact-venue-key-v278";
      const exactSnapshotEntryId = "qa-snapshot-exact-venue-entry-v278";
      saveSnapshotMapV278({
        [exactSnapshotKey]: {
          id: exactSnapshotEntryId,
          key: exactSnapshotKey,
          tournamentId: exactVenueSnapshotId,
          label: "QA exact venue running snapshot",
          createdAt: new Date().toISOString(),
          state: JSON.parse(JSON.stringify(exactRunningState))
        }
      }, exactSnapshotKey);
      dbVenueIdDraft = currentDraftVenueId;
      state = normalizeImportedState(competitorState);
      firebaseTournamentId = exactVenueCompetitorId;
      localStorage.setItem("mini4wdTournamentId", exactVenueCompetitorId);
      localStorage.setItem("mini4wdActiveLiveId", exactVenueCompetitorId);
      localStorage.setItem("mini4wdActiveLiveSignature", competitorState.tournament.liveSignature || exactVenueCompetitorId);
      const exactRegistryBefore = JSON.parse(JSON.stringify(window.__qaFirebaseStore.activeTournaments[exactSnapshotVenueId]));
      const exactRegistryStartedLegacy = Boolean(
        !exactRegistryBefore.protocolVersion
        && !exactRegistryBefore.uid
        && !exactRegistryBefore.fenceToken
        && !exactRegistryBefore.fenceSequence
      );
      window.__qaFirebaseTransactionLog = [];
      await restoreSnapshot(exactSnapshotEntryId);
      const exactClaimLog = [...window.__qaFirebaseTransactionLog];
      const exactRegistryAfter = window.__qaFirebaseStore?.activeTournaments?.[exactSnapshotVenueId];
      const exactLeaseAfter = window.__qaFirebaseStore?.operationLocks?.leases?.[exactSnapshotVenueId];
      const competitorRegistryAfter = window.__qaFirebaseStore?.activeTournaments?.[currentDraftVenueId];
      const snapshotRestoreClaimsExactVenue = Boolean(
        exactRegistryStartedLegacy
        && state.tournament?.status === "running"
        && state.tournament?.name === "QA exact venue snapshot"
        && state.tournament?.liveId === exactVenueSnapshotId
        && state.tournament?.venueId === exactSnapshotVenueId
        && exactRegistryAfter?.protocolVersion === 279
        && exactRegistryAfter?.tournamentId === exactVenueSnapshotId
        && exactRegistryAfter?.registryGeneration === exactGeneration
        && exactRegistryAfter?.uid === "qa-uid"
        && exactRegistryAfter?.fenceToken === exactLeaseAfter?.fenceToken
        && Number(exactRegistryAfter?.fenceSequence || 0) === Number(exactLeaseAfter?.claimSequence || 0)
        && Number(exactRegistryAfter?.fenceSequence || 0) > 0
        && competitorRegistryAfter?.tournamentId === exactVenueCompetitorId
        && competitorRegistryAfter?.registryGeneration === "snapshot-competitor-generation"
        && exactClaimLog.includes(`activeTournaments/${exactSnapshotVenueId}`)
      );
      const snapshotRestoreClaimsExactVenueDebug = {
        stateStatus: state.tournament?.status,
        stateName: state.tournament?.name,
        stateLiveId: state.tournament?.liveId,
        stateVenueId: state.tournament?.venueId,
        exactRegistryStartedLegacy,
        exactRegistryBefore,
        exactRegistryAfter,
        exactLeaseAfter,
        competitorRegistryAfter,
        exactClaimLog
      };
      const forceEndCanonicalId = buildAutoTournamentId();
      window.__qaFirebaseTransactionLog = [];
      await forceEndTournament();
      await new Promise(resolve => setTimeout(resolve, 25));
      const forceEndedPrivate = window.__qaFirebaseStore?.tournaments?.[exactVenueSnapshotId]?.state;
      const forceEndedPublic = window.__qaFirebaseStore?.publicLive?.[exactVenueSnapshotId];
      const forceEndUniqueIdClosedExactRemote = Boolean(
        exactVenueSnapshotId !== forceEndCanonicalId
        && forceEndedPrivate?.tournament?.status === "finished"
        && forceEndedPrivate?.tournament?.finishSyncPending !== true
        && forceEndedPublic?.status === "finished"
        && forceEndedPublic?.live === false
        && !window.__qaFirebaseStore?.activeTournaments?.[exactSnapshotVenueId]
        && state.tournament?.status === "draft"
        && firebaseTournamentId !== exactVenueSnapshotId
        && !window.__qaFirebaseStore?.tournaments?.[forceEndCanonicalId]
      );
      const forceEndUniqueIdDebug = {
        forceEndCanonicalId,
        exactVenueSnapshotId,
        privateStatus: forceEndedPrivate?.tournament?.status,
        privatePending: forceEndedPrivate?.tournament?.finishSyncPending,
        publicStatus: forceEndedPublic?.status,
        publicLive: forceEndedPublic?.live,
        active: window.__qaFirebaseStore?.activeTournaments?.[exactSnapshotVenueId] || null,
        localStatus: state.tournament?.status,
        localFirebaseId: firebaseTournamentId,
        transactionLog: [...window.__qaFirebaseTransactionLog]
      };
      return {
        firstResult,
        privatePendingWrittenBeforePublic,
        pendingAfterFailure,
        statusAfterFailure,
        statusAfterBlockedPrepare,
        syncErrorAfterFailure,
        remotePrivatePendingAfterFailure,
        remoteScanRecoveredPendingFinish,
        noHistoryBeforeTerminalPublic,
        historyPublishedAfterTerminalAcceptance,
        repairBridgeLeaseExpiredBeforeRetry,
        repairBridgePublisherClaimBeforeTerminalAndFinalize,
        finishPublisherClockRefetched,
        finishFuturePublisherClaimReplaced,
        repairBridgePublisherTokenCleared,
        repairBridgeSurvivedNullFirstCallbacks: repairNullFirstTransactionCount >= 2,
        repairNullFirstTransactionCount,
        repairBridgeTransactionLog,
        repairBridgeEvents,
        retryResult,
        statusAfterRetry,
        remotePrivateStatus: remotePrivate?.tournament?.status || "",
        remotePrivatePending: Boolean(remotePrivate?.tournament?.finishSyncPending),
        remotePublicStatus: remotePublic?.state?.tournament?.status || "",
        remotePublicLive: remotePublic?.live,
        recoveredLiveIdPreserved: remotePublic?.id === tournamentId && !canonicalRemote,
        renderAutosaveHonorsNewerRunning,
        pendingCancelHidden,
        pendingPublicFallbackBlocked,
        staleLocalRetryHonorsNewerRunning,
        staleTerminalCreatedNoFalseHistory,
        staleLocalRetryMadeNoTerminalWrites,
        completedTerminalGenericSyncBlocked,
        snapshotRestoreCannotReviveTerminal,
        operatorUndoCannotReviveTerminal,
        snapshotRestoreRejectsLegacyGenerationMix,
        operatorUndoRejectsLegacyGenerationMix,
        snapshotRestoreClaimsExactVenue,
        snapshotRestoreClaimsExactVenueDebug,
        forceEndUniqueIdClosedExactRemote,
        forceEndUniqueIdDebug,
        staleLocalRetryDebug,
        canonicalTournamentId
      };
    } finally {
      Date.now = finishOriginalDateNow;
      window.__qaBeforeFirebaseTransaction = null;
      window.__qaRejectFirebaseTransactionPaths = [];
      window.__qaFirebaseNullFirstTransactionPathsV287 = finishNullFirstPathsBackup;
      window.__qaFirebaseNullFirstTransactionCountsV287 = finishNullFirstCountsBackup;
      if (tournamentId) {
        delete window.__qaFirebaseStore?.tournaments?.[tournamentId];
        delete window.__qaFirebaseStore?.publicLive?.[tournamentId];
      }
      if (canonicalTournamentId) {
        delete window.__qaFirebaseStore?.tournaments?.[canonicalTournamentId];
        delete window.__qaFirebaseStore?.publicLive?.[canonicalTournamentId];
      }
      if (staleConflictId) {
        delete window.__qaFirebaseStore?.tournaments?.[staleConflictId];
        delete window.__qaFirebaseStore?.publicLive?.[staleConflictId];
      }
      if (completedTerminalId) {
        delete window.__qaFirebaseStore?.tournaments?.[completedTerminalId];
        delete window.__qaFirebaseStore?.publicLive?.[completedTerminalId];
      }
      if (snapshotRestoreId) {
        delete window.__qaFirebaseStore?.tournaments?.[snapshotRestoreId];
        delete window.__qaFirebaseStore?.publicLive?.[snapshotRestoreId];
      }
      if (mixedGenerationSnapshotId) {
        delete window.__qaFirebaseStore?.tournaments?.[mixedGenerationSnapshotId];
        delete window.__qaFirebaseStore?.publicLive?.[mixedGenerationSnapshotId];
      }
      if (exactVenueSnapshotId) {
        delete window.__qaFirebaseStore?.tournaments?.[exactVenueSnapshotId];
        delete window.__qaFirebaseStore?.publicLive?.[exactVenueSnapshotId];
      }
      if (exactVenueCompetitorId) {
        delete window.__qaFirebaseStore?.tournaments?.[exactVenueCompetitorId];
        delete window.__qaFirebaseStore?.publicLive?.[exactVenueCompetitorId];
      }
      delete window.__qaFirebaseStore?.activeTournaments?.[exactSnapshotVenueId];
      delete window.__qaFirebaseStore?.activeTournaments?.[currentDraftVenueId];
      if (finishRecordId) {
        delete window.__qaFirebaseStore?.privateResultLogs?.["qa-venue"]?.[finishRecordId];
        delete window.__qaFirebaseStore?.publicHistory?.[finishRecordId];
      }
      if (staleFalseHistoryId) {
        delete window.__qaFirebaseStore?.privateResultLogs?.["qa-venue"]?.[staleFalseHistoryId];
        delete window.__qaFirebaseStore?.publicHistory?.[staleFalseHistoryId];
      }
      if (activeRegistryBackup === undefined) delete window.__qaFirebaseStore?.activeTournaments?.["qa-venue"];
      else window.__qaFirebaseStore.activeTournaments["qa-venue"] = activeRegistryBackup;
      window.__qaFirebaseStore.operationLocks = window.__qaFirebaseStore.operationLocks || {};
      window.__qaFirebaseStore.operationLocks.leases = window.__qaFirebaseStore.operationLocks.leases || {};
      if (operationLeaseBackup === undefined) delete window.__qaFirebaseStore.operationLocks.leases["qa-venue"];
      else window.__qaFirebaseStore.operationLocks.leases["qa-venue"] = operationLeaseBackup;
      if (finishServerClock) {
        window.__qaFirebaseStore[".info"] = {
          ...(window.__qaFirebaseStore[".info"] || {}),
          serverTimeOffset: finishServerClockOffsetBackup
        };
        await finishServerClock.refresh(true);
      }
      if (finishServerInfoBackup === undefined) delete window.__qaFirebaseStore[".info"];
      else window.__qaFirebaseStore[".info"] = JSON.parse(JSON.stringify(finishServerInfoBackup));
      state = normalizeImportedState(backupState);
      activeRoundIndex = backupActiveRoundIndex;
      state.activeRoundIndex = backupActiveRoundIndex;
      firebaseTournamentId = backupFirebaseTournamentId;
      dbVenueIdDraft = backupDbVenueIdDraft;
      storageKeys.forEach(key => {
        const value = storageBackup[key];
        if (value == null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      });
      renderOperator();
    }
  });
  logs.push({ step: "finish-sync-failure-v278", info: { finishSyncFailureV278 } });
  if (finishSyncFailureV278.firstResult !== false || !finishSyncFailureV278.privatePendingWrittenBeforePublic || !finishSyncFailureV278.pendingAfterFailure || !finishSyncFailureV278.remotePrivatePendingAfterFailure || !finishSyncFailureV278.remoteScanRecoveredPendingFinish || !finishSyncFailureV278.noHistoryBeforeTerminalPublic || !finishSyncFailureV278.historyPublishedAfterTerminalAcceptance || !finishSyncFailureV278.repairBridgeLeaseExpiredBeforeRetry || !finishSyncFailureV278.repairBridgePublisherClaimBeforeTerminalAndFinalize || !finishSyncFailureV278.repairBridgeSurvivedNullFirstCallbacks || !finishSyncFailureV278.finishPublisherClockRefetched || !finishSyncFailureV278.finishFuturePublisherClaimReplaced || !finishSyncFailureV278.repairBridgePublisherTokenCleared || finishSyncFailureV278.statusAfterFailure !== "finished" || finishSyncFailureV278.statusAfterBlockedPrepare !== "finished") {
    failures.push(`finish sync failure advanced or lost retry state ${JSON.stringify(finishSyncFailureV278)}`);
  }
  if (!finishSyncFailureV278.syncErrorAfterFailure || finishSyncFailureV278.retryResult !== true || finishSyncFailureV278.statusAfterRetry !== "draft" || finishSyncFailureV278.remotePrivateStatus !== "finished" || finishSyncFailureV278.remotePrivatePending || finishSyncFailureV278.remotePublicStatus !== "finished" || finishSyncFailureV278.remotePublicLive !== false || !finishSyncFailureV278.recoveredLiveIdPreserved || !finishSyncFailureV278.renderAutosaveHonorsNewerRunning || !finishSyncFailureV278.pendingCancelHidden || !finishSyncFailureV278.staleLocalRetryHonorsNewerRunning || !finishSyncFailureV278.staleTerminalCreatedNoFalseHistory || !finishSyncFailureV278.staleLocalRetryMadeNoTerminalWrites || !finishSyncFailureV278.completedTerminalGenericSyncBlocked || !finishSyncFailureV278.snapshotRestoreCannotReviveTerminal || !finishSyncFailureV278.operatorUndoCannotReviveTerminal || !finishSyncFailureV278.snapshotRestoreRejectsLegacyGenerationMix || !finishSyncFailureV278.operatorUndoRejectsLegacyGenerationMix || !finishSyncFailureV278.snapshotRestoreClaimsExactVenue || !finishSyncFailureV278.forceEndUniqueIdClosedExactRemote) {
    failures.push(`finish sync retry did not converge ${JSON.stringify(finishSyncFailureV278)}`);
  }

  const localTerminalConflictConvergenceV278 = await page.evaluate(async () => {
    const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    const store = window.__qaFirebaseStore;
    const backup = {
      state: exportState(),
      activeRoundIndex,
      firebaseTournamentId,
      dbVenueIdDraft,
      tournaments: clone(store.tournaments),
      publicLive: clone(store.publicLive),
      activeTournaments: clone(store.activeTournaments),
      operationLocks: clone(store.operationLocks),
      privateResultLogs: clone(store.privateResultLogs),
      publicHistory: clone(store.publicHistory)
    };
    const storageKeys = [STORAGE_KEY, LOCAL_RESULT_LOGS_KEY, "mini4wdTournamentId", "mini4wdActiveLiveId", "mini4wdActiveLiveSignature"];
    const storageBackup = Object.fromEntries(storageKeys.map(key => [key, localStorage.getItem(key)]));
    const venueId = "qa-venue";
    const makeFinished = (id, generation, terminalAt, recordId, pending = false) => {
      const next = makeInitialState(3);
      next.inputText = "Conflict A/QA\nConflict B/QA";
      next.tournament = {
        ...next.tournament,
        name: `QA terminal ${id}`,
        venue: "QA Venue",
        venueId,
        status: "finished",
        liveId: id,
        liveSignature: `${id}-signature`,
        activeRegistryGeneration: generation,
        startedAtISO: new Date(terminalAt - 60000).toISOString(),
        endedAtISO: new Date(terminalAt).toISOString(),
        endedAtDisplay: formatDateTimeLocal(new Date(terminalAt)),
        finishSyncPending: pending,
        finishSyncTerminalUpdatedAt: terminalAt,
        finishSyncPreviousUpdatedAt: terminalAt - 1000,
        finishSyncRecord: {
          id: recordId,
          venueId,
          venueName: "QA Venue",
          tournamentName: `QA false history ${recordId}`,
          rows: []
        }
      };
      next.updatedAt = terminalAt;
      return next;
    };
    const makeDivergentPublic = (id, generation, terminalAt) => ({
      id,
      registryGeneration: generation,
      status: "finished",
      live: false,
      updatedAt: terminalAt,
      state: {
        tournament: {
          status: "finished",
          activeRegistryGeneration: generation,
          endedAtISO: new Date(terminalAt).toISOString()
        },
        updatedAt: terminalAt
      }
    });
    const installExactOwnership = async (id, generation, sequence) => {
      store.activeTournaments[venueId] = {
        venueId,
        tournamentId: id,
        registryGeneration: generation,
        status: "running",
        updatedAt: Date.now()
      };
      store.operationLocks = store.operationLocks || {};
      store.operationLocks.leases = store.operationLocks.leases || {};
      store.operationLocks.leases[venueId] = {
        scope: "venue",
        venueId,
        tournamentId: id,
        registryGeneration: generation,
        sessionId: window.__mini4wdOperatorSession?.sessionId || "",
        claimSequence: sequence,
        fenceSequenceHighWater: sequence,
        fenceToken: `qa-terminal-conflict-fence-${sequence}`,
        status: "running",
        leaseUntil: Date.now() + 60000,
        updatedAt: Date.now()
      };
      if (typeof refreshOperationLeaseV178 === "function") await refreshOperationLeaseV178();
    };
    const installLocal = next => {
      state = normalizeImportedState(next);
      activeRoundIndex = 0;
      state.activeRoundIndex = 0;
      firebaseTournamentId = next.tournament.liveId;
      dbVenueIdDraft = "";
      localStorage.setItem("mini4wdTournamentId", next.tournament.liveId);
      localStorage.setItem("mini4wdActiveLiveId", next.tournament.liveId);
      localStorage.setItem("mini4wdActiveLiveSignature", next.tournament.liveSignature);
      localStorage.removeItem(LOCAL_RESULT_LOGS_KEY);
    };
    try {
      const directId = "qa-local-divergent-terminal-v278";
      const directGeneration = "qa-local-divergent-generation-v278";
      const directRecordId = "qa-local-divergent-history-v278";
      const directAt = Date.now() - 30000;
      const directLocal = makeFinished(directId, directGeneration, directAt, directRecordId, false);
      installLocal(directLocal);
      delete store.tournaments[directId];
      store.publicLive[directId] = makeDivergentPublic(directId, directGeneration, directAt + 5000);
      await installExactOwnership(directId, directGeneration, 701);
      window.__qaFirebaseTransactionLog = [];
      const directResult = await syncFinishedTournamentAndAdvanceV278("qa-local-divergent-terminal-v278");
      await new Promise(resolve => setTimeout(resolve, 0));
      const directPrivate = store.tournaments?.[directId]?.state || store.tournaments?.[directId];
      const directPublic = store.publicLive?.[directId];
      const directLease = store.operationLocks?.leases?.[venueId];
      const directConvergedWithoutFalseHistory = Boolean(
        directResult === true
        && state.tournament?.status === "draft"
        && directPrivate?.tournament?.finishSyncPending === false
        && directPrivate?.tournament?.terminalSyncConflictV278?.reason === "divergent-terminal-public"
        && terminalAttemptIdentityV278(directPublic) !== terminalAttemptIdentityV278(directPrivate)
        && !store.privateResultLogs?.[venueId]?.[directRecordId]
        && !store.publicHistory?.[directRecordId]
        && !store.activeTournaments?.[venueId]
        && directLease?.status === "released"
      );

      const retryId = "qa-local-retired-retry-v278";
      const retryGeneration = "qa-local-retired-generation-v278";
      const retryRecordId = "qa-local-retired-history-v278";
      const retryAt = directAt + 1000;
      const retryLocal = makeFinished(retryId, retryGeneration, retryAt, retryRecordId, true);
      const retryRemote = clone(retryLocal);
      retryRemote.tournament.finishSyncPending = false;
      retryRemote.tournament.finishSyncError = "conflict retired";
      retryRemote.tournament.terminalSyncConflictV278 = {
        kind: "finish",
        reason: "divergent-terminal-public",
        privateAttemptId: terminalAttemptIdentityV278(retryRemote),
        publicAttemptId: new Date(retryAt + 5000).toISOString(),
        detectedAt: new Date().toISOString()
      };
      installLocal(retryLocal);
      store.tournaments[retryId] = { state: clone(retryRemote), updatedAt: retryRemote.updatedAt };
      store.publicLive[retryId] = makeDivergentPublic(retryId, retryGeneration, retryAt + 5000);
      await installExactOwnership(retryId, retryGeneration, 702);
      window.__qaFirebaseTransactionLog = [];
      const retryResult = await syncFinishedTournamentAndAdvanceV278("qa-local-retired-retry-v278");
      await new Promise(resolve => setTimeout(resolve, 0));
      const retryTransactionLog = [...window.__qaFirebaseTransactionLog];
      const retiredRetryConvergedWithoutRepending = Boolean(
        retryResult === true
        && state.tournament?.status === "draft"
        && store.tournaments?.[retryId]?.state?.tournament?.finishSyncPending === false
        && !retryTransactionLog.includes(`tournaments/${retryId}`)
        && !retryTransactionLog.includes(`publicLive/${retryId}`)
        && !store.privateResultLogs?.[venueId]?.[retryRecordId]
        && !store.publicHistory?.[retryRecordId]
        && !store.activeTournaments?.[venueId]
        && store.operationLocks?.leases?.[venueId]?.status === "released"
      );

      const manualId = "qa-manual-retired-terminal-v278";
      const manualGeneration = "qa-manual-retired-generation-v278";
      const manualRecordId = "qa-manual-retired-history-v278";
      const manualAt = retryAt + 1000;
      const manualState = makeFinished(manualId, manualGeneration, manualAt, manualRecordId, false);
      manualState.tournament.terminalSyncConflictV278 = {
        kind: "finish",
        reason: "divergent-terminal-public",
        privateAttemptId: terminalAttemptIdentityV278(manualState),
        publicAttemptId: new Date(manualAt + 5000).toISOString(),
        detectedAt: new Date().toISOString()
      };
      installLocal(manualState);
      store.tournaments[manualId] = { state: clone(manualState), updatedAt: manualState.updatedAt };
      await installExactOwnership(manualId, manualGeneration, 703);
      await prepareNewTournamentFromFinished();
      await new Promise(resolve => setTimeout(resolve, 0));
      const manualRolloverSkippedConflictHistory = Boolean(
        state.tournament?.status === "draft"
        && !store.privateResultLogs?.[venueId]?.[manualRecordId]
        && !store.publicHistory?.[manualRecordId]
        && !store.activeTournaments?.[venueId]
        && store.operationLocks?.leases?.[venueId]?.status === "released"
      );
      return {
        directConvergedWithoutFalseHistory,
        retiredRetryConvergedWithoutRepending,
        manualRolloverSkippedConflictHistory,
        directResult,
        retryResult,
        directConflict: directPrivate?.tournament?.terminalSyncConflictV278 || null,
        directLease,
        retryTransactionLog
      };
    } finally {
      window.__qaBeforeFirebaseTransaction = null;
      window.__qaRejectFirebaseTransactionPaths = [];
      store.tournaments = backup.tournaments;
      store.publicLive = backup.publicLive;
      store.activeTournaments = backup.activeTournaments;
      store.operationLocks = backup.operationLocks;
      store.privateResultLogs = backup.privateResultLogs;
      store.publicHistory = backup.publicHistory;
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
      renderOperator();
    }
  });
  logs.push({ step: "local-terminal-conflict-convergence-v278", info: { localTerminalConflictConvergenceV278 } });
  if (!localTerminalConflictConvergenceV278.directConvergedWithoutFalseHistory || !localTerminalConflictConvergenceV278.retiredRetryConvergedWithoutRepending || !localTerminalConflictConvergenceV278.manualRolloverSkippedConflictHistory) {
    failures.push(`local terminal conflict did not converge safely ${JSON.stringify(localTerminalConflictConvergenceV278)}`);
  }

  const optionalKeyFallbackV278 = await page.evaluate(async () => {
    const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    const store = window.__qaFirebaseStore;
    const backup = {
      state: exportState(),
      activeRoundIndex,
      firebaseTournamentId,
      dbVenueIdDraft,
      malformedTournament: clone(store.tournaments?.["qa-missing-venue-v278"]),
      malformedPublic: clone(store.publicLive?.["qa-missing-venue-v278"]),
      defaultActive: clone(store.activeTournaments?.default),
      exactLease: clone(store.operationLocks?.leases?.["qa-venue"])
    };
    const storageKeys = ["mini4wdTournamentId", "mini4wdActiveLiveId", "mini4wdActiveLiveSignature"];
    const storageBackup = Object.fromEntries(storageKeys.map(key => [key, localStorage.getItem(key)]));
    try {
      state = makeInitialState(3);
      state.tournament.name = "QA Optional Key Fallback";
      state.tournament.venue = "QA Venue";
      state.tournament.venueId = "";
      state.tournament.liveId = "";
      state.tournament.status = "draft";
      dbVenueIdDraft = "";
      firebaseTournamentId = "";
      storageKeys.forEach(key => localStorage.removeItem(key));
      const freshAdminDraftUsesVenueName = currentVenueId() === "qa-venue";

      state.tournament.status = "running";
      state.tournament.startedAtISO = new Date().toISOString();
      const legacyRunningId = getWritableTournamentIdV278(state);
      const legacyRunningPublicId = makePublicLivePayload(exportState()).id;
      const legacyRunningBlankIdAvoidsDefault = Boolean(
        legacyRunningId
        && legacyRunningId !== "default"
        && legacyRunningPublicId === legacyRunningId
        && state.tournament.liveId === legacyRunningId
      );

      state.tournament.status = "finished";
      state.tournament.liveId = "";
      state.tournament.endedAtISO = new Date().toISOString();
      firebaseTournamentId = "";
      storageKeys.forEach(key => localStorage.removeItem(key));
      const legacyTerminalId = getWritableTournamentIdV278(state);
      const legacyTerminalPublicId = makePublicLivePayload(exportState()).id;
      const legacyTerminalBlankIdAvoidsDefault = Boolean(
        legacyTerminalId
        && legacyTerminalId !== "default"
        && legacyTerminalPublicId === legacyTerminalId
      );

      const malformedId = "qa-missing-venue-v278";
      const malformed = makeInitialState(3);
      malformed.tournament = {
        ...malformed.tournament,
        name: "QA malformed venue",
        venue: "",
        venueId: "",
        venueName: "",
        status: "running",
        liveId: malformedId,
        activeRegistryGeneration: "qa-missing-venue-generation-v278"
      };
      malformed.updatedAt = Date.now();
      store.tournaments[malformedId] = { state: clone(malformed), updatedAt: malformed.updatedAt };
      store.publicLive[malformedId] = {
        id: malformedId,
        registryGeneration: malformed.tournament.activeRegistryGeneration,
        status: "running",
        live: true,
        updatedAt: malformed.updatedAt,
        state: makePublicStatePayload(malformed)
      };
      store.activeTournaments.default = {
        venueId: "default",
        tournamentId: malformedId,
        registryGeneration: malformed.tournament.activeRegistryGeneration,
        status: "running",
        updatedAt: malformed.updatedAt
      };
      const malformedVerification = await readVerifiedRunningTournamentV278(initFirebase(), malformedId);
      const malformedVenueRejectedBeforeDefaultRegistry = Boolean(
        malformedVerification.valid === false
        && malformedVerification.reason === "missing-venue"
      );
      store.operationLocks = store.operationLocks || {};
      store.operationLocks.leases = store.operationLocks.leases || {};
      store.operationLocks.leases["qa-venue"] = {
        scope: "venue",
        venueId: "qa-venue",
        tournamentId: "qa-new-overlap-target-v278",
        registryGeneration: "qa-new-overlap-generation-v278",
        sessionId: window.__mini4wdOperatorSession?.sessionId || "",
        claimSequence: 880,
        fenceSequenceHighWater: 880,
        fenceToken: "qa-new-overlap-fence-v278",
        status: "running",
        leaseUntil: Date.now() + 60000,
        updatedAt: Date.now()
      };
      await releaseClaimedOperationLeaseExactV278(
        "qa-venue",
        "qa-old-overlap-target-v278",
        "qa-old-overlap-generation-v278"
      );
      const overlapLease = store.operationLocks?.leases?.["qa-venue"];
      const staleCleanupPreservedNewExactLease = Boolean(
        overlapLease?.tournamentId === "qa-new-overlap-target-v278"
        && overlapLease?.registryGeneration === "qa-new-overlap-generation-v278"
        && overlapLease?.sessionId === (window.__mini4wdOperatorSession?.sessionId || "")
        && overlapLease?.status === "running"
      );
      return {
        freshAdminDraftUsesVenueName,
        legacyRunningBlankIdAvoidsDefault,
        legacyTerminalBlankIdAvoidsDefault,
        malformedVenueRejectedBeforeDefaultRegistry,
        staleCleanupPreservedNewExactLease,
        legacyRunningId,
        legacyRunningPublicId,
        legacyTerminalId,
        legacyTerminalPublicId,
        malformedReason: malformedVerification.reason
      };
    } finally {
      const restore = (collection, key, value) => value === undefined ? delete collection[key] : (collection[key] = value);
      restore(store.tournaments, "qa-missing-venue-v278", backup.malformedTournament);
      restore(store.publicLive, "qa-missing-venue-v278", backup.malformedPublic);
      restore(store.activeTournaments, "default", backup.defaultActive);
      store.operationLocks = store.operationLocks || {};
      store.operationLocks.leases = store.operationLocks.leases || {};
      restore(store.operationLocks.leases, "qa-venue", backup.exactLease);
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
  logs.push({ step: "optional-key-fallback-v278", info: { optionalKeyFallbackV278 } });
  if (!optionalKeyFallbackV278.freshAdminDraftUsesVenueName || !optionalKeyFallbackV278.legacyRunningBlankIdAvoidsDefault || !optionalKeyFallbackV278.legacyTerminalBlankIdAvoidsDefault || !optionalKeyFallbackV278.malformedVenueRejectedBeforeDefaultRegistry || !optionalKeyFallbackV278.staleCleanupPreservedNewExactLease) {
    failures.push(`optional venue/live key fell through to default sentinel ${JSON.stringify(optionalKeyFallbackV278)}`);
  }

  const currentAutoCloseExactLeaseReleaseV278 = await page.evaluate(async () => {
    const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    const store = window.__qaFirebaseStore;
    const backup = {
      state: exportState(),
      activeRoundIndex,
      firebaseTournamentId,
      dbVenueIdDraft,
      tournaments: clone(store.tournaments),
      publicLive: clone(store.publicLive),
      activeTournaments: clone(store.activeTournaments),
      operationLocks: clone(store.operationLocks),
      privateResultLogs: clone(store.privateResultLogs),
      publicHistory: clone(store.publicHistory)
    };
    const storageKeys = [STORAGE_KEY, LOCAL_SNAPSHOT_KEY, LOCAL_RESULT_LOGS_KEY, "mini4wdTournamentId", "mini4wdActiveLiveId", "mini4wdActiveLiveSignature"];
    const storageBackup = Object.fromEntries(storageKeys.map(key => [key, localStorage.getItem(key)]));
    const id = "qa-current-auto-close-lease-v278";
    const venueId = "qa-venue";
    const generation = "qa-current-auto-close-generation-v278";
    const fenceToken = "qa-current-auto-close-fence-v278";
    const fenceSequence = 991;
    try {
      const staleAt = Date.now() - (61 * 60 * 1000);
      const running = makeInitialState(3);
      running.inputText = "Auto Close A/QA\nAuto Close B/QA";
      running.settings = { ...running.settings, firebaseAutoSave: true };
      running.tournament = {
        ...running.tournament,
        name: "QA Current Auto Close Lease",
        venue: "QA Venue",
        venueId,
        status: "running",
        liveId: id,
        liveSignature: `${id}-signature`,
        activeRegistryGeneration: generation,
        liveWriteFenceV278: fenceToken,
        liveWriteFenceSequenceV278: fenceSequence,
        startedAtISO: new Date(staleAt - 60000).toISOString()
      };
      running.updatedAt = staleAt;
      state = normalizeImportedState(running);
      activeRoundIndex = 0;
      state.activeRoundIndex = 0;
      firebaseTournamentId = id;
      dbVenueIdDraft = "";
      localStorage.setItem("mini4wdTournamentId", id);
      localStorage.setItem("mini4wdActiveLiveId", id);
      localStorage.setItem("mini4wdActiveLiveSignature", running.tournament.liveSignature);
      store.tournaments[id] = { state: clone(running), updatedAt: staleAt };
      store.publicLive[id] = makePublicLivePayload(running);
      store.activeTournaments[venueId] = {
        venueId,
        venueName: "QA Venue",
        tournamentId: id,
        registryGeneration: generation,
        tournamentName: running.tournament.name,
        status: "running",
        updatedAt: staleAt
      };
      store.operationLocks = store.operationLocks || {};
      store.operationLocks.leases = store.operationLocks.leases || {};
      store.operationLocks.leases[venueId] = {
        scope: "venue",
        venueId,
        tournamentId: id,
        registryGeneration: generation,
        sessionId: window.__mini4wdOperatorSession?.sessionId || "",
        claimSequence: fenceSequence,
        fenceSequenceHighWater: fenceSequence,
        fenceToken,
        status: "running",
        leaseUntil: Date.now() + 60000,
        updatedAt: Date.now()
      };
      if (typeof refreshOperationLeaseV178 === "function") await refreshOperationLeaseV178();
      const result = await window.closeCurrentTournamentV135("qa-current-auto-close-exact-lease-v278");
      await new Promise(resolve => setTimeout(resolve, 0));
      const privateState = store.tournaments?.[id]?.state || store.tournaments?.[id];
      const publicState = store.publicLive?.[id];
      const lease = store.operationLocks?.leases?.[venueId];
      return {
        result,
        privateStatus: privateState?.tournament?.status || "",
        privatePending: Boolean(privateState?.tournament?.finishSyncPending),
        publicStatus: publicState?.status || publicState?.state?.tournament?.status || "",
        activeRemoved: !store.activeTournaments?.[venueId],
        leaseReleased: Boolean(
          lease?.tournamentId === id
          && lease?.registryGeneration === generation
          && lease?.status === "released"
          && !lease?.sessionId
          && Number(lease?.leaseUntil || 0) === 0
        )
      };
    } finally {
      store.tournaments = backup.tournaments;
      store.publicLive = backup.publicLive;
      store.activeTournaments = backup.activeTournaments;
      store.operationLocks = backup.operationLocks;
      store.privateResultLogs = backup.privateResultLogs;
      store.publicHistory = backup.publicHistory;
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
  logs.push({ step: "current-auto-close-exact-lease-release-v278", info: { currentAutoCloseExactLeaseReleaseV278 } });
  if (currentAutoCloseExactLeaseReleaseV278.result !== true || currentAutoCloseExactLeaseReleaseV278.privateStatus !== "finished" || currentAutoCloseExactLeaseReleaseV278.privatePending || currentAutoCloseExactLeaseReleaseV278.publicStatus !== "finished" || !currentAutoCloseExactLeaseReleaseV278.activeRemoved || !currentAutoCloseExactLeaseReleaseV278.leaseReleased) {
    failures.push(`current auto-close left stale ownership ${JSON.stringify(currentAutoCloseExactLeaseReleaseV278)}`);
  }

  const manualFinishLeasePreflightV279 = await page.evaluate(async () => {
    const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    const store = window.__qaFirebaseStore;
    const backup = {
      state: exportState(),
      activeRoundIndex,
      firebaseTournamentId,
      dbVenueIdDraft,
      tournaments: clone(store.tournaments),
      publicLive: clone(store.publicLive),
      activeTournaments: clone(store.activeTournaments),
      operationLocks: clone(store.operationLocks),
      privateResultLogs: clone(store.privateResultLogs),
      publicHistory: clone(store.publicHistory)
    };
    const storageKeys = [STORAGE_KEY, LOCAL_SNAPSHOT_KEY, LOCAL_RESULT_LOGS_KEY, "mini4wdTournamentId", "mini4wdActiveLiveId", "mini4wdActiveLiveSignature"];
    const storageBackup = Object.fromEntries(storageKeys.map(key => [key, localStorage.getItem(key)]));
    const sessionId = window.__mini4wdOperatorSession?.sessionId || "";
    const sessionLineageId = window.__mini4wdOperatorSession?.lineageId || "qa-lineage-v279";
    const now = () => window.__mini4wdFirebaseServerClockV279?.now?.() || Date.now();
    const originalConfirm = window.confirm;
    const manualFinishNullFirstPathsBackup = [...(window.__qaFirebaseNullFirstTransactionPathsV287 || [])];
    const manualFinishNullFirstCountsBackup = { ...(window.__qaFirebaseNullFirstTransactionCountsV287 || {}) };

    const makeRunning = ({ id, venueId, generation, fenceToken, fenceSequence, ready, updatedAt }) => {
      const next = makeInitialState(3);
      const winner = { id: `${id}-winner`, name: "Finish Winner", nickname: "Winner", team: "QA", lane: 1 };
      const runnerUp = { id: `${id}-runner-up`, name: "Finish Runner Up", nickname: "Runner Up", team: "QA", lane: 2 };
      next.inputText = "Finish Winner/QA\nFinish Runner Up/QA";
      next.settings = { ...next.settings, laneCount: 3, matchMode: "basic", firebaseAutoSave: true };
      next.tournament = {
        ...next.tournament,
        name: `QA Manual Finish ${id}`,
        venue: `QA Venue ${venueId}`,
        venueId,
        raceClass: "오픈",
        status: "running",
        liveId: id,
        liveSignature: `${id}-signature`,
        recordId: `${id}-history`,
        activeRegistryGeneration: generation,
        liveWriteFenceV278: fenceToken,
        liveWriteFenceSequenceV278: fenceSequence,
        startedAtISO: new Date(updatedAt - 60000).toISOString()
      };
      next.finalRace = ready ? {
        id: `${id}-final`,
        type: "final",
        groups: [{
          id: `${id}-final-group`,
          name: "결승",
          slots: [winner, runnerUp],
          advanceIds: [winner.id]
        }]
      } : null;
      next.broadcast = { mode: "final" };
      next.activeRoundIndex = 0;
      next.updatedAt = updatedAt;
      return normalizeImportedState(next);
    };

    const installRunning = async ({ id, venueId, generation, fenceToken, fenceSequence, localReady = true, remoteReady = true, remoteNewer = false, foreignSession = false }) => {
      const localUpdatedAt = now() - 5000;
      const remoteUpdatedAt = remoteNewer ? localUpdatedAt + 2000 : localUpdatedAt;
      const local = makeRunning({ id, venueId, generation, fenceToken, fenceSequence, ready: localReady, updatedAt: localUpdatedAt });
      const remote = makeRunning({ id, venueId, generation, fenceToken, fenceSequence, ready: remoteReady, updatedAt: remoteUpdatedAt });
      state = normalizeImportedState(local);
      activeRoundIndex = 0;
      state.activeRoundIndex = 0;
      firebaseTournamentId = id;
      dbVenueIdDraft = "";
      localStorage.setItem("mini4wdTournamentId", id);
      localStorage.setItem("mini4wdActiveLiveId", id);
      localStorage.setItem("mini4wdActiveLiveSignature", local.tournament.liveSignature);
      persistCurrentState();
      store.tournaments[id] = tournamentRecordWithStateV278(null, clone(remote));
      store.publicLive[id] = makePublicLivePayload(remote);
      store.activeTournaments[venueId] = {
        protocolVersion: 279,
        venueId,
        venueName: remote.tournament.venue,
        uid: "qa-uid",
        tournamentId: id,
        registryGeneration: generation,
        tournamentName: remote.tournament.name,
        status: "running",
        fenceToken,
        fenceSequence,
        updatedAt: remoteUpdatedAt
      };
      store.operationLocks = store.operationLocks || {};
      store.operationLocks.leases = store.operationLocks.leases || {};
      store.operationLocks.leases[venueId] = {
        protocolVersion: 279,
        scope: "venue",
        venueId,
        venueName: remote.tournament.venue,
        uid: "qa-uid",
        email: "qa-venue@example.com",
        sessionId: foreignSession ? `${sessionId}-foreign` : sessionId,
        sessionLineageId: foreignSession ? `${sessionLineageId}-foreign` : sessionLineageId,
        claimSequence: fenceSequence,
        fenceSequenceHighWater: fenceSequence,
        fenceToken,
        tournamentId: id,
        registryGeneration: generation,
        tournamentName: remote.tournament.name,
        status: "running",
        reason: "qa-manual-finish-preflight-v279",
        leaseUntil: now() + 60000,
        clientUpdatedAt: now(),
        updatedAt: now(),
        build: "qa-v279"
      };
      await refreshOperationLeaseV178();
      return { local, remote };
    };

    const historyFor = id => ({
      privateRecord: Object.values(store.privateResultLogs || {}).flatMap(records => Object.values(records || {})).find(record => record?.sourceTournamentId === id) || null,
      publicRecord: Object.values(store.publicHistory || {}).find(record => record?.sourceTournamentId === id) || null
    });

    try {
      const success = {
        id: "qa-manual-finish-renew-v279",
        venueId: "qa-manual-finish-renew-venue-v279",
        generation: "qa-manual-finish-renew-generation-v279",
        fenceToken: "qa-manual-finish-renew-fence-v279",
        fenceSequence: 1201
      };
      await installRunning(success);
      // Keep the cached copy fresh while expiring the authoritative value to
      // reproduce the boundary between the synchronous UI guard and the
      // awaited server-side finish preflight.
      store.operationLocks.leases[success.venueId].leaseUntil = now() - 1000;
      const successEvents = [];
      window.__qaFirebaseTransactionLog = [];
      window.__qaBeforeFirebaseTransaction = path => {
        if (![ `operationLocks/leases/${success.venueId}`, `tournaments/${success.id}`, `publicLive/${success.id}` ].includes(path)) return;
        const privateState = store.tournaments?.[success.id]?.state || store.tournaments?.[success.id];
        const lease = store.operationLocks?.leases?.[success.venueId];
        successEvents.push({
          path,
          privateStatus: privateState?.tournament?.status || "",
          privatePending: Boolean(privateState?.tournament?.finishSyncPending),
          leaseSessionId: lease?.sessionId || "",
          leaseUntil: Number(lease?.leaseUntil || 0)
        });
      };
      window.__qaFirebaseNullFirstTransactionPathsV287 = [`tournaments/${success.id}`];
      window.__qaFirebaseNullFirstTransactionCountsV287[`tournaments/${success.id}`] = 0;
      await finishTournamentAsyncV116();
      await new Promise(resolve => setTimeout(resolve, 25));
      const successNullFirstTransactionCount = Number(
        window.__qaFirebaseNullFirstTransactionCountsV287[`tournaments/${success.id}`] || 0
      );
      window.__qaFirebaseNullFirstTransactionPathsV287 = manualFinishNullFirstPathsBackup;
      window.__qaBeforeFirebaseTransaction = null;
      const successLog = [...window.__qaFirebaseTransactionLog];
      const leaseIndex = successLog.indexOf(`operationLocks/leases/${success.venueId}`);
      const privateIndices = successLog.reduce((indices, path, index) => path === `tournaments/${success.id}` ? [...indices, index] : indices, []);
      const terminalEntry = successEvents.filter(event => event.path === `tournaments/${success.id}`)[1] || null;
      const publicEntry = successEvents.find(event => event.path === `publicLive/${success.id}`) || null;
      const successPrivateRecord = store.tournaments?.[success.id];
      const successPrivate = successPrivateRecord?.state || successPrivateRecord;
      const successPublic = store.publicLive?.[success.id];
      const successLease = store.operationLocks?.leases?.[success.venueId];
      const successHistory = historyFor(success.id);
      const expiredSameSessionRenewedBeforeTerminal = Boolean(
        leaseIndex >= 0
        && privateIndices.length >= 2
        && leaseIndex < privateIndices[1]
        && terminalEntry?.privateStatus === "running"
        && terminalEntry?.leaseSessionId === sessionId
        && terminalEntry.leaseUntil > now()
        && publicEntry?.privateStatus === "finished"
        && publicEntry?.privatePending === true
      );
      const successConverged = Boolean(
        successPrivateRecord?.protocolVersion === 279
        && successPrivate?.tournament?.status === "finished"
        && successPrivate?.tournament?.finishSyncPending !== true
        && successPublic?.status === "finished"
        && successPublic?.live === false
        && !store.activeTournaments?.[success.venueId]
        && successLease?.status === "released"
        && !successLease?.sessionId
        && Number(successLease?.leaseUntil || 0) === 0
        && successHistory.privateRecord?.id === success.id
        && successHistory.publicRecord?.id === success.id
        && state.tournament?.status === "draft"
      );

      const foreign = {
        id: "qa-manual-finish-foreign-v279",
        venueId: "qa-manual-finish-foreign-venue-v279",
        generation: "qa-manual-finish-foreign-generation-v279",
        fenceToken: "qa-manual-finish-foreign-fence-v279",
        fenceSequence: 1202,
        foreignSession: true
      };
      await installRunning(foreign);
      window.__qaFirebaseTransactionLog = [];
      await finishTournamentAsyncV116();
      await new Promise(resolve => setTimeout(resolve, 10));
      const foreignLog = [...window.__qaFirebaseTransactionLog];
      const foreignPrivate = store.tournaments?.[foreign.id]?.state || store.tournaments?.[foreign.id];
      const foreignPublic = store.publicLive?.[foreign.id];
      const foreignLease = store.operationLocks?.leases?.[foreign.venueId];
      const foreignHistory = historyFor(foreign.id);
      const foreignLeaseAbortedWithoutTerminalWrites = Boolean(
        state.tournament?.status === "running"
        && !state.tournament?.endedAtISO
        && state.tournament?.finishSyncPending !== true
        && foreignPrivate?.tournament?.status === "running"
        && foreignPrivate?.tournament?.finishSyncPending !== true
        && foreignPublic?.status === "running"
        && foreignPublic?.live === true
        && store.activeTournaments?.[foreign.venueId]?.tournamentId === foreign.id
        && foreignLease?.sessionId === `${sessionId}-foreign`
        && Number(foreignLease?.leaseUntil || 0) > now()
        && !foreignHistory.privateRecord
        && !foreignHistory.publicRecord
        && !foreignLog.includes(`tournaments/${foreign.id}`)
        && !foreignLog.includes(`publicLive/${foreign.id}`)
      );

      const unready = {
        id: "qa-manual-finish-unready-v279",
        venueId: "qa-manual-finish-unready-venue-v279",
        generation: "qa-manual-finish-unready-generation-v279",
        fenceToken: "qa-manual-finish-unready-fence-v279",
        fenceSequence: 1203,
        localReady: true,
        remoteReady: false,
        remoteNewer: true
      };
      await installRunning(unready);
      store.operationLocks.leases[unready.venueId].leaseUntil = now() - 1000;
      window.__qaFirebaseTransactionLog = [];
      await finishTournamentAsyncV116();
      await new Promise(resolve => setTimeout(resolve, 10));
      const unreadyLog = [...window.__qaFirebaseTransactionLog];
      const unreadyPrivate = store.tournaments?.[unready.id]?.state || store.tournaments?.[unready.id];
      const unreadyPublic = store.publicLive?.[unready.id];
      const unreadyLease = store.operationLocks?.leases?.[unready.venueId];
      const unreadyHistory = historyFor(unready.id);
      const authoritativeUnreadyAbortedWithoutTerminalWrites = Boolean(
        unreadyLog.includes(`operationLocks/leases/${unready.venueId}`)
        && unreadyLog.filter(path => path === `tournaments/${unready.id}`).length === 1
        && !unreadyLog.includes(`publicLive/${unready.id}`)
        && state.tournament?.status === "running"
        && !state.finalRace
        && !state.tournament?.endedAtISO
        && state.tournament?.finishSyncPending !== true
        && unreadyPrivate?.tournament?.status === "running"
        && !unreadyPrivate?.finalRace
        && unreadyPublic?.status === "running"
        && unreadyPublic?.live === true
        && unreadyLease?.sessionId === sessionId
        && Number(unreadyLease?.leaseUntil || 0) > now()
        && !unreadyHistory.privateRecord
        && !unreadyHistory.publicRecord
      );

      const forceSuccess = {
        id: "qa-force-end-renew-v279",
        venueId: "qa-force-end-renew-venue-v279",
        generation: "qa-force-end-renew-generation-v279",
        fenceToken: "qa-force-end-renew-fence-v279",
        fenceSequence: 1301
      };
      await installRunning(forceSuccess);
      store.operationLocks.leases[forceSuccess.venueId].leaseUntil = now() - 1000;
      const forceSuccessEvents = [];
      window.__qaFirebaseTransactionLog = [];
      window.__qaBeforeFirebaseTransaction = path => {
        if (![ `operationLocks/leases/${forceSuccess.venueId}`, `tournaments/${forceSuccess.id}`, `publicLive/${forceSuccess.id}` ].includes(path)) return;
        const privateState = store.tournaments?.[forceSuccess.id]?.state || store.tournaments?.[forceSuccess.id];
        const lease = store.operationLocks?.leases?.[forceSuccess.venueId];
        forceSuccessEvents.push({
          path,
          privateStatus: privateState?.tournament?.status || "",
          privatePending: Boolean(privateState?.tournament?.finishSyncPending),
          leaseSessionId: lease?.sessionId || "",
          leaseUntil: Number(lease?.leaseUntil || 0),
          leaseReason: lease?.reason || ""
        });
      };
      await forceEndTournament();
      await new Promise(resolve => setTimeout(resolve, 25));
      window.__qaBeforeFirebaseTransaction = null;
      const forceSuccessLog = [...window.__qaFirebaseTransactionLog];
      const forceLeaseIndex = forceSuccessLog.indexOf(`operationLocks/leases/${forceSuccess.venueId}`);
      const forcePublicIndex = forceSuccessLog.indexOf(`publicLive/${forceSuccess.id}`);
      const forcePrivateIndices = forceSuccessLog.reduce((indices, path, index) => path === `tournaments/${forceSuccess.id}` ? [...indices, index] : indices, []);
      const forceTerminalPrivateIndex = Math.max(-1, ...forcePrivateIndices.filter(index => forcePublicIndex < 0 || index < forcePublicIndex));
      const forcePrePublicEvents = forceSuccessEvents.slice(0, forceSuccessEvents.findIndex(event => event.path === `publicLive/${forceSuccess.id}`));
      const forcePrePublicPrivateEvents = forcePrePublicEvents.filter(event => event.path === `tournaments/${forceSuccess.id}`);
      const forceTerminalEntry = forcePrePublicPrivateEvents[forcePrePublicPrivateEvents.length - 1] || null;
      const forcePublicEntry = forceSuccessEvents.find(event => event.path === `publicLive/${forceSuccess.id}`) || null;
      const forceSuccessPrivateRecord = store.tournaments?.[forceSuccess.id];
      const forceSuccessPrivate = forceSuccessPrivateRecord?.state || forceSuccessPrivateRecord;
      const forceSuccessPublic = store.publicLive?.[forceSuccess.id];
      const forceSuccessLease = store.operationLocks?.leases?.[forceSuccess.venueId];
      const forceEndExpiredLeaseReclaimedBeforeTerminal = Boolean(
        forceLeaseIndex >= 0
        && forceTerminalPrivateIndex > forceLeaseIndex
        && forceTerminalEntry?.privateStatus === "running"
        && forceTerminalEntry?.leaseSessionId === sessionId
        && forceTerminalEntry.leaseUntil > now()
        && forceTerminalEntry?.leaseReason === "force-end-preflight-v279"
        && forcePublicEntry?.privateStatus === "finished"
        && forcePublicEntry?.privatePending === true
      );
      const forceEndExpiredLeaseConverged = Boolean(
        forceSuccessPrivateRecord?.protocolVersion === 279
        && forceSuccessPrivate?.tournament?.status === "finished"
        && forceSuccessPrivate?.tournament?.finishSyncPending !== true
        && forceSuccessPublic?.status === "finished"
        && forceSuccessPublic?.live === false
        && !store.activeTournaments?.[forceSuccess.venueId]
        && forceSuccessLease?.status === "released"
        && !forceSuccessLease?.sessionId
        && Number(forceSuccessLease?.leaseUntil || 0) === 0
        && state.tournament?.status === "draft"
      );

      const forceForeign = {
        id: "qa-force-end-foreign-v279",
        venueId: "qa-force-end-foreign-venue-v279",
        generation: "qa-force-end-foreign-generation-v279",
        fenceToken: "qa-force-end-foreign-fence-v279",
        fenceSequence: 1302
      };
      await installRunning(forceForeign);
      let forceForeignConfirmCount = 0;
      window.confirm = () => {
        forceForeignConfirmCount += 1;
        if (forceForeignConfirmCount === 2) {
          const currentLease = store.operationLocks?.leases?.[forceForeign.venueId] || {};
          store.operationLocks.leases[forceForeign.venueId] = {
            ...currentLease,
            sessionId: `${sessionId}-foreign`,
            sessionLineageId: `${sessionLineageId}-foreign`,
            leaseUntil: now() + 60000,
            clientUpdatedAt: now(),
            updatedAt: now(),
            reason: "qa-force-end-confirm-foreign-v279"
          };
        }
        return true;
      };
      window.__qaFirebaseTransactionLog = [];
      const forceForeignResult = await forceEndTournament();
      window.confirm = originalConfirm;
      await new Promise(resolve => setTimeout(resolve, 10));
      const forceForeignLog = [...window.__qaFirebaseTransactionLog];
      const forceForeignPrivate = store.tournaments?.[forceForeign.id]?.state || store.tournaments?.[forceForeign.id];
      const forceForeignPublic = store.publicLive?.[forceForeign.id];
      const forceForeignLease = store.operationLocks?.leases?.[forceForeign.venueId];
      const forceForeignHistory = historyFor(forceForeign.id);
      const forceEndForeignLeaseAbortedWithoutTerminalWrites = Boolean(
        forceForeignResult === false
        && forceForeignConfirmCount === 2
        && forceForeignLog.includes(`operationLocks/leases/${forceForeign.venueId}`)
        && !forceForeignLog.includes(`tournaments/${forceForeign.id}`)
        && !forceForeignLog.includes(`publicLive/${forceForeign.id}`)
        && state.tournament?.status === "running"
        && !state.tournament?.endedAtISO
        && state.tournament?.finishSyncPending !== true
        && forceForeignPrivate?.tournament?.status === "running"
        && forceForeignPrivate?.tournament?.finishSyncPending !== true
        && forceForeignPublic?.status === "running"
        && forceForeignPublic?.live === true
        && store.activeTournaments?.[forceForeign.venueId]?.tournamentId === forceForeign.id
        && forceForeignLease?.sessionId === `${sessionId}-foreign`
        && Number(forceForeignLease?.leaseUntil || 0) > now()
        && !forceForeignHistory.privateRecord
        && !forceForeignHistory.publicRecord
      );

      const pendingFirst = {
        id: "qa-manual-finish-pending-first-retry-v279",
        venueId: "qa-manual-finish-pending-first-retry-venue-v279",
        generation: "qa-manual-finish-pending-first-retry-generation-v279",
        fenceToken: "qa-manual-finish-pending-first-retry-fence-v279",
        fenceSequence: 1303
      };
      await installRunning(pendingFirst);
      window.__qaRejectFirebaseTransactionPaths = [];
      window.__qaBeforeFirebaseTransaction = path => {
        if (
          path === `tournaments/${pendingFirst.id}`
          && state.tournament?.status === "finished"
        ) window.__qaRejectFirebaseTransactionPaths = [path];
      };
      window.__qaFirebaseTransactionLog = [];
      await finishTournamentAsyncV116();
      await new Promise(resolve => setTimeout(resolve, 10));
      window.__qaBeforeFirebaseTransaction = null;
      window.__qaRejectFirebaseTransactionPaths = [];
      const pendingFirstPrivateBeforeRetry = store.tournaments?.[pendingFirst.id]?.state || store.tournaments?.[pendingFirst.id];
      const pendingFirstPublicBeforeRetry = store.publicLive?.[pendingFirst.id];
      const pendingFirstFailedBeforePrivateTerminal = Boolean(
        state.tournament?.status === "finished"
        && state.tournament?.finishSyncPending === true
        && Number(state.tournament?.finishSyncPreviousUpdatedAt || 0) === Number(pendingFirstPrivateBeforeRetry?.updatedAt || 0)
        && pendingFirstPrivateBeforeRetry?.tournament?.status === "running"
        && pendingFirstPublicBeforeRetry?.status === "running"
        && pendingFirstPublicBeforeRetry?.live === true
        && store.activeTournaments?.[pendingFirst.venueId]?.tournamentId === pendingFirst.id
      );
      store.operationLocks.leases[pendingFirst.venueId].leaseUntil = now() - 1000;
      const pendingFirstLeaseExpiredBeforeRetry = Number(store.operationLocks.leases[pendingFirst.venueId].leaseUntil || 0) < now();
      const pendingRetryEvents = [];
      window.__qaFirebaseTransactionLog = [];
      window.__qaBeforeFirebaseTransaction = path => {
        if (![ `operationLocks/leases/${pendingFirst.venueId}`, `tournaments/${pendingFirst.id}`, `publicLive/${pendingFirst.id}` ].includes(path)) return;
        const privateState = store.tournaments?.[pendingFirst.id]?.state || store.tournaments?.[pendingFirst.id];
        const lease = store.operationLocks?.leases?.[pendingFirst.venueId];
        pendingRetryEvents.push({
          path,
          privateStatus: privateState?.tournament?.status || "",
          privatePending: Boolean(privateState?.tournament?.finishSyncPending),
          leaseSessionId: lease?.sessionId || "",
          leaseUntil: Number(lease?.leaseUntil || 0),
          leaseReason: lease?.reason || ""
        });
      };
      const pendingFirstRetryResult = await window.retryFinishSyncV278();
      await new Promise(resolve => setTimeout(resolve, 25));
      window.__qaBeforeFirebaseTransaction = null;
      const pendingRetryLog = [...window.__qaFirebaseTransactionLog];
      const pendingRetryLeaseIndex = pendingRetryLog.indexOf(`operationLocks/leases/${pendingFirst.venueId}`);
      const pendingRetryPublicIndex = pendingRetryLog.indexOf(`publicLive/${pendingFirst.id}`);
      const pendingRetryPrivateIndices = pendingRetryLog.reduce((indices, path, index) => path === `tournaments/${pendingFirst.id}` ? [...indices, index] : indices, []);
      const pendingRetryTerminalIndex = Math.max(-1, ...pendingRetryPrivateIndices.filter(index => pendingRetryPublicIndex < 0 || index < pendingRetryPublicIndex));
      const pendingRetryPublicEventIndex = pendingRetryEvents.findIndex(event => event.path === `publicLive/${pendingFirst.id}`);
      const pendingRetryPrePublicEvents = pendingRetryPublicEventIndex < 0 ? pendingRetryEvents : pendingRetryEvents.slice(0, pendingRetryPublicEventIndex);
      const pendingRetryPrivateEvents = pendingRetryPrePublicEvents.filter(event => event.path === `tournaments/${pendingFirst.id}`);
      const pendingRetryTerminalEntry = pendingRetryPrivateEvents[pendingRetryPrivateEvents.length - 1] || null;
      const pendingFirstPrivateAfterRetry = store.tournaments?.[pendingFirst.id]?.state || store.tournaments?.[pendingFirst.id];
      const pendingFirstPublicAfterRetry = store.publicLive?.[pendingFirst.id];
      const pendingFirstLeaseAfterRetry = store.operationLocks?.leases?.[pendingFirst.venueId];
      const pendingFirstHistory = historyFor(pendingFirst.id);
      const pendingFirstRetryLeaseClaimedBeforeTerminal = Boolean(
        pendingRetryLeaseIndex >= 0
        && pendingRetryTerminalIndex > pendingRetryLeaseIndex
        && pendingRetryTerminalEntry?.privateStatus === "running"
        && pendingRetryTerminalEntry?.leaseSessionId === sessionId
        && pendingRetryTerminalEntry.leaseUntil > now()
        && pendingRetryTerminalEntry?.leaseReason === "finish-retry-preflight-v279"
      );
      const pendingFirstRetryTerminalConverged = Boolean(
        pendingFirstRetryResult === true
        && pendingFirstPrivateAfterRetry?.tournament?.status === "finished"
        && pendingFirstPrivateAfterRetry?.tournament?.finishSyncPending !== true
        && pendingFirstPublicAfterRetry?.status === "finished"
        && pendingFirstPublicAfterRetry?.live === false
        && !store.activeTournaments?.[pendingFirst.venueId]
        && pendingFirstLeaseAfterRetry?.status === "released"
        && !pendingFirstLeaseAfterRetry?.sessionId
        && Number(pendingFirstLeaseAfterRetry?.leaseUntil || 0) === 0
        && pendingFirstHistory.privateRecord?.id === pendingFirst.id
        && pendingFirstHistory.publicRecord?.id === pendingFirst.id
        && state.tournament?.status === "draft"
      );
      const pendingFirstRetrySafelyRestoredRunning = Boolean(
        pendingFirstRetryResult === false
        && state.tournament?.status === "running"
        && state.tournament?.finishSyncPending !== true
        && pendingFirstPrivateAfterRetry?.tournament?.status === "running"
        && pendingFirstPublicAfterRetry?.status === "running"
        && pendingFirstPublicAfterRetry?.live === true
        && store.activeTournaments?.[pendingFirst.venueId]?.tournamentId === pendingFirst.id
        && !pendingFirstHistory.privateRecord
        && !pendingFirstHistory.publicRecord
      );

      return {
        expiredSameSessionRenewedBeforeTerminal,
        successConverged,
        successFinalizeSurvivedNullFirst: successNullFirstTransactionCount >= 3 && successConverged,
        successNullFirstTransactionCount,
        foreignLeaseAbortedWithoutTerminalWrites,
        authoritativeUnreadyAbortedWithoutTerminalWrites,
        forceEndExpiredLeaseReclaimedBeforeTerminal,
        forceEndExpiredLeaseConverged,
        forceEndForeignLeaseAbortedWithoutTerminalWrites,
        pendingFirstFailedBeforePrivateTerminal,
        pendingFirstLeaseExpiredBeforeRetry,
        pendingFirstRetryLeaseClaimedBeforeTerminal,
        pendingFirstRetryTerminalConverged,
        pendingFirstRetrySafelyRestoredRunning,
        successDebug: { successLog, successEvents, privateStatus: successPrivate?.tournament?.status, publicStatus: successPublic?.status, lease: successLease },
        foreignDebug: { foreignLog, localStatus: state.tournament?.status, privateStatus: foreignPrivate?.tournament?.status, publicStatus: foreignPublic?.status },
        unreadyDebug: { unreadyLog, privateStatus: unreadyPrivate?.tournament?.status, publicStatus: unreadyPublic?.status },
        forceSuccessDebug: { forceSuccessLog, forceSuccessEvents, privateStatus: forceSuccessPrivate?.tournament?.status, publicStatus: forceSuccessPublic?.status, lease: forceSuccessLease },
        forceForeignDebug: { forceForeignResult, forceForeignConfirmCount, forceForeignLog, localStatus: state.tournament?.status, privateStatus: forceForeignPrivate?.tournament?.status, publicStatus: forceForeignPublic?.status, lease: forceForeignLease },
        pendingFirstDebug: {
          pendingRetryLog,
          pendingRetryEvents,
          retryResult: pendingFirstRetryResult,
          localStatus: state.tournament?.status,
          privateBeforeStatus: pendingFirstPrivateBeforeRetry?.tournament?.status,
          privateAfterStatus: pendingFirstPrivateAfterRetry?.tournament?.status,
          privateAfterPending: Boolean(pendingFirstPrivateAfterRetry?.tournament?.finishSyncPending),
          publicAfterStatus: pendingFirstPublicAfterRetry?.status,
          activeAfter: store.activeTournaments?.[pendingFirst.venueId] || null,
          history: pendingFirstHistory,
          leaseAfter: pendingFirstLeaseAfterRetry
        }
      };
    } finally {
      window.confirm = originalConfirm;
      window.__qaBeforeFirebaseTransaction = null;
      window.__qaRejectFirebaseTransactionPaths = [];
      window.__qaFirebaseNullFirstTransactionPathsV287 = manualFinishNullFirstPathsBackup;
      window.__qaFirebaseNullFirstTransactionCountsV287 = manualFinishNullFirstCountsBackup;
      store.tournaments = backup.tournaments;
      store.publicLive = backup.publicLive;
      store.activeTournaments = backup.activeTournaments;
      store.operationLocks = backup.operationLocks;
      store.privateResultLogs = backup.privateResultLogs;
      store.publicHistory = backup.publicHistory;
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
  logs.push({ step: "manual-finish-lease-preflight-v279", info: { manualFinishLeasePreflightV279 } });
  if (!manualFinishLeasePreflightV279.expiredSameSessionRenewedBeforeTerminal || !manualFinishLeasePreflightV279.successConverged || !manualFinishLeasePreflightV279.successFinalizeSurvivedNullFirst || !manualFinishLeasePreflightV279.foreignLeaseAbortedWithoutTerminalWrites || !manualFinishLeasePreflightV279.authoritativeUnreadyAbortedWithoutTerminalWrites || !manualFinishLeasePreflightV279.forceEndExpiredLeaseReclaimedBeforeTerminal || !manualFinishLeasePreflightV279.forceEndExpiredLeaseConverged || !manualFinishLeasePreflightV279.forceEndForeignLeaseAbortedWithoutTerminalWrites || !manualFinishLeasePreflightV279.pendingFirstFailedBeforePrivateTerminal || !manualFinishLeasePreflightV279.pendingFirstLeaseExpiredBeforeRetry || !manualFinishLeasePreflightV279.pendingFirstRetryLeaseClaimedBeforeTerminal || !manualFinishLeasePreflightV279.pendingFirstRetryTerminalConverged) {
    failures.push(`manual finish lease preflight v279 failed ${JSON.stringify(manualFinishLeasePreflightV279)}`);
  }
}

module.exports = { checkFinishRecovery };
