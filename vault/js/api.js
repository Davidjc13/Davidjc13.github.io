import {
  APP_BASE,
  CDRAGON_EMOTES_URL,
  CDRAGON_ICONS_URL,
  CDRAGON_SKINS_URL,
  CDRAGON_WARD_SKINS_URL,
  DDRAGON_BASE,
  LANYARD_API_BASE,
  state,
} from "./state.js?v=15";
import { getShareHashFromUrl, normalizeRarity, normalizeSlug } from "./utils.js?v=15";

export async function loadLocalSkinData() {
  const shared = getShareHashFromUrl();
  if (shared) {
    state.fromShareLink = true;
    return shared;
  }
  state.fromShareLink = false;

  if (window.location.protocol !== "file:") {
    try {
      const dataUrl = new URL(`data/my-skins.json?t=${Date.now()}`, APP_BASE);
      const res = await fetch(dataUrl, { cache: "no-store" });
      if (res.ok) return await res.json();
    } catch {}
  }

  if (window.LOL_SKINS_DATA && Array.isArray(window.LOL_SKINS_DATA.skinIds)) {
    return window.LOL_SKINS_DATA;
  }

  return {
    summoner: "No Synced Data",
    profileIconId: 29,
    syncedAt: null,
    skinIds: [],
    matches: [],
    ranked: {},
    mastery: {},
    isDemo: true,
  };
}

export async function loadLocalInventoryData() {
  if (window.location.protocol !== "file:") {
    try {
      const dataUrl = new URL(`data/my-inventory.json?t=${Date.now()}`, APP_BASE);
      const res = await fetch(dataUrl, { cache: "no-store" });
      if (res.ok) return await res.json();
    } catch {}
  }

  if (window.LOL_INVENTORY_DATA && typeof window.LOL_INVENTORY_DATA === "object") {
    return window.LOL_INVENTORY_DATA;
  }

  return null;
}

const DDRAGON_CACHE_KEY = "lolskin_ddragon_catalog_v1";

function applyDDragonCatalog(patch, championsList, spellsEntries) {
  state.patch = patch;
  state.summonerSpellsById.clear();
  for (const [key, id] of spellsEntries || []) {
    state.summonerSpellsById.set(Number(key), id);
  }

  let totalSkins = 0;
  state.championsById.clear();
  state.championBySlug.clear();

  for (const obj of championsList || []) {
    totalSkins += Array.isArray(obj.skins) ? obj.skins.length : 0;
    state.championsById.set(obj.key, obj);
    state.championBySlug.set(normalizeSlug(obj.name), obj);
    state.championBySlug.set(normalizeSlug(obj.id), obj);
    if (obj.id === "Nunu") state.championBySlug.set("nunu", obj);
    if (obj.id === "MonkeyKing") state.championBySlug.set("wukong", obj);
  }

  state.totalCatalogSkins = totalSkins;
}

export function hydrateDDragonFromCache() {
  try {
    const raw = localStorage.getItem(DDRAGON_CACHE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed?.patch || !Array.isArray(parsed.champions) || parsed.champions.length < 100) {
      return false;
    }
    applyDDragonCatalog(parsed.patch, parsed.champions, parsed.spells || []);
    return true;
  } catch {
    return false;
  }
}

export async function fetchDDragonCatalog(skipIfSamePatch = false) {
  const versionsRes = await fetch(`${DDRAGON_BASE}/api/versions.json`);
  if (!versionsRes.ok) throw new Error("Failed to fetch Data Dragon versions.");
  const versions = await versionsRes.json();
  const patch = versions[0];

  if (skipIfSamePatch && state.patch === patch && state.championsById.size > 0) {
    return false;
  }

  const [champRes, spellsRes] = await Promise.all([
    fetch(`${DDRAGON_BASE}/cdn/${patch}/data/en_US/championFull.json`),
    fetch(`${DDRAGON_BASE}/cdn/${patch}/data/en_US/summoner.json`),
  ]);
  if (!champRes.ok) throw new Error("Failed to fetch Data Dragon champion catalog.");
  const champJson = await champRes.json();

  const spellsEntries = [];
  if (spellsRes.ok) {
    const spellsJson = await spellsRes.json();
    for (const sp of Object.values(spellsJson.data || {})) {
      spellsEntries.push([Number(sp.key), sp.id]);
    }
  }

  const championsList = [];
  for (const champ of Object.values(champJson.data)) {
    const numericKey = Number(champ.key);
    // Exclude base skin (num 0) and chroma variants (which carry parentSkin in newer Data Dragon patches)
    const nonBaseSkins = (champ.skins || []).filter(
      (s) => Number(s.num) !== 0 && s.parentSkin == null
    );
    championsList.push({
      key: numericKey,
      id: champ.id,
      name: champ.name,
      title: champ.title,
      tags: Array.isArray(champ.tags) ? champ.tags : [],
      skins: nonBaseSkins.map((s) => ({
        id: Number(s.id),
        num: Number(s.num),
        name: s.name,
      })),
    });
  }

  applyDDragonCatalog(patch, championsList, spellsEntries);

  try {
    localStorage.setItem(
      DDRAGON_CACHE_KEY,
      JSON.stringify({ patch, champions: championsList, spells: spellsEntries })
    );
  } catch {}

  return true;
}

