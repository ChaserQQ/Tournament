"use strict";

function metricHistoryCutoff(now) {
  const date = new Date(now);
  const day = date.getUTCDate();
  // Clamp to the last valid day three calendar months earlier.
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() - 2, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date;
}

function getResultRecordDateMs(record = {}) {
  const raw = record.endedAtISO || record.startedAtISO || record.createdAt || record.updatedAt || "";
  const ms = raw ? new Date(raw).getTime() : 0;
  return Number.isFinite(ms) ? ms : 0;
}

function isCountableWinResultV192(result) {
  const text = String(result || "");
  return isRankWinnerResultV188(text) || ["결승진출", "최종결승진출", "최종우승"].includes(text);
}

function isRankWinnerResultV188(result) {
  const text = String(result || "");
  return /^GGP\s*1위/.test(text) || /^9강\s*1위$/.test(text) || /^순위결정\s*1위$/.test(text);
}

function isLowScorePointRecordV188(record = {}) {
  const rows = Array.isArray(record.rows) ? record.rows : [];
  const mode = record.mode || record.matchMode;
  if (mode === "points5Tree") return true;
  const text = [
    record.경기방식,
    record.modeLabel,
    record.matchModeLabel,
    ...rows.flatMap(row => [row?.경기방식, row?.비고, row?.단계])
  ].filter(Boolean).map(value => String(value)).join(" ");
  if (/points5Tree|포인트전\s*5회|5회\s*포인트|low-score-tree|pointTieBreak|pointLadder|트리타기/.test(text)) return true;
  return rows.some(row => /포인트\s*5차전/.test(String(row?.단계 || "")));
}

function metricIdentity(player) {
  const ids = [player.sourcePlayerId, player.originalPlayerId, player.basePlayerId, player.playerId, player.id];
  const names = [...new Set([player.name, player.nickname].filter(Boolean).map(name => String(name).trim()))];
  const team = String(player.team || "").trim();
  return {
    ids: [...new Set(ids.filter(id => id != null && id !== "").map(id => "id:" + id))],
    teamNames: team ? names.map(name => JSON.stringify([name, team])) : [],
    names: names.map(name => "name:" + name),
    team
  };
}

function metricPlace(row, lowScoreWins) {
  const result = String(row.결과 || "");
  if (result === "포인트" || row.비고 === "points") {
    if (row.점수 == null || row.점수 === "" || !Number.isFinite(Number(row.점수))) return null;
    return (lowScoreWins ? 1 : -1) * Number(row.점수);
  }
  const rank = /^(?:GGP|9강|순위결정)\s*(\d+)위/.exec(result);
  if (rank) return Number(rank[1]);
  if (result === "진출" || isCountableWinResultV192(result)) return 0;
  return ["탈락", "결승참가"].includes(result) ? Infinity : null;
}

function archivedMetricHeats(record) {
  const lowScoreWins = isLowScorePointRecordV188(record);
  const heats = new Map();
  for (const row of record.rows) {
    if (!row || row.결과 === "빈 레인") continue;
    const key = JSON.stringify([row.차수, row.단계, row.조]);
    if (!heats.has(key)) heats.set(key, []);
    const identity = metricIdentity({ id: row.선수ID || row.playerId, name: row.선수명, nickname: row.닉네임, team: row.팀명 });
    heats.get(key).push({ identity, place: metricPlace(row, lowScoreWins) });
  }
  return [...heats.values()].filter(heat => heat.every(entry => entry.place != null));
}

function completedMetricHeat(group, type, mode, rankedRoundFinal) {
  if (type.startsWith("ggp") && !group.ggpResultConfirmed) return [];
  const players = (group.slots || []).filter(player => player && !player.isEmptyLane);
  const order = new Map((group.advanceIds || []).map((id, i) => [String(id), i + 1]));
  if (type === "points") {
    if (!players.every(player => group.points?.[player.id] != null && group.points[player.id] !== "" && Number.isFinite(Number(group.points[player.id])))) return [];
  } else if (!order.size || (type === "pointTieBreak" && !players.every(player => order.has(String(player.id))))) return [];
  return players.map(player => {
    const rank = order.get(String(player.id));
    let place = rank == null ? Infinity : 0;
    if (rank && (type === "pointTieBreak" || type === "ggpRoundFinal" || rankedRoundFinal)) place = rank;
    if (type === "points") place = (mode === "points5Tree" ? 1 : -1) * Number(group.points[player.id]);
    return { identity: metricIdentity(player), place, lane: Number(player.lane) };
  });
}

