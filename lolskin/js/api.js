import { APP_BASE, CDRAGON_SKINS_URL, DDRAGON_BASE, state } from "./state.js";
import { getShareHashFromUrl, normalizeRarity, normalizeSlug } from "./utils.js";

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

export async function fetchDDragonCatalog() {
  const versionsRes = await fetch(`${DDRAGON_BASE}/api/versions.json`);
  if (!versionsRes.ok) throw new Error("Failed to fetch Data Dragon versions.");
  const versions = await versionsRes.json();
  const patch = versions[0];
  state.patch = patch;

  const [champRes, spellsRes] = await Promise.all([
    fetch(`${DDRAGON_BASE}/cdn/${patch}/data/en_US/championFull.json`),
    fetch(`${DDRAGON_BASE}/cdn/${patch}/data/en_US/summoner.json`),
  ]);
  if (!champRes.ok) throw new Error("Failed to fetch Data Dragon champion catalog.");
  const champJson = await champRes.json();

  if (spellsRes.ok) {
    const spellsJson = await spellsRes.json();
    state.summonerSpellsById.clear();
    for (const sp of Object.values(spellsJson.data || {})) {
      state.summonerSpellsById.set(Number(sp.key), sp.id);
    }
  }

  let totalSkins = 0;
  state.championsById.clear();
  state.championBySlug.clear();

  for (const champ of Object.values(champJson.data)) {
    const numericKey = Number(champ.key);
    // Exclude base skin (num 0) and chroma variants (which carry parentSkin in newer Data Dragon patches)
    const nonBaseSkins = (champ.skins || []).filter(
      (s) => Number(s.num) !== 0 && s.parentSkin == null
    );
    totalSkins += nonBaseSkins.length;

    const obj = {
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
    };

    state.championsById.set(numericKey, obj);
    state.championBySlug.set(normalizeSlug(champ.name), obj);
    state.championBySlug.set(normalizeSlug(champ.id), obj);
    if (champ.id === "Nunu") state.championBySlug.set("nunu", obj);
    if (champ.id === "MonkeyKing") state.championBySlug.set("wukong", obj);
  }

  state.totalCatalogSkins = totalSkins;
}

export async function fetchCDragonRarities(onReady) {
  try {
    const res = await fetch(CDRAGON_SKINS_URL);
    if (!res.ok) return;
    const data = await res.json();
    for (const [idStr, info] of Object.entries(data)) {
      const id = Number(idStr);
      if (!Number.isFinite(id)) continue;
      const rarity = normalizeRarity(info.rarity);
      state.rarityMap.set(id, {
        rarityKey: rarity.key,
        rarityLabel: rarity.label,
        isLegacy: Boolean(info.isLegacy),
      });
    }
    if (onReady) onReady();
  } catch {}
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

export async function fetchWorkerSpotifyDetails(range = "this_week", bust = false) {
  const safeRange = range === "short_term" ? "short_term" : "this_week";
  const qs = `?range=${encodeURIComponent(safeRange)}${bust ? "&bust=1" : ""}`;
  const res = await fetch(`${state.liveApiUrl}/api/spotify/details${qs}`, { cache: "no-store" });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Spotify Worker HTTP ${res.status}`);
  }
  return res.json();
}
