import { state } from "./state.js?v=14";

export const LIVE_ROLE_ORDER = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];

export const LIVE_ROLE_META = {
  TOP: { short: "TOP", label: "Top", cls: "role-top" },
  JUNGLE: { short: "JGL", label: "Jungle", cls: "role-jungle" },
  MIDDLE: { short: "MID", label: "Mid", cls: "role-middle" },
  BOTTOM: { short: "BOT", label: "Bot", cls: "role-bottom" },
  UTILITY: { short: "SUP", label: "Support", cls: "role-utility" },
};

export function normalizeLiveRole(raw) {
  const s = String(raw || "").trim().toUpperCase();
  if (s === "TOP") return "TOP";
  if (s === "JUNGLE" || s === "JGL") return "JUNGLE";
  if (s === "MIDDLE" || s === "MID") return "MIDDLE";
  if (s === "BOTTOM" || s === "BOT" || s === "ADC" || s === "DUO_CARRY") return "BOTTOM";
  if (s === "UTILITY" || s === "SUPPORT" || s === "SUP" || s === "DUO_SUPPORT") return "UTILITY";
  return "";
}

const TAG_ROLE_SCORES = {
  Marksman: { TOP: 2, JUNGLE: 4, MIDDLE: 8, BOTTOM: 55, UTILITY: 4 },
  Support: { TOP: 2, JUNGLE: 2, MIDDLE: 10, BOTTOM: 4, UTILITY: 55 },
  Mage: { TOP: 6, JUNGLE: 4, MIDDLE: 42, BOTTOM: 8, UTILITY: 22 },
  Assassin: { TOP: 8, JUNGLE: 24, MIDDLE: 40, BOTTOM: 2, UTILITY: 4 },
  Fighter: { TOP: 42, JUNGLE: 26, MIDDLE: 16, BOTTOM: 2, UTILITY: 4 },
  Tank: { TOP: 38, JUNGLE: 20, MIDDLE: 4, BOTTOM: 0, UTILITY: 32 },
};

function scoreParticipantRole(player, role) {
  let sc = 0;
  if (player.position === role) sc += 500;

  const spells = [Number(player.spell1Id) || 0, Number(player.spell2Id) || 0];
  const has = (id) => spells.includes(id);

  if (has(11)) sc += role === "JUNGLE" ? 1000 : -1000;
  else if (role === "JUNGLE") sc -= 200;

  const champ = state.championsById.get(Number(player.championId));
  const tags = Array.isArray(champ?.tags) ? champ.tags : [];
  if (TAG_ROLE_SCORES[tags[0]]) sc += TAG_ROLE_SCORES[tags[0]][role] || 0;
  if (TAG_ROLE_SCORES[tags[1]]) sc += (TAG_ROLE_SCORES[tags[1]][role] || 0) * 0.45;

  if (has(12)) {
    if (role === "TOP") sc += 22;
    else if (role === "MIDDLE") sc += 16;
    else if (role === "UTILITY") sc -= 20;
  }
  if (has(3)) {
    if (role === "UTILITY") sc += 24;
    else if (role === "TOP") sc -= 12;
  }
  if (has(7)) {
    if (role === "BOTTOM") sc += 18;
    else if (role === "UTILITY") sc += 14;
    else if (role === "TOP") sc -= 14;
  }
  if (has(21)) {
    if (role === "BOTTOM") sc += 16;
    else if (role === "MIDDLE") sc += 8;
    else if (role === "UTILITY") sc -= 10;
  }
  if (has(1)) {
    if (role === "BOTTOM") sc += 14;
    else if (role === "MIDDLE") sc += 10;
  }
  if (has(14)) {
    if (role === "MIDDLE") sc += 8;
    else if (role === "UTILITY") sc += 8;
    else if (role === "TOP") sc += 4;
    else if (role === "BOTTOM") sc -= 10;
  }
  if (has(6)) {
    if (role === "TOP") sc += 10;
    else if (role === "MIDDLE") sc += 4;
    else if (role === "UTILITY") sc -= 10;
  }

  return sc;
}

export function orderTeamByPosition(players, game) {
  if (!Array.isArray(players) || players.length === 0) return [];
  const mapId = Number(game?.mapId);
  const queueId = Number(game?.queueId) || 0;
  const mode = String(game?.gameMode || "").toUpperCase();
  const isSummonersRift =
    (!mapId || mapId === 11) &&
    queueId !== 450 &&
    queueId !== 1700 &&
    queueId !== 1710 &&
    mode !== "ARAM" &&
    mode !== "CHERRY";

  if (!isSummonersRift) return players;

  const normalized = players.map((p) => ({
    ...p,
    position: normalizeLiveRole(p.position || p.teamPosition || p.lane),
  }));

  if (normalized.every((p) => p.position)) {
    return normalized.sort(
      (a, b) => LIVE_ROLE_ORDER.indexOf(a.position) - LIVE_ROLE_ORDER.indexOf(b.position)
    );
  }

  if (normalized.length !== 5) return normalized;

  const matrix = normalized.map((p) => LIVE_ROLE_ORDER.map((r) => scoreParticipantRole(p, r)));
  const used = [false, false, false, false, false];
  const cur = [0, 0, 0, 0, 0];
  let best = [0, 1, 2, 3, 4];
  let bestScore = -Infinity;

  const dfs = (idx, acc) => {
    if (idx === 5) {
      if (acc > bestScore) {
        bestScore = acc;
        best = cur.slice();
      }
      return;
    }
    for (let r = 0; r < 5; r++) {
      if (used[r]) continue;
      used[r] = true;
      cur[idx] = r;
      dfs(idx + 1, acc + matrix[idx][r]);
      used[r] = false;
    }
  };
  dfs(0, 0);

  return normalized
    .map((p, idx) => ({ ...p, position: LIVE_ROLE_ORDER[best[idx]] }))
    .sort((a, b) => LIVE_ROLE_ORDER.indexOf(a.position) - LIVE_ROLE_ORDER.indexOf(b.position));
}