export async function fetchCDragonRarities(onReady) {
  try {
    const res = await fetch(CDRAGON_SKINS_URL);
    if (!res.ok) return;
    const data = await res.json();
    state.chromasById.clear();
    state.chromasBySkinId.clear();
    for (const [idStr, info] of Object.entries(data)) {
      const id = Number(idStr);
      if (!Number.isFinite(id)) continue;
      const rarity = normalizeRarity(info.rarity);
      state.rarityMap.set(id, {
        rarityKey: rarity.key,
        rarityLabel: rarity.label,
        isLegacy: Boolean(info.isLegacy),
      });
      if (Array.isArray(info.chromas) && info.chromas.length > 0) {
        const list = [];
        for (const ch of info.chromas) {
          const cid = Number(ch.id);
          if (!Number.isFinite(cid)) continue;
          const entry = {
            id: cid,
            skinId: id,
            name: ch.name || `Chroma #${cid}`,
            colors: Array.isArray(ch.colors) ? ch.colors : [],
            chromaPath: ch.chromaPath || "",
          };
          state.chromasById.set(cid, entry);
          list.push(entry);
        }
        if (list.length) state.chromasBySkinId.set(id, list);
      }
    }
    if (onReady) onReady();
  } catch {}
}

export async function fetchCDragonInventoryCatalogs(onReady) {
  if (state.inventoryCatalogsLoaded || state.inventoryCatalogsLoading) return;
  state.inventoryCatalogsLoading = true;
  try {
    const [wardsRes, iconsRes, emotesRes] = await Promise.allSettled([
      fetch(CDRAGON_WARD_SKINS_URL).then((r) => (r.ok ? r.json() : null)),
      fetch(CDRAGON_ICONS_URL).then((r) => (r.ok ? r.json() : null)),
      fetch(CDRAGON_EMOTES_URL).then((r) => (r.ok ? r.json() : null)),
    ]);

    if (wardsRes.status === "fulfilled" && Array.isArray(wardsRes.value)) {
      state.wardSkinsCatalog.clear();
      for (const w of wardsRes.value) {
        const id = Number(w.id);
        if (!Number.isFinite(id)) continue;
        state.wardSkinsCatalog.set(id, {
          id,
          name: w.name || `Ward #${id}`,
          description: w.description || "",
          isLegacy: Boolean(w.isLegacy),
          imagePath: w.wardImagePath || "",
        });
      }
    }

    if (iconsRes.status === "fulfilled" && Array.isArray(iconsRes.value)) {
      state.iconsCatalog.clear();
      for (const ic of iconsRes.value) {
        const id = Number(ic.id);
        if (!Number.isFinite(id)) continue;
        state.iconsCatalog.set(id, {
          id,
          title: ic.title || `Icon #${id}`,
          yearReleased: Number(ic.yearReleased) || 0,
          isLegacy: Boolean(ic.isLegacy),
          imagePath: ic.imagePath || "",
        });
      }
    }

    if (emotesRes.status === "fulfilled" && Array.isArray(emotesRes.value)) {
      state.emotesCatalog.clear();
      for (const em of emotesRes.value) {
        const id = Number(em.id);
        if (!Number.isFinite(id)) continue;
        state.emotesCatalog.set(id, {
          id,
          name: em.name || `Emote #${id}`,
          description: em.description || "",
          inventoryIcon: em.inventoryIcon || "",
        });
      }
    }

    state.inventoryCatalogsLoaded = true;
  } catch {
    // Non-fatal: inventory still renders with IDs / fallback DDragon URLs
  } finally {
    state.inventoryCatalogsLoading = false;
    if (onReady) onReady();
  }
}

