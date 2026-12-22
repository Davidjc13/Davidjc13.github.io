/**
 * Personal Game Vault (LoL, Steam, Xbox & Spotify) — Cloudflare Worker
 *
 * Riot Endpoints:
 *   GET /api/profile               -> Live Summoner info, Ranked Solo/Duo & Flex ELO, Mastery, and Recent Match History
 *   GET /api/live                  -> Live active game via Spectator v5 (Blue vs Red teams, spells, bans, ranks)
 *
 * Steam Endpoints:
 *   GET /api/steam/profile         -> Steam profile, level, owned games, recently played, and top achievement summaries
 *   GET /api/steam/achievements    -> Per-game Steam achievements merged with schema icons & global rarity (?appid=...)
 *
 * Xbox Endpoints (via OpenXBL):
 *   GET /api/xbox/profile          -> Xbox profile, Gamerscore, presence, and title library with achievement progress
 *   GET /api/xbox/achievements     -> Per-game Xbox achievements with Gamerscore, rarity & progression (?titleId=...)
 *
 * Spotify Endpoints:
 *   GET /api/spotify               -> Currently playing track (live progress) or last played track fallback
 *   GET /api/spotify/details       -> Spotify Wrapped: now playing + top tracks/artists (today, this_week, short_term, medium_term, long_term) + recently played
 *   GET /api/spotify/login         -> One-time OAuth helper to generate SPOTIFY_REFRESH_TOKEN (disabled once configured)
 *   GET /api/spotify/callback      -> OAuth callback that displays your SPOTIFY_REFRESH_TOKEN
 *
 * General:
 *   GET /api/health                -> Health & configuration status check
 *
 * Cloudflare Worker Secrets (never commit these to GitHub!):
 *   RIOT_API_KEY                   -> Your Riot Games API key
 *   STEAM_API_KEY                  -> Free Steam Web API key (steamcommunity.com/dev/apikey)
 *   OPENXBL_API_KEY                -> Free OpenXBL API key (xbl.io)
 *   SPOTIFY_CLIENT_ID              -> Spotify Developer App Client ID
 *   SPOTIFY_CLIENT_SECRET          -> Spotify Developer App Client Secret
 *   SPOTIFY_REFRESH_TOKEN          -> Spotify OAuth Refresh Token (obtained via /api/spotify/login)
 */

const DEFAULTS = {
  RIOT_GAME_NAME: "david",
  RIOT_TAG_LINE: "papá",
  RIOT_PLATFORM: "euw1",
  RIOT_REGION: "europe",
  STEAM_VANITY: "sassygauss",
  XBOX_GAMERTAG: "Davidjc4413",
  ALLOWED_ORIGIN: "*",
};

function getCfg(env, key) {
  return (env && env[key]) || DEFAULTS[key];
}

function getApiKey(env) {
  return env && env.RIOT_API_KEY ? String(env.RIOT_API_KEY).trim() : "";
}

// Short non-reversible fingerprint so rotating RIOT_API_KEY automatically busts cached PUUIDs
// (Riot encrypts PUUIDs per API key/product).
function fingerprintKey(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function corsHeaders(env) {
  return {
    "Access-Control-Allow-Origin": getCfg(env, "ALLOWED_ORIGIN"),
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function jsonResponse(data, env, status = 200, maxAgeSeconds = 30) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, max-age=${maxAgeSeconds}`,
      ...corsHeaders(env),
    },
  });
}

async function riotFetchJson(url, apiKey, cacheTtlSeconds = 0, bustCache = false) {
  const cache = caches.default;
  const keyFp = fingerprintKey(apiKey);
  const sep = url.includes("?") ? "&" : "?";
  const cacheKey = new Request(`${url}${sep}_kf=${keyFp}`, { method: "GET" });

  if (cacheTtlSeconds > 0 && !bustCache) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      return { ok: true, status: 200, data: await cached.json() };
    }
  }

  const res = await fetch(url, {
    headers: {
      "X-Riot-Token": apiKey,
      Accept: "application/json",
    },
  });

  if (res.status === 404) {
    return { ok: false, status: 404, data: null };
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return { ok: false, status: res.status, error: text || `Riot API HTTP ${res.status}` };
  }

  const data = await res.json();

  if (cacheTtlSeconds > 0) {
    const toCache = new Response(JSON.stringify(data), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": `public, max-age=${cacheTtlSeconds}`,
      },
    });
    await cache.put(cacheKey, toCache);
  }

  return { ok: true, status: 200, data };
}

async function resolveAccount(env, apiKey, bustCache = false) {
  const region = getCfg(env, "RIOT_REGION");
  const gameName = encodeURIComponent(getCfg(env, "RIOT_GAME_NAME"));
  const tagLine = encodeURIComponent(getCfg(env, "RIOT_TAG_LINE"));
  const url = `https://${region}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${gameName}/${tagLine}`;
  // Cache PUUID lookup for 12 hours (scoped to API key fingerprint)
  return riotFetchJson(url, apiKey, 43200, bustCache);
}

function formatRankEntries(entries) {
  const out = { solo: null, flex: null };
  if (!Array.isArray(entries)) return out;
  for (const e of entries) {
    const formatted = {
      tier: e.tier || "",
      division: e.rank || "",
      lp: Number(e.leaguePoints) || 0,
      wins: Number(e.wins) || 0,
      losses: Number(e.losses) || 0,
    };
    if (e.queueType === "RANKED_SOLO_5x5") out.solo = formatted;
    if (e.queueType === "RANKED_FLEX_SR") out.flex = formatted;
  }
  return out;
}

async function fetchRankedEntries(platform, puuid, summonerId, apiKey, cacheTtlSeconds = 60, bustCache = false) {
  let res = await riotFetchJson(
    `https://${platform}.api.riotgames.com/lol/league/v4/entries/by-puuid/${puuid}`,
    apiKey,
    cacheTtlSeconds,
    bustCache
  );
  if ((!res.ok || !Array.isArray(res.data) || res.data.length === 0) && summonerId) {
    const fallback = await riotFetchJson(
      `https://${platform}.api.riotgames.com/lol/league/v4/entries/by-summoner/${summonerId}`,
      apiKey,
      cacheTtlSeconds,
      bustCache
    );
    if (fallback.ok && Array.isArray(fallback.data) && fallback.data.length > 0) {
      res = fallback;
    }
  }
  return res;
}

async function handleProfile(env, apiKey, matchCount = 15, bustCache = false) {
  const accRes = await resolveAccount(env, apiKey, bustCache);
  if (!accRes.ok) {
    return jsonResponse(
      { error: "Failed to resolve Riot ID", status: accRes.status, detail: accRes.error },
      env,
      accRes.status === 401 || accRes.status === 403 ? 502 : 500,
      5
    );
  }

  const { puuid, gameName, tagLine } = accRes.data;
  const platform = getCfg(env, "RIOT_PLATFORM");
  const region = getCfg(env, "RIOT_REGION");
  const count = Math.min(Math.max(Number(matchCount) || 15, 1), 20);

  const [summonerRes, masteryRes, matchIdsRes] = await Promise.all([
    riotFetchJson(
      `https://${platform}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${puuid}`,
      apiKey,
      60,
      bustCache
    ),
    riotFetchJson(
      `https://${platform}.api.riotgames.com/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}`,
      apiKey,
      300,
      bustCache
    ),
    riotFetchJson(
      `https://${region}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=${count}`,
      apiKey,
      45,
      bustCache
    ),
  ]);

  if (!summonerRes.ok && (summonerRes.status === 401 || summonerRes.status === 403)) {
    return jsonResponse(
      { error: "Riot API key rejected (expired or invalid)", status: summonerRes.status, detail: summonerRes.error },
      env,
      502,
      5
    );
  }

  const summonerId = summonerRes.ok ? summonerRes.data?.id : null;
  const rankedRes = await fetchRankedEntries(platform, puuid, summonerId, apiKey, 60, bustCache);

  const matchIds = matchIdsRes.ok && Array.isArray(matchIdsRes.data) ? matchIdsRes.data : [];

  // Completed matches are immutable — cache each match for 24h on Cloudflare edge
  const matchDetails = await Promise.all(
    matchIds.map((id) =>
      riotFetchJson(
        `https://${region}.api.riotgames.com/lol/match/v5/matches/${id}`,
        apiKey,
        86400,
        false
      )
    )
  );

  const matches = [];
  for (const res of matchDetails) {
    if (!res.ok || !res.data?.info?.participants) continue;
    const info = res.data.info;
    const p = info.participants.find((part) => part.puuid === puuid);
    if (!p) continue;
    matches.push({
      matchId: res.data.metadata?.matchId || "",
      championId: Number(p.championId) || 0,
      win: Boolean(p.win),
      kills: Number(p.kills) || 0,
      deaths: Number(p.deaths) || 0,
      assists: Number(p.assists) || 0,
      cs: (Number(p.totalMinionsKilled) || 0) + (Number(p.neutralMinionsKilled) || 0),
      duration: Number(info.gameDuration) || 0,
      queueId: Number(info.queueId) || 0,
      gameMode: info.gameMode || "",
      playedAt: info.gameStartTimestamp ? new Date(info.gameStartTimestamp).toISOString() : "",
      items: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5].map((x) => Number(x) || 0),
    });
  }

  const mastery = {};
  if (masteryRes.ok && Array.isArray(masteryRes.data)) {
    for (const m of masteryRes.data) {
      const cid = Number(m.championId);
      if (cid > 0 && cid < 10000) {
        mastery[String(cid)] = [Number(m.championLevel) || 0, Number(m.championPoints) || 0];
      }
    }
  }

  const payload = {
    live: true,
    fetchedAt: new Date().toISOString(),
    summoner: `${gameName}#${tagLine}`,
    region: platform.replace(/\d+$/, "").toUpperCase(),
    summonerLevel: summonerRes.ok ? Number(summonerRes.data.summonerLevel) || 0 : 0,
    profileIconId: summonerRes.ok ? Number(summonerRes.data.profileIconId) || 29 : 29,
    ranked: formatRankEntries(rankedRes.ok ? rankedRes.data : []),
    mastery,
    matches,
  };

  return jsonResponse(payload, env, 200, 45);
}

async function handleLiveGame(env, apiKey, bustCache = false) {
  const accRes = await resolveAccount(env, apiKey, bustCache);
  if (!accRes.ok) {
    return jsonResponse(
      { error: "Failed to resolve Riot ID", status: accRes.status, detail: accRes.error },
      env,
      accRes.status === 401 || accRes.status === 403 ? 502 : 500,
      5
    );
  }

  const { puuid, gameName, tagLine } = accRes.data;
  const platform = getCfg(env, "RIOT_PLATFORM");

  const specRes = await riotFetchJson(
    `https://${platform}.api.riotgames.com/lol/spectator/v5/active-games/by-summoner/${puuid}`,
    apiKey,
    10,
    bustCache
  );

  if (specRes.status === 404) {
    return jsonResponse(
      {
        inGame: false,
        summoner: `${gameName}#${tagLine}`,
        checkedAt: new Date().toISOString(),
      },
      env,
      200,
      10
    );
  }

  if (!specRes.ok) {
    return jsonResponse(
      { error: "Failed to check live game", status: specRes.status, detail: specRes.error },
      env,
      specRes.status === 401 || specRes.status === 403 ? 502 : 500,
      5
    );
  }

  const game = specRes.data;
  const rawParticipants = Array.isArray(game.participants) ? game.participants : [];
  const mapId = Number(game.mapId) || 11;
  const queueId = Number(game.gameQueueConfigId) || 0;
  const gameMode = game.gameMode || "";
  const hasLanePositions =
    mapId === 11 &&
    queueId !== 450 &&
    queueId !== 1700 &&
    queueId !== 1710 &&
    gameMode !== "ARAM" &&
    gameMode !== "CHERRY";

  const [roleRates, enrichedParticipants] = await Promise.all([
    hasLanePositions ? fetchChampionRoleRates() : Promise.resolve({}),
    Promise.all(
      rawParticipants.map(async (p) => {
        let soloRank = null;
        if (p.puuid || p.summonerId) {
          const rRes = await fetchRankedEntries(platform, p.puuid, p.summonerId, apiKey, 300, false);
          if (rRes.ok) {
            soloRank = formatRankEntries(rRes.data).solo;
          }
        }
        return {
          riotId: p.riotId || "Unknown",
          isSelf: p.puuid === puuid,
          teamId: Number(p.teamId) || 100,
          championId: Number(p.championId) || 0,
          spell1Id: Number(p.spell1Id) || 0,
          spell2Id: Number(p.spell2Id) || 0,
          profileIconId: Number(p.profileIconId) || 29,
          position: normalizeRole(p.teamPosition || p.individualPosition || p.lane || p.position),
          rank: soloRank,
        };
      })
    ),
  ]);

  let finalParticipants = enrichedParticipants;
  if (hasLanePositions) {
    const blue = assignTeamPositions(
      enrichedParticipants.filter((p) => p.teamId === 100),
      roleRates
    );
    const red = assignTeamPositions(
      enrichedParticipants.filter((p) => p.teamId !== 100),
      roleRates
    );
    finalParticipants = [...blue, ...red];
  }

  const payload = {
    inGame: true,
    checkedAt: new Date().toISOString(),
    summoner: `${gameName}#${tagLine}`,
    gameId: game.gameId,
    gameMode,
    gameType: game.gameType || "",
    mapId,
    queueId,
    positionsOrdered: hasLanePositions,
    gameStartTime: Number(game.gameStartTime) || 0,
    gameLength: Number(game.gameLength) || 0,
    bannedChampions: Array.isArray(game.bannedChampions)
      ? game.bannedChampions.map((b) => ({
          championId: Number(b.championId) || -1,
          teamId: Number(b.teamId) || 100,
        }))
      : [],
    participants: finalParticipants,
  };

  return jsonResponse(payload, env, 200, 12);
}

// ============================================================================
// Live Match Position Ordering (TOP -> JUNGLE -> MIDDLE -> BOTTOM -> UTILITY)
// ============================================================================

const ROLE_ORDER = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];