function findMetricEntrant(heat, identity) {
  for (const field of ["ids", "teamNames", "names"]) {
    if (!identity[field].length) continue;
    const candidates = heat.filter(entry =>
      (field !== "names" || !identity.team || !entry.identity.team || identity.team === entry.identity.team)
      && entry.identity[field].some(key => identity[field].includes(key)));
    if (candidates.length) return candidates.length === 1 ? candidates[0] : null;
  }
  return null;
}

function indexMetricHeat(index, heat) {
  if (heat.length < 2 || !heat.some(entry => Number.isFinite(entry.place))) return;
  for (const { identity } of heat) {
    for (const key of [...identity.ids, ...identity.teamNames, ...identity.names]) {
      if (!index.has(key)) index.set(key, new Set());
      index.get(key).add(heat);
    }
  }
}

function indexArchivedMetrics(records, activeIds, cutoff) {
  const index = new Map();
  const seen = new Set(activeIds);
  for (const record of records) {
    if (!Array.isArray(record?.rows) || !record.rows.length || getResultRecordDateMs(record) < cutoff.getTime()) continue;
    const ids = [record.id, record.sourceTournamentId].filter(Boolean);
    if (ids.some(id => seen.has(id))) continue;
    ids.forEach(id => seen.add(id));
    archivedMetricHeats(record).forEach(heat => indexMetricHeat(index, heat));
  }
  return index;
}

function indexCurrentMetrics(stages, mode) {
  const currentIndex = new Map();
  const laneStats = new Map();
  for (const stage of stages) {
    for (const group of stage.groups || []) {
      if (!group) continue;
      const heat = completedMetricHeat(group, stage.type || "normal", mode, mode === "crow" && stage.name === "라운드 결승");
      indexMetricHeat(currentIndex, heat);
      const best = Math.min(...heat.map(entry => entry.place));
      for (const entry of heat) {
        if (!entry.lane) continue;
        const stat = laneStats.get(entry.lane) || { matches: 0, wins: 0 };
        stat.matches += 1;
        if (Number.isFinite(best) && entry.place === best && (stage.type !== "points" || mode === "points5Tree" || best < 0)) stat.wins += 1;
        laneStats.set(entry.lane, stat);
      }
    }
  }
  const laneRateMap = new Map([...laneStats].map(([lane, stat]) => [lane, Math.round(stat.wins / stat.matches * 100) + "%"]));
  return { currentIndex, laneRateMap };
}

function historicalMatchup(identity, other, cache) {
  const key = JSON.stringify([identity, other]);
  if (cache.h2h.has(key)) return cache.h2h.get(key);
  const heats = new Set();
  for (const alias of [...identity.ids, ...identity.teamNames, ...identity.names]) {
    for (const index of cache.indexes) {
      for (const heat of index.get(alias) || []) heats.add(heat);
    }
  }
  let wins = 0;
  let losses = 0;
  for (const heat of heats) {
    const mine = findMetricEntrant(heat, identity);
    const theirs = findMetricEntrant(heat, other);
    if (!mine || !theirs) continue;
    if (mine.place < theirs.place) wins++;
    if (mine.place > theirs.place) losses++;
  }
  const result = { wins, losses };
  cache.h2h.set(key, result);
  return result;
}

function summarizeHeadToHead(player, opponents, published, cache) {
  const identity = metricIdentity(player);
  const displayName = opponent => String(opponent.name || "상대").trim();
  return opponents.map(opponent => {
    const name = displayName(opponent);
    let wins, losses;
    if (published) {
      let item = published.find(row => row?.opponentId && String(row.opponentId) === String(opponent.id));
      if (!item && opponents.filter(other => displayName(other) === name).length === 1) {
        const byName = published.filter(row => row && !row.opponentId && String(row.name || "").trim() === name);
        if (byName.length === 1) item = byName[0];
      }
      wins = Number(item?.wins || 0);
      losses = Number(item?.losses ?? Math.max(0, Number(item?.matches || 0) - wins));
    } else {
      ({ wins, losses } = historicalMatchup(identity, metricIdentity(opponent), cache));
    }
    const matches = wins + losses;
    const rate = matches ? Math.round(wins / matches * 100) : null;
    return { opponent, name, matches, wins, losses, rate, rateText: matches ? rate + "%" : "-" };
  });
}