export async function fetchWorkerProfile(count = 15, bust = false) {
  const qs = `?count=${count}${bust ? "&bust=1" : ""}`;
  const res = await fetch(`${state.liveApiUrl}/api/profile${qs}`, { cache: "no-store" });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Worker HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!data || data.error) throw new Error(data?.error || "Invalid live profile response");
  return data;
}

export async function fetchWorkerLiveGame(bust = false) {
  const qs = bust ? "?bust=1" : "";
  const res = await fetch(`${state.liveApiUrl}/api/live${qs}`, { cache: "no-store" });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Worker HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchWorkerSpotifyNow(bust = false) {
  const qs = bust ? "?bust=1" : "";
  const res = await fetch(`${state.liveApiUrl}/api/spotify${qs}`, { cache: "no-store" });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Spotify Worker HTTP ${res.status}`);
  }
  return res.json();
}

const SPOTIFY_VALID_RANGES = new Set(["today", "this_week", "short_term", "medium_term", "long_term"]);

export async function fetchWorkerSpotifyDetails(range = "this_week", bust = false) {
  const safeRange = SPOTIFY_VALID_RANGES.has(range) ? range : "this_week";
  const tzOffset = new Date().getTimezoneOffset();
  const qs = `?range=${encodeURIComponent(safeRange)}&tzOffset=${encodeURIComponent(tzOffset)}${bust ? "&bust=1" : ""}`;
  const res = await fetch(`${state.liveApiUrl}/api/spotify/details${qs}`, { cache: "no-store" });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Spotify Worker HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchDiscordPresence(userId) {
  if (!userId) return { ok: false, notMonitored: false, data: null };
  const res = await fetch(`${LANYARD_API_BASE}/${encodeURIComponent(userId)}`, {
    cache: "no-store",
  });
  const body = await res.json().catch(() => null);
  if (res.status === 404 || body?.error?.code === "user_not_monitored") {
    return { ok: false, notMonitored: true, data: null };
  }
  if (!res.ok || !body?.success || !body.data) {
    throw new Error(body?.error?.message || `Lanyard HTTP ${res.status}`);
  }
  return { ok: true, notMonitored: false, data: body.data };
}

export async function loadLocalSteamData() {
  if (window.location.protocol !== "file:") {
    try {
      const dataUrl = new URL(`data/steam.json?t=${Date.now()}`, APP_BASE);
      const res = await fetch(dataUrl, { cache: "no-store" });
      if (res.ok) return await res.json();
    } catch {}
  }
  if (window.VAULT_STEAM_DATA && typeof window.VAULT_STEAM_DATA === "object") {
    return window.VAULT_STEAM_DATA;
  }
  return null;
}

export async function loadLocalXboxData() {
  if (window.location.protocol !== "file:") {
    try {
      const dataUrl = new URL(`data/xbox.json?t=${Date.now()}`, APP_BASE);
      const res = await fetch(dataUrl, { cache: "no-store" });
      if (res.ok) return await res.json();
    } catch {}
  }
  if (window.VAULT_XBOX_DATA && typeof window.VAULT_XBOX_DATA === "object") {
    return window.VAULT_XBOX_DATA;
  }
  return null;
}

export async function fetchWorkerSteamProfile(bust = false) {
  const qs = bust ? "?bust=1" : "";
  const res = await fetch(`${state.liveApiUrl}/api/steam/profile${qs}`, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Steam Worker HTTP ${res.status}`);
  }
  return body;
}

export async function fetchWorkerSteamAchievements(appid, bust = false) {
  const qs = `?appid=${encodeURIComponent(appid)}${bust ? "&bust=1" : ""}`;
  const res = await fetch(`${state.liveApiUrl}/api/steam/achievements${qs}`, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Steam Achievements HTTP ${res.status}`);
  }
  return body;
}

export async function fetchWorkerXboxProfile(bust = false) {
  const qs = bust ? "?bust=1" : "";
  const res = await fetch(`${state.liveApiUrl}/api/xbox/profile${qs}`, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Xbox Worker HTTP ${res.status}`);
  }
  return body;
}

export async function fetchWorkerXboxAchievements(titleId, bust = false) {
  const qs = `?titleId=${encodeURIComponent(titleId)}${bust ? "&bust=1" : ""}`;
  const res = await fetch(`${state.liveApiUrl}/api/xbox/achievements${qs}`, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Xbox Achievements HTTP ${res.status}`);
  }
  return body;
}