function normalizeRole(raw) {
  const s = String(raw || "").trim().toUpperCase();
  if (s === "TOP") return "TOP";
  if (s === "JUNGLE" || s === "JGL") return "JUNGLE";
  if (s === "MIDDLE" || s === "MID") return "MIDDLE";
  if (s === "BOTTOM" || s === "BOT" || s === "ADC" || s === "DUO_CARRY") return "BOTTOM";
  if (s === "UTILITY" || s === "SUPPORT" || s === "SUP" || s === "DUO_SUPPORT") return "UTILITY";
  return "";
}

async function fetchChampionRoleRates() {
  const url = "https://cdn.merakianalytics.com/riot/lol/resources/latest/en-US/championrates.json";
  const cache = caches.default;
  const cacheKey = new Request(url, { method: "GET" });
  try {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const json = await cached.json();
      return json?.data || {};
    }
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return {};
    const json = await res.json();
    const toCache = new Response(JSON.stringify(json), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
      },
    });
    await cache.put(cacheKey, toCache);
    return json?.data || {};
  } catch {
    return {};
  }
}

function scoreParticipantRole(p, role, roleRates) {
  let score = 0;
  if (p.position && p.position === role) score += 500;

  const spells = [Number(p.spell1Id) || 0, Number(p.spell2Id) || 0];
  const hasSpell = (id) => spells.includes(id);

  // Smite locks Jungle
  if (hasSpell(11)) {
    score += role === "JUNGLE" ? 1000 : -1000;
  } else if (role === "JUNGLE") {
    score -= 200;
  }

  // Champion per-role playrate share from Meraki Analytics
  const champRates = roleRates && roleRates[String(p.championId)];
  if (champRates) {
    let total = 0;
    for (const r of ROLE_ORDER) {
      total += Number(champRates[r]?.playRate) || 0;
    }
    const pr = Number(champRates[role]?.playRate) || 0;
    if (total > 0) {
      score += (pr / total) * 100 + Math.log1p(pr) * 2;
    }
  }

  // Summoner spell heuristics to break flex-pick ties
  if (hasSpell(12)) {
    // Teleport
    if (role === "TOP") score += 18;
    else if (role === "MIDDLE") score += 14;
    else if (role === "UTILITY") score -= 18;
    else if (role === "BOTTOM") score -= 6;
  }
  if (hasSpell(3)) {
    // Exhaust
    if (role === "UTILITY") score += 20;
    else if (role === "BOTTOM") score += 4;
    else if (role === "TOP") score -= 10;
  }
  if (hasSpell(7)) {
    // Heal
    if (role === "BOTTOM") score += 14;
    else if (role === "UTILITY") score += 12;
    else if (role === "TOP") score -= 12;
  }
  if (hasSpell(21)) {
    // Barrier
    if (role === "BOTTOM") score += 14;
    else if (role === "MIDDLE") score += 6;
    else if (role === "UTILITY") score -= 8;
  }
  if (hasSpell(1)) {
    // Cleanse
    if (role === "BOTTOM") score += 12;
    else if (role === "MIDDLE") score += 8;
    else if (role === "UTILITY") score -= 10;
  }
  if (hasSpell(14)) {
    // Ignite
    if (role === "MIDDLE") score += 6;
    else if (role === "UTILITY") score += 6;
    else if (role === "TOP") score += 4;
    else if (role === "BOTTOM") score -= 8;
  }
  if (hasSpell(6)) {
    // Ghost
    if (role === "TOP") score += 8;
    else if (role === "MIDDLE") score += 4;
    else if (role === "UTILITY") score -= 10;
  }

  return score;
}

function assignTeamPositions(players, roleRates) {
  if (!Array.isArray(players) || players.length === 0) return [];
  if (players.length !== 5) {
    return [...players].sort((a, b) => {
      const ia = ROLE_ORDER.indexOf(a.position);
      const ib = ROLE_ORDER.indexOf(b.position);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }

  // If Riot already provided 5 distinct valid roles, respect them directly
  const explicitSet = new Set(players.map((p) => p.position).filter((r) => ROLE_ORDER.includes(r)));
  if (explicitSet.size === 5) {
    return [...players].sort((a, b) => ROLE_ORDER.indexOf(a.position) - ROLE_ORDER.indexOf(b.position));
  }

  // Exact optimal 5x5 assignment (5! = 120 permutations)
  const scores = players.map((p) => ROLE_ORDER.map((role) => scoreParticipantRole(p, role, roleRates)));
  const used = [false, false, false, false, false];
  const current = [0, 0, 0, 0, 0];
  let bestPerm = [0, 1, 2, 3, 4];
  let bestScore = -Infinity;

  function dfs(playerIdx, acc) {
    if (playerIdx === 5) {
      if (acc > bestScore) {
        bestScore = acc;
        bestPerm = current.slice();
      }
      return;
    }
    for (let r = 0; r < 5; r++) {
      if (used[r]) continue;
      used[r] = true;
      current[playerIdx] = r;
      dfs(playerIdx + 1, acc + scores[playerIdx][r]);
      used[r] = false;
    }
  }
  dfs(0, 0);

  return players
    .map((p, idx) => ({ ...p, position: ROLE_ORDER[bestPerm[idx]] }))
    .sort((a, b) => ROLE_ORDER.indexOf(a.position) - ROLE_ORDER.indexOf(b.position));
}

// ============================================================================
// Spotify Web API Integration
// ============================================================================

const SPOTIFY_SCOPES = [
  "user-read-currently-playing",
  "user-read-playback-state",
  "user-read-recently-played",
  "user-top-read",
].join(" ");

// Isolate-local access token cache (never exposed to public edge cache)
let spotifyTokenCache = { token: "", expiresAt: 0, fp: "" };

function getSpotifyConfig(env) {
  const clientId = env && env.SPOTIFY_CLIENT_ID ? String(env.SPOTIFY_CLIENT_ID).trim() : "";
  const clientSecret = env && env.SPOTIFY_CLIENT_SECRET ? String(env.SPOTIFY_CLIENT_SECRET).trim() : "";
  const refreshToken = env && env.SPOTIFY_REFRESH_TOKEN ? String(env.SPOTIFY_REFRESH_TOKEN).trim() : "";
  return {
    clientId,
    clientSecret,
    refreshToken,
    hasClient: Boolean(clientId && clientSecret),
    isConfigured: Boolean(clientId && clientSecret && refreshToken),
  };
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function htmlResponse(bodyHtml, status = 200) {
  return new Response(bodyHtml, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function getSpotifyAccessToken(cfg) {
  const fp = fingerprintKey(`${cfg.clientId}:${cfg.refreshToken}`);
  if (spotifyTokenCache.token && spotifyTokenCache.fp === fp && Date.now() < spotifyTokenCache.expiresAt) {
    return { ok: true, token: spotifyTokenCache.token };
  }

  const basic = btoa(`${cfg.clientId}:${cfg.clientSecret}`);
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: cfg.refreshToken,
  });

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return { ok: false, status: res.status, error: errText || `Spotify auth HTTP ${res.status}` };
  }

  const data = await res.json();
  if (!data || !data.access_token) {
    return { ok: false, status: 502, error: "Spotify did not return an access token" };
  }

  const expiresInMs = Math.max(60, (Number(data.expires_in) || 3600) - 90) * 1000;
  spotifyTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + expiresInMs,
    fp,
  };
  return { ok: true, token: data.access_token };
}

async function spotifyFetchJson(apiPath, accessToken, cfgFp, cacheTtlSeconds = 0, bustCache = false) {
  const url = `https://api.spotify.com/v1${apiPath}`;
  const cache = caches.default;
  const sep = url.includes("?") ? "&" : "?";
  const cacheKey = new Request(`${url}${sep}_sf=${cfgFp}`, { method: "GET" });

  if (cacheTtlSeconds > 0 && !bustCache) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      return { ok: true, status: 200, data: await cached.json() };
    }
  }

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });

  if (res.status === 204) {
    return { ok: true, status: 204, data: null };
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return { ok: false, status: res.status, error: text || `Spotify API HTTP ${res.status}` };
  }

  const data = await res.json();
  if (cacheTtlSeconds > 0) {
    const toCache = new Response(JSON.stringify(data), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": `public, max-age=${cacheTtlSeconds}`,
      },
    });
    await cache.put(cacheKey, toCache);
  }

  return { ok: true, status: 200, data };
}

