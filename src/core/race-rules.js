"use strict";

function shuffle(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeLaneOrders(lanes, length) {
  const result = [];

  function backtrack(current, used) {
    if (current.length === length) {
      result.push([...current]);
      return;
    }

    shuffle(lanes).forEach(lane => {
      if (used.has(lane)) return;
      used.add(lane);
      current.push(lane);
      backtrack(current, used);
      current.pop();
      used.delete(lane);
    });
  }

  backtrack([], new Set());
  return result;
}

function drawRaceLanes(players, laneCount, history) {
  const lanes = Array.from({ length: laneCount }, (_, index) => index + 1);
  const shuffledPlayers = shuffle(players);
  let assignedPlayers = [];

  if (!history) {
    const laneNumbers = shuffle(lanes).slice(0, players.length);
    assignedPlayers = shuffledPlayers.map((player, index) => ({ ...player, lane: laneNumbers[index] }));
  } else {
    const laneOrders = makeLaneOrders(lanes, shuffledPlayers.length);
    let bestOrder = laneOrders[0] || lanes.slice(0, shuffledPlayers.length);
    let bestScore = Number.POSITIVE_INFINITY;

    laneOrders.forEach(order => {
      const score = order.reduce((sum, lane, index) => {
        const player = shuffledPlayers[index];
        return sum + ((history.get(`${player.id}|${lane}`) || 0) * 100);
      }, 0);

      if (score < bestScore || (score === bestScore && Math.random() < 0.5)) {
        bestScore = score;
        bestOrder = order;
      }
    });

    assignedPlayers = shuffledPlayers.map((player, index) => ({ ...player, lane: bestOrder[index] }));
  }

  const assignedByLane = new Map(assignedPlayers.map(player => [player.lane, player]));

  return lanes.map(lane => assignedByLane.get(lane) || {
    id: `empty-lane-${lane}-${Math.random().toString(36).slice(2, 8)}`,
    name: "빈 레인",
    team: "",
    lane,
    isEmptyLane: true
  });
}

function calculateGroupCountV280(playerCount, laneCount, targetGroupSize, forcedGroupCount = null) {
  const count = Math.max(0, Number(playerCount) || 0);
  const lanes = Math.max(2, Number(laneCount) || 2);
  const target = Math.max(2, Math.min(lanes, Number(targetGroupSize) || lanes));
  const forced = Number.isInteger(Number(forcedGroupCount)) && Number(forcedGroupCount) > 0
    ? Number(forcedGroupCount)
    : null;
  if (count <= 1) return count;

  const minGroups = Math.ceil(count / lanes);
  const maxGroupsWithoutSingle = Math.max(1, Math.floor(count / 2));
  const requested = forced || Math.ceil(count / target);
  return Math.max(minGroups, Math.min(requested, maxGroupsWithoutSingle));
}

function getDrawAttemptCount(level) {
  if (level === "none") return 1;
  if (level === "low") return 120;
  if (level === "medium") return 500;
  return 1500;
}

function teamPenalty(count, avoidance) {
  if (count < 2 || avoidance === "none") return 0;
  const weight = avoidance === "high" ? 300 : avoidance === "medium" ? 180 : 100;
  return count * (count - 1) / 2 * weight + (count >= 3 ? count * 200 : 0);
}

function scoreGroups(groups, avoidance) {
  if (avoidance === "none") return 0;

  let score = 0;
  groups.forEach(group => {
    const teamCount = new Map();
    group.forEach(p => {
      if (!p || !p.team) return;
      teamCount.set(p.team, (teamCount.get(p.team) || 0) + 1);
    });

    teamCount.forEach(count => { score += teamPenalty(count, avoidance); });
  });

  return score;
}

function sameTeamGroupCount(groups) {
  return groups.reduce((sum, group) => {
    const map = new Map();
    group.forEach(p => {
      if (!p || !p.team) return;
      map.set(p.team, (map.get(p.team) || 0) + 1);
    });
    return sum + ([...map.values()].some(v => v >= 2) ? 1 : 0);
  }, 0);
}

// In one placement only the incoming player's team count changes. Compute its
// incremental costs once per draw, using the same scoring rule as final ranking.
function teamPlacementCosts(lanes, avoidance) {
  return Array.from({ length: lanes }, (_, n) =>
    teamPenalty(n + 1, avoidance) - teamPenalty(n, avoidance));
}

function buildCandidateGroups(players, options, costs) {
  const { laneCount, targetGroupSize, forced, fixedGroupCount } = options;

  // A format's fixed group count is independent of the first-stage manual setting.
  const groupCount = fixedGroupCount ?? calculateGroupCountV280(players.length, laneCount, targetGroupSize, forced);
  if (fixedGroupCount && players.length > fixedGroupCount * laneCount) throw new Error("고정 조의 레인 수보다 참가자가 많습니다.");

  const groups = Array.from({ length: groupCount }, () => []);

  shuffle(players).forEach(player => {
    const options = groups
      .map((group, index) => ({ group, index }))
      .filter(item => item.group.length < laneCount)
      .map(item => item.index);

    if (!options.length) {
      groups.push([player]);
      return;
    }

    const ranked = shuffle(options).map(index => {
      const group = groups[index];
      let teammates = 0;
      if (player.team) {
        for (const member of group) if (member.team === player.team) teammates++;
      }
      const targetPenalty = Math.max(0, group.length + 1 - targetGroupSize) * 10;
      return {
        index,
        score: costs[teammates] + targetPenalty,
        size: group.length
      };
    }).sort((a, b) => a.score - b.score || a.size - b.size || Math.random() - .5);

    groups[ranked[0].index].push(player);
  });

  const activeGroups = fixedGroupCount ? groups : groups.filter(group => group.length > 0);

  if (!fixedGroupCount && !forced && activeGroups.length > 1) {
    const singleIndex = activeGroups.findIndex(group => group.length === 1);
    if (singleIndex >= 0) {
      const targetIndex = activeGroups.findIndex((group, index) => index !== singleIndex && group.length < laneCount);
      if (targetIndex >= 0) {
        activeGroups[targetIndex].push(activeGroups[singleIndex][0]);
        activeGroups.splice(singleIndex, 1);
      }
    }
  }

  return activeGroups;
}

function drawRaceStage(players, qualifierIndex, stageIndex, stageName, options) {
  const { laneCount, avoidance, laneHistory, targetGroupSize } = options;
  const costs = teamPlacementCosts(Number(laneCount), avoidance);
  const tries = players.length <= laneCount ? 1 : getDrawAttemptCount(avoidance);
  let best = null;
  let bestScore = Infinity;

  for (let i = 0; i < tries; i += 1) {
    const candidate = buildCandidateGroups(players, options, costs);
    const score = scoreGroups(candidate, avoidance);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }

  return {
    id: `q${qualifierIndex}-s${stageIndex}-${Math.random().toString(36).slice(2, 8)}`,
    qualifierIndex,
    stageIndex,
    name: stageName,
    groups: best.map((slots, index) => ({
      id: `q${qualifierIndex}-s${stageIndex}-g${index + 1}-${Math.random().toString(36).slice(2, 8)}`,
      name: `${index + 1}조`,
      slots: drawRaceLanes(slots, laneCount, laneHistory),
      advanceIds: []
    })),
    meta: {
      attempts: tries,
      score: bestScore,
      sameTeam: sameTeamGroupCount(best),
      groupSize: targetGroupSize
    }
  };
}

function scheduleDrawnStage(stage, ...sourceStages) {
  if (!sourceStages.length || stage.groups.length < 2) return;
  stage.groups = scheduleGroupsByPreviousHeat(stage.groups, sourceStages);
  if (stage.type !== "pointTieBreak") stage.groups.forEach((group, i) => { group.name = `${i + 1}조`; });
}

function scheduleGroupsByPreviousHeat(groups, sourceStages) {
  const lastHeat = new Map();
  const playerKey = player => String(player.sourcePlayerId ?? player.id);
  const previousGroups = sourceStages.flatMap(stage => stage?.groups || []);
  previousGroups.forEach((group, index) => {
    for (const player of group.slots || []) {
      if (player && !player.isEmptyLane) lastHeat.set(playerKey(player), index);
    }
  });
  // The last racer to run sets the group's rest priority. Stable ties retain the draw.
  return groups.map(group => {
    let latest = -1;
    for (const player of group.slots || []) {
      if (player && !player.isEmptyLane) latest = Math.max(latest, lastHeat.get(playerKey(player)) ?? -1);
    }
    return { group, priority: latest < 0 ? previousGroups.length : latest };
  }).sort((a, b) => a.priority - b.priority).map(item => item.group);
}

function getPointTreeTieGroups(ranking) {
  const groups = [];
  ranking.forEach(player => {
    const current = groups[groups.length - 1];
    if (current && current[0].total === player.total) current.push(player);
    else groups.push([player]);
  });
  return groups.filter(group => group.length > 1);
}
