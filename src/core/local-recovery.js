"use strict";

const LOCAL_SNAPSHOT_KEY = "mini4wdSnapshotsV44";
const LOCAL_SNAPSHOT_MAX_ENTRIES_V278 = 12;
const LOCAL_SNAPSHOT_MAX_CHARS_V278 = 2000000;
const OPERATOR_UNDO_STORAGE_KEY_V266 = "mini4wdOperatorUndoV266";

function safeSetItem(key, val) {
  try {
    localStorage.setItem(key, val);
    return true;
  } catch (e) {
    try { console.warn("localStorage 저장 실패(용량 초과 가능):", e && e.name); } catch (_) {}
    return false;
  }
}

function currentSnapshotKey() {
  return `${currentVenueId()}::${getWritableTournamentIdV278(state) || getCurrentTournamentId()}`;
}

function loadSnapshotMap() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_SNAPSHOT_KEY) || "{}");
    if (Array.isArray(raw)) {
      const migrated = {};
      raw.forEach(item => {
        const key = item?.tournamentId || item?.state?.tournament?.id || currentSnapshotKey();
        migrated[key] = item;
      });
      return migrated;
    }
    return raw && typeof raw === "object" ? raw : {};
  } catch (e) { return {}; }
}

function loadSnapshots() {
  const currentKey = currentSnapshotKey();
  return Object.values(loadSnapshotMap())
    .filter(item => item && typeof item === "object" && item.state)
    .sort((a, b) => {
      const currentDelta = Number(b.key === currentKey) - Number(a.key === currentKey);
      if (currentDelta) return currentDelta;
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
}

function compactSnapshotMapV278(snapshots, priorityKey = "") {
  const entries = Object.entries(snapshots || {})
    .filter(([, item]) => item && typeof item === "object" && item.state)
    .sort((a, b) => {
      const priorityDelta = Number(b[0] === priorityKey) - Number(a[0] === priorityKey);
      if (priorityDelta) return priorityDelta;
      return String(b[1]?.createdAt || "").localeCompare(String(a[1]?.createdAt || ""));
    });
  const compact = {};
  for (const [key, item] of entries) {
    if (Object.keys(compact).length >= LOCAL_SNAPSHOT_MAX_ENTRIES_V278) break;
    compact[key] = item;
    if (key !== priorityKey && JSON.stringify(compact).length > LOCAL_SNAPSHOT_MAX_CHARS_V278) {
      delete compact[key];
      break;
    }
  }
  return compact;
}

function saveSnapshotMapV278(snapshots, priorityKey = "") {
  const compact = compactSnapshotMapV278(snapshots, priorityKey);
  if (safeSetItem(LOCAL_SNAPSHOT_KEY, JSON.stringify(compact))) return true;
  const removableKeys = Object.entries(compact)
    .filter(([key]) => key !== priorityKey)
    .sort((a, b) => String(a[1]?.createdAt || "").localeCompare(String(b[1]?.createdAt || "")))
    .map(([key]) => key);
  for (const key of removableKeys) {
    delete compact[key];
    if (safeSetItem(LOCAL_SNAPSHOT_KEY, JSON.stringify(compact))) return true;
  }
  return false;
}

let lastAutoSnapshotAt = 0;
function createAutoSnapshot(label = "자동 저장") {
  if (!state || !state.tournament) return false;
  const isFinalSnapshot = label === "대회 종료";
  const isManualSnapshot = label === "현재 저장";
  // Routine snapshots belong to active tournaments; the final snapshot is
  // captured immediately after the status changes to finished.
  if (state.tournament.status !== "running" && !isFinalSnapshot && !(isManualSnapshot && ["finished", "archived"].includes(state.tournament.status))) return false;
  const now = Date.now();
  if (label === "자동 저장" && now - lastAutoSnapshotAt < 60000) return false;
  const key = currentSnapshotKey();
  const snapshot = {
    id: `snap-${key}`,
    key,
    tournamentId: getWritableTournamentIdV278(state) || getCurrentTournamentId(),
    label,
    createdAt: new Date().toISOString(),
    state: exportState()
  };
  // Persist only the most recent backup for this tournament.
  const snapshots = loadSnapshotMap();
  snapshots[key] = snapshot;
  const saved = saveSnapshotMapV278(snapshots, key);
  if (saved) lastAutoSnapshotAt = now;
  return saved;
}

function loadOperatorUndoSnapshotV266() {
  try {
    const snap = JSON.parse(localStorage.getItem(OPERATOR_UNDO_STORAGE_KEY_V266) || "null");
    if (!snap || typeof snap !== "object" || !snap.state) return null;
    if (snap.key && snap.key !== currentSnapshotKey()) return null;
    return snap;
  } catch (error) {
    return null;
  }
}

function hasOperatorUndoSnapshotV266() {
  return Boolean(loadOperatorUndoSnapshotV266());
}

function captureOperatorUndoSnapshotV266(label = "직전 작업") {
  try {
    if (!state || !state.tournament) return false;
    ensureStateDefaults();
    const snapshot = {
      id: `undo-${Date.now()}`,
      key: currentSnapshotKey(),
      tournamentId: getWritableTournamentIdV278(state) || getCurrentTournamentId(),
      label,
      createdAt: new Date().toISOString(),
      activeRoundIndex,
      state: exportState()
    };
    return safeSetItem(OPERATOR_UNDO_STORAGE_KEY_V266, JSON.stringify(snapshot));
  } catch (error) {
    console.warn("operator undo snapshot failed", error);
    return false;
  }
}

function clearOperatorUndoSnapshotV266() {
  try { localStorage.removeItem(OPERATOR_UNDO_STORAGE_KEY_V266); } catch (error) {}
}

function persistCurrentState() {
  return safeSetItem(STORAGE_KEY, JSON.stringify(exportState()));
}

function normalizeImportedState(imported) {
  const base = makeInitialState(Number(imported?.settings?.laneCount || state?.settings?.laneCount || 3));
  const next = {
    ...base,
    ...(imported || {}),
    settings: { ...base.settings, ...(imported?.settings || {}) },
    tournament: { ...base.tournament, ...(imported?.tournament || {}) },
    // RTDB omits empty arrays. Restore the collection contract before any
    // recovery, status calculation or render reads an unstarted round.
    qualifierRounds: (Array.isArray(imported?.qualifierRounds) ? imported.qualifierRounds : base.qualifierRounds).map(round => ({
      ...round,
      stagePlan: Array.isArray(round.stagePlan) ? round.stagePlan : [],
      crowFinalists: Array.isArray(round.crowFinalists) ? round.crowFinalists : [],
      ggpFinalists: Array.isArray(round.ggpFinalists) ? round.ggpFinalists : [],
      stages: (Array.isArray(round.stages) ? round.stages : []).map(stage => ({
        ...stage,
        groups: (Array.isArray(stage.groups) ? stage.groups : []).map(group => ({
          ...group,
          slots: Array.isArray(group.slots) ? group.slots : [],
          advanceIds: Array.isArray(group.advanceIds) ? group.advanceIds : []
        }))
      }))
    })),
    finalRace: imported?.finalRace || null,
    broadcast: { ...base.broadcast, ...(imported?.broadcast || {}) },
    updatedAt: imported?.updatedAt || firebaseServerNowV279()
  };
  next.tournament.raceClass = normalizeRaceClassName(next.tournament.raceClass || "오픈");
  if (next.tournament.status === undefined) next.tournament.status = next.tournament.startedAtISO ? "running" : "draft";
  stabilizeParticipantInputV274(next, imported || {});
  return next;
}

/* v95: refresh-safe local recovery. This is synchronous and runs before screen render. */
let persistedStateLoadedV95 = false;
function restorePersistedStateV95() {
  if (isPublicViewerRoute()) return false;
  if (persistedStateLoadedV95) return false;
  persistedStateLoadedV95 = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("mini4wdTournamentLastSafeStateV95") || "";
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return false;
    state = normalizeImportedState(parsed);
    activeRoundIndex = Math.max(0, Math.min(Number(state.activeRoundIndex || 0), Math.max(0, (state.qualifierRounds || []).length - 1)));
    state.activeRoundIndex = activeRoundIndex;
    persistCurrentState();
    return true;
  } catch (error) {
    console.warn("v95 persisted state restore failed", error);
    return false;
  }
}