function formatSpotifyTrack(item, extra = {}) {
  if (!item) return null;
  const isEpisode = item.type === "episode";
  const images = isEpisode
    ? (Array.isArray(item.images) && item.images.length ? item.images : item.show?.images || [])
    : (item.album?.images || []);

  return {
    id: item.id || "",
    type: item.type || "track",
    name: item.name || "Unknown Track",
    artists: isEpisode
      ? [item.show?.publisher || item.show?.name || "Podcast"]
      : (Array.isArray(item.artists) ? item.artists.map((a) => a.name).filter(Boolean) : []),
    album: isEpisode ? (item.show?.name || "") : (item.album?.name || ""),
    albumArt: images[0]?.url || "",
    albumArtSmall: images[1]?.url || images[0]?.url || "",
    durationMs: Number(item.duration_ms) || 0,
    url: item.external_urls?.spotify || "",
    explicit: Boolean(item.explicit),
    ...extra,
  };
}

function formatSpotifyArtist(artist) {
  if (!artist) return null;
  const images = Array.isArray(artist.images) ? artist.images : [];
  return {
    id: artist.id || "",
    name: artist.name || "Unknown Artist",
    image: images[1]?.url || images[0]?.url || "",
    genres: Array.isArray(artist.genres) ? artist.genres.slice(0, 3) : [],
    followers: Number(artist.followers?.total) || 0,
    url: artist.external_urls?.spotify || "",
  };
}

async function fetchSpotifyNowPlaying(accessToken, cfgFp, bustCache = false) {
  const nowRes = await spotifyFetchJson(
    "/me/player/currently-playing?additional_types=track,episode",
    accessToken,
    cfgFp,
    5,
    bustCache
  );

  if (nowRes.ok && nowRes.status === 200 && nowRes.data && nowRes.data.item) {
    return {
      isPlaying: Boolean(nowRes.data.is_playing),
      isLiveNow: true,
      progressMs: Number(nowRes.data.progress_ms) || 0,
      playedAt: "",
      track: formatSpotifyTrack(nowRes.data.item),
    };
  }

  const recentRes = await spotifyFetchJson(
    "/me/player/recently-played?limit=1",
    accessToken,
    cfgFp,
    20,
    bustCache
  );
  const lastItem = recentRes.ok && Array.isArray(recentRes.data?.items) ? recentRes.data.items[0] : null;
  if (lastItem && lastItem.track) {
    return {
      isPlaying: false,
      isLiveNow: false,
      progressMs: 0,
      playedAt: lastItem.played_at || "",
      track: formatSpotifyTrack(lastItem.track),
    };
  }

  return {
    isPlaying: false,
    isLiveNow: false,
    progressMs: 0,
    playedAt: "",
    track: null,
  };
}

async function fetchSpotifyProfile(env, accessToken, cfgFp) {
  const manualUrl = env && env.SPOTIFY_PROFILE_URL ? String(env.SPOTIFY_PROFILE_URL).trim() : "";
  const meRes = await spotifyFetchJson("/me", accessToken, cfgFp, 86400, false);
  if (meRes.ok && meRes.data) {
    const u = meRes.data;
    const url = u.external_urls?.spotify || (u.id ? `https://open.spotify.com/user/${encodeURIComponent(u.id)}` : manualUrl);
    return {
      id: u.id || "",
      displayName: u.display_name || "",
      url: url || "",
      image: Array.isArray(u.images) ? (u.images[0]?.url || "") : "",
    };
  }
  return manualUrl ? { id: "", displayName: "", url: manualUrl, image: "" } : null;
}

async function handleSpotifyNow(env, bustCache = false) {
  const cfg = getSpotifyConfig(env);
  if (!cfg.isConfigured) {
    return jsonResponse(
      {
        configured: false,
        clientReady: cfg.hasClient,
        isPlaying: false,
        isLiveNow: false,
        track: null,
        profile: null,
      },
      env,
      200,
      10
    );
  }

  const tokenRes = await getSpotifyAccessToken(cfg);
  if (!tokenRes.ok) {
    return jsonResponse(
      {
        configured: true,
        error: "Spotify token refresh failed",
        status: tokenRes.status,
        detail: tokenRes.error,
      },
      env,
      502,
      5
    );
  }

  const cfgFp = fingerprintKey(`${cfg.clientId}:${cfg.refreshToken}`);
  const [now, profile] = await Promise.all([
    fetchSpotifyNowPlaying(tokenRes.token, cfgFp, bustCache),
    fetchSpotifyProfile(env, tokenRes.token, cfgFp),
  ]);
  return jsonResponse(
    {
      configured: true,
      fetchedAt: new Date().toISOString(),
      profile,
      ...now,
    },
    env,
    200,
    8
  );
}

function computeStartOfTodayMs(tzOffsetParam) {
  const nowMs = Date.now();
  const parsed = tzOffsetParam !== null && tzOffsetParam !== undefined && tzOffsetParam !== ""
    ? Number(tzOffsetParam)
    : NaN;
  if (!Number.isFinite(parsed) || Math.abs(parsed) > 840) {
    return nowMs - 24 * 60 * 60 * 1000;
  }
  const offsetMs = Math.trunc(parsed) * 60 * 1000;
  const localNowMs = nowMs - offsetMs;
  const localMidnightMs = Math.floor(localNowMs / 86400000) * 86400000;
  return localMidnightMs + offsetMs;
}

function extractTopGenres(artists, limit = 5) {
  const counts = new Map();
  for (const a of Array.isArray(artists) ? artists : []) {
    for (const g of Array.isArray(a.genres) ? a.genres : []) {
      const key = String(g || "").trim().toLowerCase();
      if (!key) continue;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([genre]) => genre);
}

async function handleSpotifyDetails(env, rawRange, bustCache = false, tzOffsetParam = "") {
  const cfg = getSpotifyConfig(env);
  if (!cfg.isConfigured) {
    return jsonResponse(
      {
        configured: false,
        clientReady: cfg.hasClient,
        isPlaying: false,
        isLiveNow: false,
        track: null,
        recentTracks: [],
        todayTracks: [],
        topTracks: [],
        topArtists: [],
        topGenres: [],
      },
      env,
      200,
      10
    );
  }

  const allowedRanges = new Set(["today", "this_week", "short_term", "medium_term", "long_term"]);
  const range = allowedRanges.has(rawRange) ? rawRange : "this_week";
  const isSpotifyTopRange =
    range === "short_term" || range === "medium_term" || range === "long_term";

  const tokenRes = await getSpotifyAccessToken(cfg);
  if (!tokenRes.ok) {
    return jsonResponse(
      {
        configured: true,
        error: "Spotify token refresh failed",
        status: tokenRes.status,
        detail: tokenRes.error,
      },
      env,
      502,
      5
    );
  }

  const cfgFp = fingerprintKey(`${cfg.clientId}:${cfg.refreshToken}`);
  const spotifyTimeRange = isSpotifyTopRange ? range : "short_term";
  const topTtl = range === "long_term" ? 3600 : range === "medium_term" ? 1800 : 600;

  const [now, profile, recentRes, topTracksRes, topArtistsRes] = await Promise.all([
    fetchSpotifyNowPlaying(tokenRes.token, cfgFp, bustCache),
    fetchSpotifyProfile(env, tokenRes.token, cfgFp),
    spotifyFetchJson("/me/player/recently-played?limit=50", tokenRes.token, cfgFp, 45, bustCache),
    spotifyFetchJson(`/me/top/tracks?time_range=${spotifyTimeRange}&limit=15`, tokenRes.token, cfgFp, topTtl, bustCache),
    spotifyFetchJson(`/me/top/artists?time_range=${spotifyTimeRange}&limit=10`, tokenRes.token, cfgFp, topTtl, bustCache),
  ]);

  const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const startOfTodayMs = computeStartOfTodayMs(tzOffsetParam);

  const rawWeekItems =
    recentRes.ok && Array.isArray(recentRes.data?.items)
      ? recentRes.data.items.filter((entry) => {
          if (!entry || !entry.track) return false;
          if (!entry.played_at) return true;
          const ts = Date.parse(entry.played_at);
          return Number.isNaN(ts) || ts >= sevenDaysAgoMs;
        })
      : [];

  const rawTodayItems = rawWeekItems.filter((entry) => {
    if (!entry.played_at) return false;
    const ts = Date.parse(entry.played_at);
    return !Number.isNaN(ts) && ts >= startOfTodayMs;
  });

  const recentTracks = rawWeekItems
    .slice(0, 20)
    .map((entry) => formatSpotifyTrack(entry.track, { playedAt: entry.played_at || "" }))
    .filter(Boolean);

  const todayTracks = rawTodayItems
    .slice(0, 50)
    .map((entry) => formatSpotifyTrack(entry.track, { playedAt: entry.played_at || "" }))
    .filter(Boolean);

  const spotifyTopTracks =
    topTracksRes.ok && Array.isArray(topTracksRes.data?.items)
      ? topTracksRes.data.items.map((t) => formatSpotifyTrack(t)).filter(Boolean)
      : [];

  const spotifyTopArtists =
    topArtistsRes.ok && Array.isArray(topArtistsRes.data?.items)
      ? topArtistsRes.data.items.map((a) => formatSpotifyArtist(a)).filter(Boolean)
      : [];

  let topTracks = spotifyTopTracks;
  let topArtists = spotifyTopArtists;

  if (range === "today" || range === "this_week") {
    const sourceItems = range === "today" ? rawTodayItems : rawWeekItems;

    // Aggregate top tracks & artists from recent listening window (internal ranking only;
    // play counts are intentionally omitted from the public response).
    const artistPortraitMap = new Map();
    for (const a of spotifyTopArtists) {
      if (a.id) artistPortraitMap.set(a.id, a);
      if (a.name) artistPortraitMap.set(a.name.toLowerCase(), a);
    }

    const trackCounts = new Map();
    const artistCounts = new Map();

    for (const entry of sourceItems) {
      const t = entry.track;
      const tid = t.id || `${t.name}:${(t.artists || []).map((a) => a.name).join(",")}`;
      const existingTrack = trackCounts.get(tid);
      if (existingTrack) {
        existingTrack._rankScore += 1;
      } else {
        trackCounts.set(tid, {
          ...formatSpotifyTrack(t, { playedAt: entry.played_at || "" }),
          _rankScore: 1,
        });
      }

      const fallbackArt = t.album?.images?.[1]?.url || t.album?.images?.[0]?.url || "";
      for (const a of Array.isArray(t.artists) ? t.artists : []) {
        const aid = a.id || (a.name || "").toLowerCase();
        if (!aid) continue;
        const existingArtist = artistCounts.get(aid);
        if (existingArtist) {
          existingArtist._rankScore += 1;
        } else {
          const known = (a.id && artistPortraitMap.get(a.id)) || artistPortraitMap.get((a.name || "").toLowerCase());
          artistCounts.set(aid, {
            id: a.id || "",
            name: a.name || "Unknown Artist",
            image: known?.image || fallbackArt,
            hasArtistImage: Boolean(known?.image),
            genres: known?.genres || [],
            url: a.external_urls?.spotify || known?.url || "",
            _rankScore: 1,
          });
        }
      }
    }

    topTracks = Array.from(trackCounts.values())
      .sort((a, b) => b._rankScore - a._rankScore)
      .slice(0, 15)
      .map(({ _rankScore, ...rest }) => rest);

    const rankedArtists = Array.from(artistCounts.values())
      .sort((a, b) => b._rankScore - a._rankScore)
      .slice(0, 10);

    // Enrich any missing artist portraits & genres via Spotify batch /artists endpoint
    const missingIds = rankedArtists
      .filter((a) => (!a.hasArtistImage || !a.genres?.length) && a.id)
      .map((a) => a.id);

    if (missingIds.length > 0) {
      const artistsMetaRes = await spotifyFetchJson(
        `/artists?ids=${encodeURIComponent(missingIds.join(","))}`,
        tokenRes.token,
        cfgFp,
        3600,
        false
      );
      if (artistsMetaRes.ok && Array.isArray(artistsMetaRes.data?.artists)) {
        const byId = new Map();
        for (const meta of artistsMetaRes.data.artists) {
          if (meta && meta.id) byId.set(meta.id, formatSpotifyArtist(meta));
        }
        for (const a of rankedArtists) {
          const enriched = byId.get(a.id);
          if (enriched) {
            if (enriched.image) a.image = enriched.image;
            if (enriched.genres?.length) a.genres = enriched.genres;
            if (enriched.url) a.url = enriched.url;
          }
        }
      }
    }

    topArtists = rankedArtists.map(({ hasArtistImage, _rankScore, ...rest }) => rest);
  }

  const topGenres = extractTopGenres(topArtists, 5);

  return jsonResponse(
    {
      configured: true,
      fetchedAt: new Date().toISOString(),
      range,
      profile,
      ...now,
      recentTracks,
      todayTracks,
      topTracks,
      topArtists,
      topGenres,
    },
    env,
    200,
    20
  );
}

function renderOAuthPage(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #091018; color: #eae6dc; font-family: "Segoe UI", system-ui, sans-serif; padding: 24px; }
    .card { width: min(620px, 100%); background: #0f1924; border: 1px solid rgba(29, 185, 84, 0.4); border-radius: 14px; padding: 26px 28px; box-shadow: 0 14px 36px rgba(0,0,0,0.45); }
    h1 { margin: 0 0 10px; font-size: 1.45rem; color: #f0e6d2; }
    p, li { color: #a7b5c4; line-height: 1.5; font-size: 0.94rem; }
    code { background: rgba(255,255,255,0.08); padding: 2px 6px; border-radius: 5px; color: #f0e6d2; word-break: break-all; }
    .token-box { margin: 14px 0; padding: 12px 14px; border-radius: 10px; background: #091018; border: 1px solid rgba(29, 185, 84, 0.5); font-family: ui-monospace, Consolas, monospace; font-size: 0.86rem; color: #1ed760; word-break: break-all; }
    button { background: #1db954; color: #08120c; border: 0; border-radius: 8px; padding: 10px 16px; font-weight: 700; cursor: pointer; font-size: 0.92rem; }
    button:hover { filter: brightness(1.08); }
  </style>
</head>
<body><div class="card">${bodyHtml}</div></body>
</html>`;
}

function handleSpotifyLogin(request, env) {
  const cfg = getSpotifyConfig(env);
  const url = new URL(request.url);
  const redirectUri = `${url.origin}/api/spotify/callback`;

  if (cfg.refreshToken) {
    return htmlResponse(
      renderOAuthPage(
        "Spotify Already Configured",
        `<h1>Spotify is already connected</h1>
         <p><code>SPOTIFY_REFRESH_TOKEN</code> is already set on this Cloudflare Worker, so the one-time setup route is locked for security.</p>
         <p>If you want to reconnect or change scopes, delete <code>SPOTIFY_REFRESH_TOKEN</code> in Cloudflare Worker Settings and visit this page again.</p>`
      ),
      403
    );
  }

  if (!cfg.hasClient) {
    return htmlResponse(
      renderOAuthPage(
        "Spotify Setup — Step 1",
        `<h1>Add Spotify App Secrets First</h1>
         <p>Before authorizing, add these two secrets in your Cloudflare Worker (<strong>Settings &rarr; Variables and Secrets</strong>):</p>
         <ul>
           <li><code>SPOTIFY_CLIENT_ID</code></li>
           <li><code>SPOTIFY_CLIENT_SECRET</code></li>
         </ul>
         <p>And in your Spotify Developer App settings, add this exact <strong>Redirect URI</strong>:</p>
         <div class="token-box">${escapeHtml(redirectUri)}</div>
         <p>Once saved, refresh this page to connect your Spotify account.</p>`
      ),
      400
    );
  }

  const authParams = new URLSearchParams({
    response_type: "code",
    client_id: cfg.clientId,
    scope: SPOTIFY_SCOPES,
    redirect_uri: redirectUri,
    show_dialog: "true",
  });

  return Response.redirect(`https://accounts.spotify.com/authorize?${authParams.toString()}`, 302);
}

async function handleSpotifyCallback(request, env) {
  const cfg = getSpotifyConfig(env);
  const url = new URL(request.url);
  const redirectUri = `${url.origin}/api/spotify/callback`;

  if (cfg.refreshToken) {
    return htmlResponse(
      renderOAuthPage(
        "Spotify Already Configured",
        `<h1>Spotify is already connected</h1>
         <p>Remove <code>SPOTIFY_REFRESH_TOKEN</code> from Cloudflare Worker settings first if you want to generate a new one.</p>`
      ),
      403
    );
  }

  if (!cfg.hasClient) {
    return htmlResponse(
      renderOAuthPage("Missing Spotify Secrets", `<h1>Missing Secrets</h1><p>Configure <code>SPOTIFY_CLIENT_ID</code> and <code>SPOTIFY_CLIENT_SECRET</code> first.</p>`),
      400
    );
  }

  const authErr = url.searchParams.get("error");
  if (authErr) {
    return htmlResponse(
      renderOAuthPage("Spotify Authorization Cancelled", `<h1>Authorization Cancelled</h1><p>Spotify returned: <code>${escapeHtml(authErr)}</code></p>`),
      400
    );
  }

  const code = url.searchParams.get("code");
  if (!code) {
    return htmlResponse(
      renderOAuthPage("Missing Code", `<h1>Missing Authorization Code</h1><p>Start from <code>${escapeHtml(url.origin)}/api/spotify/login</code>.</p>`),
      400
    );
  }

  const basic = btoa(`${cfg.clientId}:${cfg.clientSecret}`);
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
  });

  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  const data = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !data.refresh_token) {
    return htmlResponse(
      renderOAuthPage(
        "Token Exchange Failed",
        `<h1>Could Not Get Refresh Token</h1>
         <p>Spotify returned HTTP ${tokenRes.status}: <code>${escapeHtml(data.error_description || data.error || "Unknown error")}</code></p>
         <p>Double-check that <code>${escapeHtml(redirectUri)}</code> is saved in your Spotify Developer App's Redirect URIs.</p>`
      ),
      502
    );
  }

  const refreshToken = String(data.refresh_token);
  return htmlResponse(
    renderOAuthPage(
      "Spotify Connected!",
      `<h1>Spotify Refresh Token Ready!</h1>
       <p>Copy the token below and add it as a <strong>Secret</strong> named <code>SPOTIFY_REFRESH_TOKEN</code> in your Cloudflare Worker settings (<strong>Settings &rarr; Variables and Secrets</strong>):</p>
       <div class="token-box" id="tok">${escapeHtml(refreshToken)}</div>
       <button id="copy-btn" type="button">Copy Refresh Token</button>
       <p style="margin-top:16px">Once saved in Cloudflare, your live Spotify tracker will automatically appear on <strong>/vault/</strong> and this setup URL will lock itself.</p>
       <script>
         document.getElementById("copy-btn").addEventListener("click", async () => {
           const t = document.getElementById("tok").textContent;
           try { await navigator.clipboard.writeText(t); document.getElementById("copy-btn").textContent = "Copied!"; } catch {}
         });
       </script>`
    ),
    200
  );
}

// ============================================================================
// Steam Web API (Profile, Owned Games & Per-Game Achievements)
// ============================================================================

const STEAM_API_BASE = "https://api.steampowered.com";
const STEAM_CDN_STORE = "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps";

function getSteamConfig(env) {
  const apiKey = env && env.STEAM_API_KEY ? String(env.STEAM_API_KEY).trim() : "";
  const vanity = String(getCfg(env, "STEAM_VANITY") || "sassygauss").trim();
  const steamId = env && env.STEAM_ID ? String(env.STEAM_ID).trim() : "";
  return {
    apiKey,
    vanity,
    steamId: /^\d{15,20}$/.test(steamId) ? steamId : "",
    isConfigured: Boolean(apiKey),
  };
}

function classifyRarityTier(percent, isXboxRare = false) {
  const p = Number(percent);
  if (!Number.isFinite(p)) return isXboxRare ? "rare" : "common";
  if (p < 5) return "ultra";
  if (p < 15 || isXboxRare) return "rare";
  if (p < 40) return "uncommon";
  return "common";
}

async function steamFetchJson(pathWithQuery, apiKey, cacheTtlSeconds = 0, bustCache = false, includeKey = true) {
  const cache = caches.default;
  const sep = pathWithQuery.includes("?") ? "&" : "?";
  const cacheUrl = `${STEAM_API_BASE}${pathWithQuery}${sep}_kf=${apiKey ? fingerprintKey(apiKey) : "pub"}`;
  const cacheKey = new Request(cacheUrl, { method: "GET" });

  if (cacheTtlSeconds > 0 && !bustCache) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      return { ok: true, status: 200, data: await cached.json() };
    }
  }

  const reqUrl = includeKey && apiKey
    ? `${STEAM_API_BASE}${pathWithQuery}${sep}key=${encodeURIComponent(apiKey)}`
    : `${STEAM_API_BASE}${pathWithQuery}`;

  const res = await fetch(reqUrl, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return { ok: false, status: res.status, error: text || `Steam API HTTP ${res.status}` };
  }

  const data = await res.json().catch(() => null);
  if (!data) {
    return { ok: false, status: 502, error: "Invalid JSON from Steam API" };
  }

  if (cacheTtlSeconds > 0) {
    const toCache = new Response(JSON.stringify(data), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": `public, max-age=${cacheTtlSeconds}`,
      },
    });
    await cache.put(cacheKey, toCache);
  }

  return { ok: true, status: 200, data };
}

async function resolveSteamId(cfg, bustCache = false) {
  if (cfg.steamId) return { ok: true, steamId: cfg.steamId };
  const res = await steamFetchJson(
    `/ISteamUser/ResolveVanityURL/v1/?vanityurl=${encodeURIComponent(cfg.vanity)}`,
    cfg.apiKey,
    86400,
    bustCache
  );
  if (!res.ok) return { ok: false, status: res.status, error: res.error };
  const resp = res.data?.response;
  if (resp?.success === 1 && resp.steamid) {
    return { ok: true, steamId: String(resp.steamid) };
  }
  return {
    ok: false,
    status: 404,
    error: resp?.message || `Steam vanity profile "${cfg.vanity}" not found`,
  };
}

function mapSteamPersonaState(code) {
  switch (Number(code)) {
    case 1:
      return "Online";
    case 2:
      return "Busy";
    case 3:
      return "Away";
    case 4:
      return "Snooze";
    case 5:
      return "Looking to trade";
    case 6:
      return "Looking to play";
    default:
      return "Offline";
  }
}

function formatSteamGame(g) {
  const appid = Number(g.appid);
  const iconHash = g.img_icon_url ? String(g.img_icon_url) : "";
  const lastPlayedSec = Number(g.rtime_last_played) || 0;
  return {
    appid,
    name: g.name || `App ${appid}`,
    playtimeForever: Number(g.playtime_forever) || 0,
    playtime2Weeks: Number(g.playtime_2weeks) || 0,
    lastPlayedAt: lastPlayedSec > 0 ? new Date(lastPlayedSec * 1000).toISOString() : "",
    hasStats: Boolean(g.has_community_visible_stats),
    iconUrl: iconHash
      ? `https://media.steampowered.com/steamcommunity/public/images/apps/${appid}/${iconHash}.jpg`
      : "",
    headerUrl: `${STEAM_CDN_STORE}/${appid}/header.jpg`,
    coverUrl: `${STEAM_CDN_STORE}/${appid}/library_600x900.jpg`,
    heroUrl: `${STEAM_CDN_STORE}/${appid}/library_hero.jpg`,
    achievementSummary: null,
  };
}

async function handleSteamProfile(env, bustCache = false) {
  const cfg = getSteamConfig(env);
  if (!cfg.isConfigured) {
    return jsonResponse(
      {
        configured: false,
        vanity: cfg.vanity,
        profileUrl: `https://steamcommunity.com/id/${encodeURIComponent(cfg.vanity)}/`,
      },
      env,
      200,
      15
    );
  }

  const idRes = await resolveSteamId(cfg, bustCache);
  if (!idRes.ok) {
    return jsonResponse(
      {
        configured: true,
        error: idRes.error || "Could not resolve Steam profile",
      },
      env,
      idRes.status === 401 || idRes.status === 403 ? 502 : 404,
      10
    );
  }

  const steamId = idRes.steamId;
  const [summaryRes, levelRes, ownedRes, recentRes] = await Promise.all([
    steamFetchJson(
      `/ISteamUser/GetPlayerSummaries/v2/?steamids=${encodeURIComponent(steamId)}`,
      cfg.apiKey,
      120,
      bustCache
    ),
    steamFetchJson(
      `/IPlayerService/GetSteamLevel/v1/?steamid=${encodeURIComponent(steamId)}`,
      cfg.apiKey,
      3600,
      bustCache
    ),
    steamFetchJson(
      `/IPlayerService/GetOwnedGames/v1/?steamid=${encodeURIComponent(steamId)}&include_appinfo=1&include_played_free_games=1`,
      cfg.apiKey,
      300,
      bustCache
    ),
    steamFetchJson(
      `/IPlayerService/GetRecentlyPlayedGames/v1/?steamid=${encodeURIComponent(steamId)}&count=10`,
      cfg.apiKey,
      300,
      bustCache
    ),
  ]);

  if (!summaryRes.ok && (summaryRes.status === 401 || summaryRes.status === 403)) {
    return jsonResponse(
      { configured: true, error: "Steam Web API key rejected (invalid or revoked)." },
      env,
      502,
      5
    );
  }

  const player = summaryRes.ok ? summaryRes.data?.response?.players?.[0] || null : null;
  const rawGames = ownedRes.ok && Array.isArray(ownedRes.data?.response?.games)
    ? ownedRes.data.response.games
    : [];
  const rawRecent = recentRes.ok && Array.isArray(recentRes.data?.response?.games)
    ? recentRes.data.response.games
    : [];

  const games = rawGames
    .map(formatSteamGame)
    .sort((a, b) => b.playtimeForever - a.playtimeForever);

  const recentByAppId = new Map();
  for (const r of rawRecent) {
    recentByAppId.set(Number(r.appid), Number(r.playtime_2weeks) || 0);
  }
  for (const g of games) {
    if (!g.playtime2Weeks && recentByAppId.has(g.appid)) {
      g.playtime2Weeks = recentByAppId.get(g.appid);
    }
  }

  const recentGames = rawRecent.map(formatSteamGame);

  // Enrich top played & recently played games with live achievement summaries (bounded to 12 subrequests)
  const enrichTargets = [];
  const seenTargets = new Set();
  for (const g of [...recentGames, ...games]) {
    if (enrichTargets.length >= 12) break;
    if (seenTargets.has(g.appid)) continue;
    if (g.hasStats || g.playtimeForever > 0) {
      seenTargets.add(g.appid);
      enrichTargets.push(g.appid);
    }
  }

  const achSummaryResults = await Promise.all(
    enrichTargets.map(async (appid) => {
      const r = await steamFetchJson(
        `/ISteamUserStats/GetPlayerAchievements/v1/?steamid=${encodeURIComponent(steamId)}&appid=${appid}&l=en`,
        cfg.apiKey,
        900,
        bustCache
      );
      if (!r.ok) {
        const isPriv = r.status === 403 || String(r.error || "").toLowerCase().includes("not public");
        return [appid, null, isPriv];
      }
      if (!r.data?.playerstats?.success || !Array.isArray(r.data.playerstats.achievements)) {
        const errMsg = String(r.data?.playerstats?.error || "").toLowerCase();
        return [appid, null, errMsg.includes("not public")];
      }
      const list = r.data.playerstats.achievements;
      const total = list.length;
      if (total === 0) return [appid, null, false];
      const unlocked = list.reduce((acc, item) => acc + (item.achieved ? 1 : 0), 0);
      const pct = Math.round((unlocked / total) * 100);
      return [
        appid,
        {
          unlocked,
          total,
          pct,
          isPerfect: unlocked === total && total > 0,
        },
        false,
      ];
    })
  );

  const summaryMap = new Map();
  let achievementsPrivate = false;
  for (const [appid, sum, isPriv] of achSummaryResults) {
    if (sum) summaryMap.set(appid, sum);
    if (isPriv) achievementsPrivate = true;
  }
  let sampleUnlocked = 0;
  let sampleTotal = 0;
  let samplePerfect = 0;
  for (const g of games) {
    const s = summaryMap.get(g.appid);
    if (s) {
      g.achievementSummary = s;
      sampleUnlocked += s.unlocked;
      sampleTotal += s.total;
      if (s.isPerfect) samplePerfect++;
    }
  }
  for (const rg of recentGames) {
    const s = summaryMap.get(rg.appid);
    if (s) rg.achievementSummary = s;
  }

  const totalPlaytimeMinutes = games.reduce((acc, g) => acc + g.playtimeForever, 0);
  const recent2WeeksMinutes = recentGames.reduce((acc, g) => acc + g.playtime2Weeks, 0);
  const playedGames = games.filter((g) => g.playtimeForever > 0).length;
  const statsGames = games.filter((g) => g.hasStats).length;

  const isPublicLibrary = games.length > 0 || (player && Number(player.communityvisibilitystate) === 3);

  return jsonResponse(
    {
      configured: true,
      fetchedAt: new Date().toISOString(),
      achievementsPrivate,
      profile: {
        steamId,
        vanity: cfg.vanity,
        personaName: player?.personaname || cfg.vanity,
        avatar: player?.avatarfull || player?.avatarmedium || "",
        profileUrl: player?.profileurl || `https://steamcommunity.com/id/${encodeURIComponent(cfg.vanity)}/`,
        level: Number(levelRes.data?.response?.player_level) || 0,
        personaState: Number(player?.personastate) || 0,
        statusLabel: player?.gameextrainfo
          ? `Playing ${player.gameextrainfo}`
          : mapSteamPersonaState(player?.personastate),
        currentGame: player?.gameextrainfo || "",
        currentGameId: player?.gameid ? Number(player.gameid) : null,
        createdAt: player?.timecreated ? new Date(player.timecreated * 1000).toISOString() : "",
        countryCode: player?.loccountrycode || "",
        isPublicLibrary,
      },
      summary: {
        totalGames: games.length,
        playedGames,
        statsGames,
        totalPlaytimeMinutes,
        recent2WeeksMinutes,
        sampleUnlocked,
        sampleTotal,
        samplePerfect,
        enrichedGamesCount: summaryMap.size,
      },
      recentGames,
      games,
    },
    env,
    200,
    120
  );
}

async function handleSteamCover(env, rawAppId) {
  const appid = Number(rawAppId);
  if (!Number.isInteger(appid) || appid <= 0) {
    return jsonResponse({ error: "Invalid appid" }, env, 400, 0);
  }

  const cache = caches.default;
  const cacheKey = new Request(`https://store.steampowered.com/api/appdetails?appids=${appid}&filters=basic&_cover=1`, {
    method: "GET",
  });

  let imgUrl = "";
  const cached = await cache.match(cacheKey);
  if (cached) {
    const cachedJson = await cached.json().catch(() => null);
    imgUrl = cachedJson?.headerImage || "";
  } else {
    const res = await fetch(
      `https://store.steampowered.com/api/appdetails?appids=${appid}&filters=basic`,
      { headers: { Accept: "application/json" } }
    );
    if (res.ok) {
      const data = await res.json().catch(() => null);
      const entry = data?.[String(appid)];
      if (entry?.success && entry.data) {
        imgUrl = entry.data.header_image || entry.data.capsule_image || "";
      }
    }
    if (imgUrl) {
      await cache.put(
        cacheKey,
        new Response(JSON.stringify({ headerImage: imgUrl }), {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=604800",
          },
        })
      );
    }
  }

  if (!imgUrl) {
    return new Response("Not found", { status: 404, headers: corsHeaders(env) });
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: imgUrl,
      "Cache-Control": "public, max-age=604800",
      ...corsHeaders(env),
    },
  });
}

async function handleSteamAchievements(env, rawAppId, bustCache = false) {
  const cfg = getSteamConfig(env);
  if (!cfg.isConfigured) {
    return jsonResponse({ configured: false, error: "STEAM_API_KEY is not configured." }, env, 200, 15);
  }

  const appid = Number(rawAppId);
  if (!Number.isInteger(appid) || appid <= 0) {
    return jsonResponse({ error: "Invalid or missing appid parameter." }, env, 400, 0);
  }

  const idRes = await resolveSteamId(cfg, false);
  if (!idRes.ok) {
    return jsonResponse({ error: idRes.error || "Could not resolve Steam ID" }, env, 404, 10);
  }
  const steamId = idRes.steamId;

  const [playerRes, schemaRes, globalRes] = await Promise.all([
    steamFetchJson(
      `/ISteamUserStats/GetPlayerAchievements/v1/?steamid=${encodeURIComponent(steamId)}&appid=${appid}&l=en`,
      cfg.apiKey,
      300,
      bustCache
    ),
    steamFetchJson(
      `/ISteamUserStats/GetSchemaForGame/v2/?appid=${appid}&l=en`,
      cfg.apiKey,
      86400,
      false
    ),
    steamFetchJson(
      `/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=${appid}`,
      cfg.apiKey,
      21600,
      false,
      false
    ),
  ]);

  const playerStats = playerRes.ok ? playerRes.data?.playerstats : null;
  const playerErrStr = String(playerRes.error || playerStats?.error || "");
  const achievementsPrivate =
    (!playerRes.ok && (playerRes.status === 403 || playerErrStr.toLowerCase().includes("not public"))) ||
    playerErrStr.toLowerCase().includes("not public");
  const schemaAchs = schemaRes.ok
    ? schemaRes.data?.game?.availableGameStats?.achievements || []
    : [];
  const globalList = globalRes.ok
    ? globalRes.data?.achievementpercentages?.achievements || []
    : [];

  const schemaByName = new Map();
  for (const s of schemaAchs) {
    if (s && s.name) schemaByName.set(String(s.name), s);
  }

  const globalByName = new Map();
  for (const g of globalList) {
    if (g && g.name != null) {
      const pct = Number(g.percent);
      if (Number.isFinite(pct)) globalByName.set(String(g.name), Math.round(pct * 10) / 10);
    }
  }

  const playerList = Array.isArray(playerStats?.achievements) ? playerStats.achievements : [];
  if (!playerList.length && !schemaAchs.length) {
    return jsonResponse(
      {
        configured: true,
        appid,
        gameName: playerStats?.gameName || schemaRes.data?.game?.gameName || `App ${appid}`,
        hasAchievements: false,
        achievementsPrivate,
        reason: achievementsPrivate
          ? "Steam Game details privacy is not set to Public."
          : playerStats?.error || "This game does not have Steam achievements or stats are private.",
        fetchedAt: new Date().toISOString(),
        summary: { unlocked: 0, total: 0, pct: 0, isPerfect: false, rareUnlocked: 0 },
        achievements: [],
      },
      env,
      200,
      300
    );
  }

  const sourceList = playerList.length
    ? playerList
    : schemaAchs.map((s) => ({ apiname: s.name, achieved: 0, unlocktime: 0 }));

  const achievements = sourceList.map((item) => {
    const apiName = String(item.apiname || item.name || "");
    const schema = schemaByName.get(apiName) || {};
    const achieved = Boolean(item.achieved);
    const unlockSec = Number(item.unlocktime) || 0;
    const globalPercent = globalByName.has(apiName) ? globalByName.get(apiName) : null;
    const hidden = Boolean(schema.hidden);
    const rawDesc = String(item.description || schema.description || "").trim();
    return {
      id: apiName,
      name: String(item.name || schema.displayName || apiName),
      description: rawDesc || (hidden && !achieved ? "Hidden achievement" : ""),
      hidden,
      icon: schema.icon || "",
      iconGray: schema.icongray || schema.icon || "",
      achieved,
      unlockTime: achieved && unlockSec > 0 ? new Date(unlockSec * 1000).toISOString() : "",
      globalPercent,
      rarityTier: classifyRarityTier(globalPercent, false),
    };
  });

  const total = achievements.length;
  const unlocked = achievements.filter((a) => a.achieved).length;
  const pct = total > 0 ? Math.round((unlocked / total) * 100) : 0;
  const rareUnlocked = achievements.filter(
    (a) => a.achieved && a.globalPercent !== null && a.globalPercent < 10
  ).length;

  return jsonResponse(
    {
      configured: true,
      appid,
      gameName: playerStats?.gameName || schemaRes.data?.game?.gameName || `App ${appid}`,
      hasAchievements: total > 0,
      achievementsPrivate,
      reason: achievementsPrivate
        ? "Steam Game details privacy is not set to Public, so unlocked progress is hidden by Steam."
        : "",
      fetchedAt: new Date().toISOString(),
      summary: {
        unlocked,
        total,
        pct,
        isPerfect: total > 0 && unlocked === total,
        rareUnlocked,
      },
      achievements,
    },
    env,
    200,
    300
  );
}

// ============================================================================
// Xbox Live via OpenXBL (Profile, Titles & Per-Game Achievements)
// ============================================================================

const OPENXBL_API_BASE = "https://xbl.io/api/v2";

function getXboxConfig(env) {
  const apiKey = env && env.OPENXBL_API_KEY ? String(env.OPENXBL_API_KEY).trim() : "";
  const gamertag = String(getCfg(env, "XBOX_GAMERTAG") || "Davidjc4413").trim();
  const xuid = env && env.XBOX_XUID ? String(env.XBOX_XUID).trim() : "";
  return {
    apiKey,
    gamertag,
    xuid: /^\d{10,20}$/.test(xuid) ? xuid : "",
    isConfigured: Boolean(apiKey),
  };
}

function upgradeXboxHttps(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (/^http:\/\/images-eds\.xboxlive\.com\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\/images-eds\.xboxlive\.com\//i, "https://images-eds-ssl.xboxlive.com/");
  }
  return trimmed.replace(/^http:\/\//i, "https://");
}

async function xboxFetchJson(path, apiKey, cacheTtlSeconds = 0, bustCache = false) {
  const cache = caches.default;
  const sep = path.includes("?") ? "&" : "?";
  const cacheKey = new Request(
    `${OPENXBL_API_BASE}${path}${sep}_kf=${fingerprintKey(apiKey)}`,
    { method: "GET" }
  );

  if (cacheTtlSeconds > 0 && !bustCache) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      return { ok: true, status: 200, data: await cached.json() };
    }
  }

  const res = await fetch(`${OPENXBL_API_BASE}${path}`, {
    headers: {
      "X-Authorization": apiKey,
      Accept: "application/json",
      "Accept-Language": "en-US",
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return { ok: false, status: res.status, error: text || `OpenXBL HTTP ${res.status}` };
  }

  let data = await res.json().catch(() => null);
  if (!data) {
    return { ok: false, status: 502, error: "Invalid JSON from OpenXBL" };
  }

  // OpenXBL v2 often wraps payloads in { code, content } (sometimes stringified JSON or an error string)
  if (data && typeof data === "object" && "content" in data && "code" in data) {
    const innerCode = Number(data.code);
    if (Number.isFinite(innerCode) && innerCode >= 400) {
      const errMsg =
        typeof data.content === "string"
          ? data.content
          : data.content?.description || data.content?.message || `OpenXBL error ${innerCode}`;
      return { ok: false, status: innerCode, error: errMsg };
    }
    if (data.content && typeof data.content === "object") {
      data = data.content;
    } else if (typeof data.content === "string") {
      const trimmed = data.content.trim();
      if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        try {
          data = JSON.parse(trimmed);
        } catch {
          return { ok: false, status: 502, error: trimmed.slice(0, 240) };
        }
      } else if (trimmed) {
        return { ok: false, status: 502, error: trimmed.slice(0, 240) };
      }
    }
  }

  if (cacheTtlSeconds > 0) {
    const toCache = new Response(JSON.stringify(data), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": `public, max-age=${cacheTtlSeconds}`,
      },
    });
    await cache.put(cacheKey, toCache);
  }

  return { ok: true, status: 200, data };
}

function extractXboxProfileUser(payload, fallbackGamertag) {
  const user =
    payload?.profileUsers?.[0] ||
    payload?.people?.[0] ||
    (payload && (payload.xuid || payload.id) ? payload : null);

  if (!user) {
    return {
      xuid: "",
      gamertag: fallbackGamertag,
      gamerpic: "",
      gamerscore: 0,
      accountTier: "",
      bio: "",
    };
  }

  const settingsMap = new Map();
  if (Array.isArray(user.settings)) {
    for (const s of user.settings) {
      if (s && s.id) settingsMap.set(String(s.id), s.value);
    }
  }

  const gamertag =
    settingsMap.get("ModernGamertag") ||
    settingsMap.get("Gamertag") ||
    user.modernGamertag ||
    user.gamertag ||
    fallbackGamertag;

  const gamerscoreRaw =
    settingsMap.get("Gamerscore") ?? user.gamerScore ?? user.gamerscore ?? 0;

  const gamerpicRaw =
    settingsMap.get("GameDisplayPicRaw") ||
    user.displayPicRaw ||
    user.gamerpic ||
    "";

  return {
    xuid: String(user.id || user.xuid || ""),
    gamertag: String(gamertag || fallbackGamertag),
    gamerpic: upgradeXboxHttps(gamerpicRaw),
    gamerscore: Number(gamerscoreRaw) || 0,
    accountTier: String(settingsMap.get("AccountTier") || user.xboxOneRep || ""),
    bio: String(settingsMap.get("Bio") || ""),
  };
}

function normalizeGamertagKey(tag) {
  return String(tag || "").toLowerCase().replace(/[\s#]/g, "");
}

function extractXboxApiError(data) {
  if (!data || typeof data !== "object") return "";
  if (data.code === "ERROR" || data.error || (data.code && data.description && !data.profileUsers && !data.titles)) {
    return String(data.message || data.description || data.error || `OpenXBL code ${data.code}`);
  }
  return "";
}

async function resolveXboxTarget(cfg, bustCache = false) {
  const selfAccRes = await xboxFetchJson("/account", cfg.apiKey, 1800, bustCache);
  if (!selfAccRes.ok) {
    return { ok: false, status: selfAccRes.status, error: selfAccRes.error, rawAccountKeys: [] };
  }

  const accErr = extractXboxApiError(selfAccRes.data);
  if (accErr) {
    return {
      ok: false,
      status: 502,
      error: `OpenXBL /account error: ${accErr}`,
      rawAccountKeys: Object.keys(selfAccRes.data || {}),
    };
  }

  const selfProfile = extractXboxProfileUser(selfAccRes.data, cfg.gamertag);
  const rawAccountKeys = Object.keys(selfAccRes.data || {});

  if (cfg.xuid && cfg.xuid !== selfProfile.xuid) {
    const targetAccRes = await xboxFetchJson(`/account/${encodeURIComponent(cfg.xuid)}`, cfg.apiKey, 1800, bustCache);
    const targetProfile = targetAccRes.ok
      ? extractXboxProfileUser(targetAccRes.data, cfg.gamertag)
      : { ...selfProfile, xuid: cfg.xuid, gamertag: cfg.gamertag };
    return { ok: true, isSelf: false, profile: targetProfile, rawAccountKeys };
  }

  if (
    selfProfile.xuid &&
    (!cfg.gamertag || normalizeGamertagKey(selfProfile.gamertag) === normalizeGamertagKey(cfg.gamertag))
  ) {
    return { ok: true, isSelf: true, profile: selfProfile, rawAccountKeys };
  }

  // Try resolving target gamertag via OpenXBL /search/{gamertag}
  if (cfg.gamertag) {
    const searchRes = await xboxFetchJson(
      `/search/${encodeURIComponent(cfg.gamertag)}`,
      cfg.apiKey,
      86400,
      bustCache
    );
    if (searchRes.ok && !extractXboxApiError(searchRes.data)) {
      const found = extractXboxProfileUser(searchRes.data, cfg.gamertag);
      if (found.xuid) {
        return {
          ok: true,
          isSelf: Boolean(selfProfile.xuid && found.xuid === selfProfile.xuid),
          profile: found,
          rawAccountKeys,
        };
      }
    }
  }

  return { ok: true, isSelf: true, profile: selfProfile, rawAccountKeys };
}

function normalizeXboxTitle(t) {
  const ach = t?.achievement || {};
  const currentGamerscore = Number(ach.currentGamerscore ?? t.currentGamerscore ?? 0) || 0;
  const maxGamerscore = Number(ach.totalGamerscore ?? ach.maxGamerscore ?? t.maxGamerscore ?? 0) || 0;
  const earnedAchievements = Number(ach.currentAchievements ?? ach.earnedAchievements ?? t.earnedAchievements ?? 0) || 0;
  const totalAchievements = Number(ach.totalAchievements ?? t.totalAchievements ?? 0) || 0;
  const progressPctRaw = ach.progressPercentage ?? t.progressPercentage;
  const progressPercentage = Number.isFinite(Number(progressPctRaw))
    ? Math.round(Number(progressPctRaw))
    : maxGamerscore > 0
      ? Math.round((currentGamerscore / maxGamerscore) * 100)
      : 0;

  const lastPlayed =
    t?.titleHistory?.lastTimePlayed ||
    t?.lastTimePlayed ||
    "";

  const devices = Array.isArray(t?.devices) ? t.devices.map(String) : [];

  return {
    titleId: String(t?.titleId || ""),
    name: String(t?.name || "Unknown Title"),
    displayImage: upgradeXboxHttps(t?.displayImage || ""),
    type: String(t?.type || "Game"),
    devices,
    currentGamerscore,
    maxGamerscore,
    earnedAchievements,
    totalAchievements,
    progressPercentage: Math.min(100, Math.max(0, progressPercentage)),
    isCompleted:
      (maxGamerscore > 0 && currentGamerscore >= maxGamerscore) ||
      (totalAchievements > 0 && earnedAchievements >= totalAchievements),
    lastTimePlayed: lastPlayed && !String(lastPlayed).startsWith("0001-") ? String(lastPlayed) : "",
  };
}

function normalizeXboxAchievement(a) {
  // Handle both Xbox One/Series/PC (progressState, progression, rewards, mediaAssets)
  // and Xbox 360 legacy shapes (unlocked, gamerscore, imageUnlocked, timeUnlocked)
  const progressState = String(a?.progressState || "");
  const achieved =
    progressState.toLowerCase() === "achieved" ||
    Boolean(a?.unlocked) ||
    String(a?.progression?.achievementState || "").toLowerCase() === "achieved";
  const inProgress =
    !achieved &&
    (progressState.toLowerCase() === "inprogress" ||
      String(a?.progression?.achievementState || "").toLowerCase() === "inprogress");

  const rawTime =
    a?.progression?.timeUnlocked ||
    a?.timeUnlocked ||
    "";
  const unlockTime =
    achieved && rawTime && !String(rawTime).startsWith("0001-")
      ? String(rawTime)
      : "";

  let gamerscore = Number(a?.gamerscore) || 0;
  if (!gamerscore && Array.isArray(a?.rewards)) {
    const gsReward = a.rewards.find((r) => String(r?.type || "").toLowerCase() === "gamerscore");
    if (gsReward) gamerscore = Number(gsReward.value) || 0;
  }

  let icon = "";
  if (Array.isArray(a?.mediaAssets) && a.mediaAssets.length) {
    const iconAsset = a.mediaAssets.find((m) => String(m?.type || m?.name || "").toLowerCase().includes("icon")) || a.mediaAssets[0];
    icon = upgradeXboxHttps(iconAsset?.url || "");
  } else if (a?.imageUnlocked) {
    icon = upgradeXboxHttps(a.imageUnlocked);
  }

  const rarityPctRaw = a?.rarity?.currentPercentage;
  const globalPercent = Number.isFinite(Number(rarityPctRaw))
    ? Math.round(Number(rarityPctRaw) * 10) / 10
    : null;
  const isRare =
    String(a?.rarity?.currentCategory || "").toLowerCase() === "rare" ||
    (globalPercent !== null && globalPercent < 10);

  const reqs = Array.isArray(a?.progression?.requirements)
    ? a.progression.requirements
        .map((r) => ({
          current: Number(r.current) || 0,
          target: Number(r.target) || 0,
        }))
        .filter((r) => r.target > 0)
    : [];

  const isSecret = Boolean(a?.isSecret);
  const desc = achieved
    ? String(a?.description || a?.lockedDescription || "").trim()
    : String(a?.lockedDescription || a?.description || (isSecret ? "Secret achievement" : "")).trim();

  return {
    id: String(a?.id || ""),
    name: String(a?.name || "Achievement"),
    description: desc,
    isSecret,
    achieved,
    inProgress,
    unlockTime,
    gamerscore,
    icon,
    globalPercent,
    isRare,
    rarityTier: classifyRarityTier(globalPercent, isRare),
    requirements: reqs,
  };
}

async function handleXboxProfile(env, bustCache = false, debugMode = false) {
  const cfg = getXboxConfig(env);
  if (!cfg.isConfigured) {
    return jsonResponse(
      {
        configured: false,
        gamertag: cfg.gamertag,
      },
      env,
      200,
      15
    );
  }

  const targetRes = await resolveXboxTarget(cfg, bustCache);
  if (!targetRes.ok) {
    return jsonResponse(
      {
        configured: true,
        error: targetRes.error || "Failed to connect to OpenXBL",
        ...(debugMode ? { debug: { status: targetRes.status, rawAccountKeys: targetRes.rawAccountKeys } } : {}),
      },
      env,
      targetRes.status === 401 || targetRes.status === 403 ? 502 : 500,
      10
    );
  }

  const { isSelf, profile } = targetRes;
  const achPath = isSelf || !profile.xuid ? "/achievements" : `/achievements/player/${encodeURIComponent(profile.xuid)}`;
  const presencePath = isSelf || !profile.xuid ? "/presence" : `/${encodeURIComponent(profile.xuid)}/presence`;

  let [titlesRes, presenceRes] = await Promise.all([
    xboxFetchJson(achPath, cfg.apiKey, 600, bustCache),
    xboxFetchJson(presencePath, cfg.apiKey, 120, bustCache),
  ]);

  let titlesApiErr = titlesRes.ok ? extractXboxApiError(titlesRes.data) : titlesRes.error;
  let rawTitles = titlesRes.ok && Array.isArray(titlesRes.data?.titles) ? titlesRes.data.titles : [];

  // Fallback to /player/titleHistory if /achievements returned empty or failed
  let fallbackUsed = "";
  if (!rawTitles.length) {
    const historyPath =
      isSelf || !profile.xuid
        ? "/player/titleHistory"
        : `/player/titleHistory/${encodeURIComponent(profile.xuid)}`;
    const histRes = await xboxFetchJson(historyPath, cfg.apiKey, 600, bustCache);
    if (histRes.ok && Array.isArray(histRes.data?.titles) && histRes.data.titles.length) {
      rawTitles = histRes.data.titles;
      titlesRes = histRes;
      titlesApiErr = "";
      fallbackUsed = historyPath;
    }
  }

  if (!titlesRes.ok && !rawTitles.length) {
    return jsonResponse(
      {
        configured: true,
        error: titlesApiErr || "Failed to load Xbox game history from OpenXBL",
        ...(debugMode
          ? {
              debug: {
                achPath,
                titlesStatus: titlesRes.status,
                rawAccountKeys: targetRes.rawAccountKeys,
                xuidFound: Boolean(profile.xuid),
              },
            }
          : {}),
      },
      env,
      502,
      10
    );
  }

  const games = rawTitles
    .map(normalizeXboxTitle)
    .filter((g) => g.titleId && g.name)
    .sort((a, b) => {
      const ta = a.lastTimePlayed ? Date.parse(a.lastTimePlayed) : 0;
      const tb = b.lastTimePlayed ? Date.parse(b.lastTimePlayed) : 0;
      return tb - ta;
    });

  let presenceState = "Offline";
  let currentGame = "";
  if (presenceRes.ok) {
    const pObj = Array.isArray(presenceRes.data) ? presenceRes.data[0] : presenceRes.data;
    if (pObj?.state) presenceState = String(pObj.state);
    const activeDevice = Array.isArray(pObj?.devices) ? pObj.devices[0] : null;
    const activeTitle = Array.isArray(activeDevice?.titles)
      ? activeDevice.titles.find((t) => t?.placement === "Full" && t?.state === "Active") ||
        activeDevice.titles[0]
      : null;
    if (activeTitle?.name && presenceState.toLowerCase() === "online") {
      const candidate = String(activeTitle.name).trim();
      const generic = new Set(["online", "home", "xbox", "xbox app", "dashboard"]);
      if (candidate && !generic.has(candidate.toLowerCase())) {
        currentGame = candidate;
      }
    }
  }

  const totalAchievementsUnlocked = games.reduce((acc, g) => acc + g.earnedAchievements, 0);
  const completedGames = games.filter((g) => g.isCompleted).length;
  const sumCurrentGs = games.reduce((acc, g) => acc + g.currentGamerscore, 0);
  const totalMaxGamerscore = games.reduce((acc, g) => acc + g.maxGamerscore, 0);
  const gamerscore = profile.gamerscore || sumCurrentGs;

  const warning =
    titlesApiErr ||
    (!profile.xuid && games.length === 0
      ? "OpenXBL returned an empty Xbox profile. Re-authenticate your Xbox account at xbl.io or check your Xbox privacy settings."
      : "");

  return jsonResponse(
    {
      configured: true,
      error: warning || undefined,
      fetchedAt: new Date().toISOString(),
      profile: {
        ...profile,
        gamerscore,
        presenceState,
        currentGame,
        profileUrl: `https://www.xbox.com/en-US/play/user/${encodeURIComponent(profile.gamertag)}`,
      },
      summary: {
        gamerscore,
        totalGames: games.length,
        completedGames,
        totalAchievementsUnlocked,
        totalMaxGamerscore,
      },
      games,
      ...(debugMode
        ? {
            debug: {
              isSelf,
              achPath,
              fallbackUsed,
              rawAccountKeys: targetRes.rawAccountKeys,
              titlesKeys: Object.keys(titlesRes.data || {}),
              titlesCount: rawTitles.length,
              presenceStatus: presenceRes.status,
              titlesApiErr,
            },
          }
        : {}),
    },
    env,
    200,
    debugMode ? 0 : 300
  );
}

async function handleXboxAchievements(env, rawTitleId, bustCache = false) {
  const cfg = getXboxConfig(env);
  if (!cfg.isConfigured) {
    return jsonResponse({ configured: false, error: "OPENXBL_API_KEY is not configured." }, env, 200, 15);
  }

  const titleId = String(rawTitleId || "").trim();
  if (!/^\d{1,20}$/.test(titleId)) {
    return jsonResponse({ error: "Invalid or missing titleId parameter." }, env, 400, 0);
  }

  const targetRes = await resolveXboxTarget(cfg, false);
  if (!targetRes.ok) {
    return jsonResponse({ error: targetRes.error || "Failed to resolve Xbox profile" }, env, 502, 10);
  }

  const path = targetRes.isSelf
    ? `/achievements/title/${encodeURIComponent(titleId)}`
    : `/achievements/player/${encodeURIComponent(targetRes.profile.xuid)}/${encodeURIComponent(titleId)}`;

  const res = await xboxFetchJson(path, cfg.apiKey, 600, bustCache);
  if (!res.ok) {
    return jsonResponse(
      { configured: true, titleId, error: res.error || "Failed to load Xbox achievements" },
      env,
      502,
      10
    );
  }

  const rawList = Array.isArray(res.data?.achievements) ? res.data.achievements : [];
  const achievements = rawList.map(normalizeXboxAchievement);

  const total = achievements.length;
  const unlocked = achievements.filter((a) => a.achieved).length;
  const currentGamerscore = achievements
    .filter((a) => a.achieved)
    .reduce((acc, a) => acc + a.gamerscore, 0);
  const maxGamerscore = achievements.reduce((acc, a) => acc + a.gamerscore, 0);
  const pct = total > 0 ? Math.round((unlocked / total) * 100) : 0;
  const rareUnlocked = achievements.filter((a) => a.achieved && a.isRare).length;

  return jsonResponse(
    {
      configured: true,
      titleId,
      hasAchievements: total > 0,
      fetchedAt: new Date().toISOString(),
      summary: {
        unlocked,
        total,
        pct,
        currentGamerscore,
        maxGamerscore,
        isCompleted: total > 0 && unlocked === total,
        rareUnlocked,
      },
      achievements,
    },
    env,
    200,
    300
  );
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    if (request.method !== "GET") {
      return jsonResponse({ error: "Method not allowed" }, env, 405, 0);
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "");
    const apiKey = getApiKey(env);
    const spotifyCfg = getSpotifyConfig(env);
    const steamCfg = getSteamConfig(env);
    const xboxCfg = getXboxConfig(env);
    const bustCache = url.searchParams.get("bust") === "1";

    if (path === "" || path === "/api/health") {
      return jsonResponse(
        {
          ok: true,
          configured: Boolean(apiKey),
          spotifyConfigured: spotifyCfg.isConfigured,
          spotifyClientReady: spotifyCfg.hasClient,
          steamConfigured: steamCfg.isConfigured,
          steamVanity: steamCfg.vanity,
          xboxConfigured: xboxCfg.isConfigured,
          xboxGamertag: xboxCfg.gamertag,
          riotId: `${getCfg(env, "RIOT_GAME_NAME")}#${getCfg(env, "RIOT_TAG_LINE")}`,
          platform: getCfg(env, "RIOT_PLATFORM"),
        },
        env,
        200,
        5
      );
    }

    // Steam routes
    if (path === "/api/steam/profile") {
      return handleSteamProfile(env, bustCache);
    }

    if (path === "/api/steam/achievements") {
      const appid = url.searchParams.get("appid") || "";
      return handleSteamAchievements(env, appid, bustCache);
    }

    if (path === "/api/steam/cover") {
      const appid = url.searchParams.get("appid") || "";
      return handleSteamCover(env, appid);
    }

    // Xbox routes
    if (path === "/api/xbox/profile") {
      const debugMode = url.searchParams.get("debug") === "1";
      return handleXboxProfile(env, bustCache, debugMode);
    }

    if (path === "/api/xbox/achievements") {
      const titleId = url.searchParams.get("titleId") || "";
      return handleXboxAchievements(env, titleId, bustCache);
    }

    // Spotify routes work independently of RIOT_API_KEY
    if (path === "/api/spotify") {
      return handleSpotifyNow(env, bustCache);
    }

    if (path === "/api/spotify/details") {
      const range = url.searchParams.get("range") || "this_week";
      const tzOffset = url.searchParams.get("tzOffset") || "";
      return handleSpotifyDetails(env, range, bustCache, tzOffset);
    }

    if (path === "/api/spotify/login") {
      return handleSpotifyLogin(request, env);
    }

    if (path === "/api/spotify/callback") {
      return handleSpotifyCallback(request, env);
    }

    if (!apiKey) {
      return jsonResponse(
        { error: "RIOT_API_KEY secret is not configured in Cloudflare Worker settings." },
        env,
        503,
        0
      );
    }

    if (path === "/api/profile") {
      const count = url.searchParams.get("count") || 15;
      return handleProfile(env, apiKey, count, bustCache);
    }

    if (path === "/api/live") {
      return handleLiveGame(env, apiKey, bustCache);
    }

    return jsonResponse({ error: "Not found" }, env, 404, 0);
  },
};
