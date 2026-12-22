import {
  LANYARD_WS_URL,
  resolveDiscordConfig,
  resolveLiveApiUrl,
  resolveVaultConfig,
  state,
} from "./state.js?v=15";
import {
  fetchCDragonInventoryCatalogs,
  fetchCDragonRarities,
  fetchDDragonCatalog,
  fetchDiscordPresence,
  fetchWorkerLiveGame,
  fetchWorkerProfile,
  fetchWorkerSpotifyDetails,
  fetchWorkerSpotifyNow,
  fetchWorkerSteamAchievements,
  fetchWorkerSteamProfile,
  fetchWorkerXboxAchievements,
  fetchWorkerXboxProfile,
  hydrateDDragonFromCache,
  loadLocalInventoryData,
  loadLocalSkinData,
  loadLocalSteamData,
  loadLocalXboxData,
} from "./api.js?v=15";
import {
  buildChampionUrl,
  buildHubUrl,
  buildSpotifyUrl,
  buildSteamUrl,
  buildViewUrl,
  buildXboxUrl,
  getRouteFromLocation,
  pushOrReplaceUrl,
  updateDocumentTitle,
} from "./router.js?v=15";
import {
  encodeShareHash,
  normalizeSlug,
  showToast,
} from "./utils.js?v=15";
import {
  getDiscordHandle,
  renderCompactDiscord,
  renderCompactSpotify,
  renderHeaderAndKpi,
  renderLiveIndicators,
  renderVaultIdentityAndNav,
} from "./views/header.js?v=15";
import {
  closeModal,
  renderSkins,
  stepModal,
} from "./views/skins.js?v=15";
import { renderInventory } from "./views/inventory.js?v=15";
import { renderMatches } from "./views/matches.js?v=15";
import { renderLivePanel } from "./views/live.js?v=15";
import {
  createDemoSpotifyData,
  renderSpotifyPanel,
} from "./views/spotify.js?v=15";
import { renderHubPanel } from "./views/hub.js?v=15";
import {
  createDemoSteamAchievements,
  createDemoSteamData,
  renderSteamPanel,
} from "./views/steam.js?v=15";
import {
  createDemoXboxAchievements,
  createDemoXboxData,
  renderXboxPanel,
} from "./views/xbox.js?v=15";

// --- View Render Helpers ---
function renderHub() {
  renderHubPanel({
    onOpenVault: (vault) => setActiveVault(vault, {}, "push"),
    onSelectSteamGame: (appid) => setActiveVault("steam", { gameId: String(appid) }, "push"),
    onSelectXboxGame: (titleId) => setActiveVault("xbox", { gameId: String(titleId) }, "push"),
  });
}

function renderLive() {
  renderLivePanel({
    onSelectChampion: (champ) => setActiveVault("lol", { champ }, "push"),
    onSwitchTab: (tab) => {
      if (tab === "spotify") setActiveVault("spotify", {}, "push");
      else setActiveVault("lol", { tab }, "push");
    },
    onRefreshLive: (bust) => refreshLiveGame(true, bust),
    onConnectWorker: async () => {
      await Promise.all([
        refreshProfile(true),
        refreshLiveGame(true),
        refreshSpotifyNow(true, false),
        refreshSteamProfile(false),
        refreshXboxProfile(false),
      ]);
      startLivePolling();
      startSpotifyPolling();
    },
  });
}

function renderSpotify() {
  renderSpotifyPanel({
    onFetchDetails: (range, bust) => refreshSpotifyDetails(range, bust),
    onEnterDemo: () => {
      const demo = createDemoSpotifyData();
      state.spotifyDemoMode = true;
      state.spotifyDetails = demo;
      state.spotifyNow = demo;
      state.spotifyFetchedAtMs = Date.now();
      renderCompactSpotify(handleTrackEnded);
      renderSpotify();
    },
    onExitDemo: () => {
      state.spotifyDemoMode = false;
      state.spotifyDetails = null;
      state.spotifyDetailsByRange.clear();
      state.spotifyNow = null;
      refreshSpotifyNow(true, false);
      refreshSpotifyDetails(state.spotifyRange, false);
    },
  });
}

function renderSteam() {
  renderSteamPanel({
    onSelectGame: (appid) => {
      setActiveVault("steam", { gameId: appid ? String(appid) : null }, "push");
    },
    onReloadTrophies: (appid, bust) => loadSteamAchievements(appid, bust),
    onRefresh: (bust) => refreshSteamProfile(bust, true),
    onEnterDemo: () => {
      state.steamDemoMode = true;
      state.steamData = createDemoSteamData();
      state.steamError = "";
      state.steamSelectedAppId = null;
      renderVaultIdentityAndNav();
      renderSteam();
      if (state.activeVault === "hub") renderHub();
    },
    onExitDemo: () => {
      state.steamDemoMode = false;
      state.steamData = state.steamLocalSnapshot || null;
      state.steamSelectedAppId = null;
      state.steamAchievementsByApp.clear();
      refreshSteamProfile(true, false);
    },
  });
}

function renderXbox() {
  renderXboxPanel({
    onSelectGame: (titleId) => {
      setActiveVault("xbox", { gameId: titleId ? String(titleId) : null }, "push");
    },
    onReloadTrophies: (titleId, bust) => loadXboxAchievements(titleId, bust),
    onRefresh: (bust) => refreshXboxProfile(bust, true),
    onEnterDemo: () => {
      state.xboxDemoMode = true;
      state.xboxData = createDemoXboxData();
      state.xboxError = "";
      state.xboxSelectedTitleId = null;
      renderVaultIdentityAndNav();
      renderXbox();
      if (state.activeVault === "hub") renderHub();
    },
    onExitDemo: () => {
      state.xboxDemoMode = false;
      state.xboxData = state.xboxLocalSnapshot || null;
      state.xboxSelectedTitleId = null;
      state.xboxAchievementsByTitle.clear();
      refreshXboxProfile(true, false);
    },
  });
}

function renderAll() {
  renderHeaderAndKpi();
  renderVaultIdentityAndNav();
  renderCompactDiscord();
  renderCompactSpotify(handleTrackEnded);
  if (state.userData && state.championsById.size) {
    renderSkins(setActiveChampion);
    renderMatches(setActiveChampion);
  }
  if (state.activeVault === "hub") renderHub();
  if (state.activeVault === "lol" && state.activeTab === "inventory") renderInventory(setActiveChampion);
  if (state.activeVault === "lol" && state.activeTab === "live") renderLive();
  if (state.activeVault === "steam") renderSteam();
  if (state.activeVault === "xbox") renderXbox();
  if (state.activeVault === "spotify") renderSpotify();
  updateDocumentTitle();
}

// --- Navigation & Vault Orchestration ---
function setActiveChampion(champ, historyMode = "push") {
  state.activeVault = "lol";
  state.activeChamp = champ;
  state.showUnownedInSpotlight = false;
  const toggleEl = document.getElementById("toggle-unowned");
  if (toggleEl) toggleEl.checked = false;

  syncVaultShellVisibility("lol");
  if (champ) {
    setActiveLolTab("skins", "none");
  }

  pushOrReplaceUrl(champ ? buildChampionUrl(champ) : buildViewUrl("skins"), historyMode);
  renderHeaderAndKpi();
  renderSkins(setActiveChampion);
  updateDocumentTitle();

  if (champ && historyMode === "push") {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function syncVaultShellVisibility(vault) {
  const vaults = ["hub", "lol", "steam", "xbox", "spotify"];
  for (const v of vaults) {
    const active = vault === v;
    const btn = document.getElementById(`vault-tab-${v}`);
    const panel = document.getElementById(`panel-${v}`);
    btn?.classList.toggle("active", active);
    btn?.setAttribute("aria-selected", String(active));
    panel?.classList.toggle("hidden", !active);
  }
  document.getElementById("lol-subnav")?.classList.toggle("hidden", vault !== "lol");
}

function setActiveLolTab(tab, historyMode = "push") {
  state.activeVault = "lol";
  state.activeTab = tab;
  if (tab !== "skins") {
    state.activeChamp = null;
  }

  syncVaultShellVisibility("lol");

  const tabs = ["skins", "inventory", "matches", "live"];
  for (const t of tabs) {
    const active = tab === t;
    const btn = document.getElementById(`tab-${t}`);
    const panel = document.getElementById(`panel-${t}`);
    btn?.classList.toggle("active", active);
    btn?.setAttribute("aria-selected", String(active));
    panel?.classList.toggle("hidden", !active);
  }

  pushOrReplaceUrl(buildViewUrl(tab), historyMode);
  renderHeaderAndKpi();

  if (tab === "inventory") {
    renderInventory(setActiveChampion);
    if (!state.inventoryCatalogsLoaded && !state.inventoryCatalogsLoading) {
      fetchCDragonInventoryCatalogs(() => {
        if (state.activeVault === "lol" && state.activeTab === "inventory") {
          renderInventory(setActiveChampion);
        }
      });
    }
  }

  if (tab === "live") {
    renderLive();
    if (state.liveApiUrl && !state.liveGame && !state.liveGameLoading) {
      refreshLiveGame(true);
    }
    startLivePolling();
  } else {
    stopLivePolling();
  }

  updateDocumentTitle();
}

function setActiveVault(vault, opts = {}, historyMode = "push") {
  state.activeVault = vault;
  syncVaultShellVisibility(vault);

  if (vault !== "lol") {
    stopLivePolling();
  }

  if (vault === "hub") {
    state.steamSelectedAppId = null;
    state.xboxSelectedTitleId = null;
    pushOrReplaceUrl(buildHubUrl(), historyMode);
    renderVaultIdentityAndNav();
    renderHub();
    updateDocumentTitle();
    return;
  }

  if (vault === "lol") {
    if (opts.champ) {
      setActiveChampion(opts.champ, historyMode);
      return;
    }
    setActiveLolTab(opts.tab || state.activeTab || "skins", historyMode);
    return;
  }

  if (vault === "steam") {
    const gameId = opts.gameId ? String(opts.gameId) : null;
    state.steamSelectedAppId = gameId;
    if (gameId) {
      state.steamTrophySearch = "";
      state.steamTrophyFilter = "all";
    }
    pushOrReplaceUrl(buildSteamUrl(gameId), historyMode);
    renderVaultIdentityAndNav();
    renderSteam();
    if (!state.steamData && !state.steamLoading && !state.steamDemoMode) {
      refreshSteamProfile(false, false);
    }
    if (gameId) {
      loadSteamAchievements(gameId, false);
      if (historyMode === "push") window.scrollTo({ top: 0, behavior: "smooth" });
    }
    updateDocumentTitle();
    return;
  }

  if (vault === "xbox") {
    const gameId = opts.gameId ? String(opts.gameId) : null;
    state.xboxSelectedTitleId = gameId;
    if (gameId) {
      state.xboxTrophySearch = "";
      state.xboxTrophyFilter = "all";
    }
    pushOrReplaceUrl(buildXboxUrl(gameId), historyMode);
    renderVaultIdentityAndNav();
    renderXbox();
    if (!state.xboxData && !state.xboxLoading && !state.xboxDemoMode) {
      refreshXboxProfile(false, false);
    }
    if (gameId) {
      loadXboxAchievements(gameId, false);
      if (historyMode === "push") window.scrollTo({ top: 0, behavior: "smooth" });
    }
    updateDocumentTitle();
    return;
  }

  if (vault === "spotify") {
    pushOrReplaceUrl(buildSpotifyUrl(), historyMode);
    renderVaultIdentityAndNav();
    renderSpotify();
    if (state.liveApiUrl && !state.spotifyDemoMode && !state.spotifyDetails && !state.spotifyLoading) {
      refreshSpotifyDetails(state.spotifyRange, false);
    }
    updateDocumentTitle();
  }
}

function applyRouteFromUrl(historyMode = "replace") {
  const route = getRouteFromLocation();

  if (route.vault === "hub") {
    setActiveVault("hub", {}, historyMode);
    return;
  }
  if (route.vault === "steam") {
    setActiveVault("steam", { gameId: route.gameId }, historyMode);
    return;
  }
  if (route.vault === "xbox") {
    setActiveVault("xbox", { gameId: route.gameId }, historyMode);
    return;
  }
  if (route.vault === "spotify") {
    setActiveVault("spotify", {}, historyMode);
    return;
  }

  // LoL Vault
  if (route.tab === "inventory" || route.tab === "live" || route.tab === "matches") {
    setActiveVault("lol", { tab: route.tab }, historyMode);
    return;
  }
  if (route.champSlug) {
    const champ = state.championBySlug.get(normalizeSlug(route.champSlug));
    if (champ) {
      setActiveChampion(champ, historyMode);
    } else if (state.championsById.size > 0) {
      state.activeChamp = null;
      setActiveLolTab("skins", "none");
      showToast(`Champion "${route.champSlug}" not found.`);
      pushOrReplaceUrl(buildViewUrl("skins"), "replace");
    } else {
      setActiveLolTab("skins", "none");
    }
    return;
  }
  state.activeChamp = null;
  setActiveLolTab("skins", historyMode);
}

// --- Steam & Xbox Live + Fallback Fetchers ---
function mergeSteamSnapshotIntoLive(liveData, snapshot) {
  if (!liveData || !Array.isArray(liveData.games)) return liveData;
  if (!snapshot || !Array.isArray(snapshot.games)) return liveData;
  const snapMap = new Map();
  for (const g of snapshot.games) {
    if (g?.appid && g.achievementSummary) {
      snapMap.set(String(g.appid), g.achievementSummary);
    }
  }
  if (!snapMap.size) return liveData;
  for (const g of liveData.games) {
    if (!g.achievementSummary && snapMap.has(String(g.appid))) {
      g.achievementSummary = snapMap.get(String(g.appid));
    }
  }
  return liveData;
}

async function refreshSteamProfile(bust = false, showFeedback = false) {
  if (state.steamDemoMode) return;
  state.steamLoading = true;
  state.steamError = "";
  if (state.activeVault === "steam") renderSteam();

  try {
    if (state.liveApiUrl) {
      const live = await fetchWorkerSteamProfile(bust);
      if (live && live.configured && Array.isArray(live.games)) {
        state.steamData = mergeSteamSnapshotIntoLive(live, state.steamLocalSnapshot);
        state.steamError = "";
        if (showFeedback) showToast("Steam library refreshed.");
      } else {
        if (!state.steamLocalSnapshot) {
          state.steamLocalSnapshot = await loadLocalSteamData();
        }
        if (state.steamLocalSnapshot && Array.isArray(state.steamLocalSnapshot.games)) {
          state.steamData = { ...state.steamLocalSnapshot, configured: true };
          state.steamError = live?.error || "";
        } else {
          state.steamData = live || { configured: false };
          state.steamError = live?.error || "";
        }
      }
    } else {
      if (!state.steamLocalSnapshot) {
        state.steamLocalSnapshot = await loadLocalSteamData();
      }
      if (state.steamLocalSnapshot && Array.isArray(state.steamLocalSnapshot.games)) {
        state.steamData = { ...state.steamLocalSnapshot, configured: true };
      } else {
        state.steamData = { configured: false };
      }
    }
  } catch (err) {
    state.steamError = err.message || "Could not load Steam profile";
    if (!state.steamLocalSnapshot) {
      state.steamLocalSnapshot = await loadLocalSteamData();
    }
    if (!state.steamData && state.steamLocalSnapshot?.games) {
      state.steamData = { ...state.steamLocalSnapshot, configured: true };
    }
  } finally {
    state.steamLoading = false;
    renderVaultIdentityAndNav();
    if (state.activeVault === "steam") renderSteam();
    if (state.activeVault === "hub") renderHub();
    updateDocumentTitle();
  }
}

async function loadSteamAchievements(appid, bust = false) {
  const key = String(appid);
  if (!bust && state.steamAchievementsByApp.has(key)) {
    if (state.activeVault === "steam") renderSteam();
    return;
  }

  if (state.steamDemoMode) {
    const game = (state.steamData?.games || []).find((g) => String(g.appid) === key);
    const demo = createDemoSteamAchievements(appid, game?.name);
    state.steamAchievementsByApp.set(key, demo);
    if (state.activeVault === "steam") renderSteam();
    updateDocumentTitle();
    return;
  }

  // Check if local snapshot embedded achievements for this game
  const snapAch = state.steamLocalSnapshot?.achievementsByApp?.[key];
  if (!bust && snapAch && !state.liveApiUrl) {
    state.steamAchievementsByApp.set(key, snapAch);
    if (state.activeVault === "steam") renderSteam();
    return;
  }

  if (!state.liveApiUrl) {
    state.steamAchievementsError = "Connect your Cloudflare Worker to load per-game Steam achievements.";
    if (state.activeVault === "steam") renderSteam();
    return;
  }

  state.steamAchievementsLoading = true;
  state.steamAchievementsError = "";
  if (state.activeVault === "steam") renderSteam();

  try {
    const data = await fetchWorkerSteamAchievements(appid, bust);
    if (data?.configured === false) {
      state.steamAchievementsError = data.error || "STEAM_API_KEY is not configured in Cloudflare Worker.";
    } else {
      state.steamAchievementsByApp.set(key, data);
      // Sync back summary to the game card in memory
      const game = (state.steamData?.games || []).find((g) => String(g.appid) === key);
      if (game && data?.summary && data.summary.total > 0) {
        game.achievementSummary = {
          unlocked: data.summary.unlocked,
          total: data.summary.total,
          pct: data.summary.pct,
          isPerfect: data.summary.isPerfect,
        };
      }
    }
  } catch (err) {
    if (snapAch) {
      state.steamAchievementsByApp.set(key, snapAch);
    } else {
      state.steamAchievementsError = err.message || "Could not load Steam achievements";
    }
  } finally {
    state.steamAchievementsLoading = false;
    if (state.activeVault === "steam") renderSteam();
    updateDocumentTitle();
  }
}

async function refreshXboxProfile(bust = false, showFeedback = false) {
  if (state.xboxDemoMode) return;
  state.xboxLoading = true;
  state.xboxError = "";
  if (state.activeVault === "xbox") renderXbox();

  try {
    if (state.liveApiUrl) {
      const live = await fetchWorkerXboxProfile(bust);
      if (live && live.configured && Array.isArray(live.games)) {
        state.xboxData = live;
        state.xboxError = live.error || "";
        if (showFeedback) showToast("Xbox library refreshed.");
      } else {
        if (!state.xboxLocalSnapshot) {
          state.xboxLocalSnapshot = await loadLocalXboxData();
        }
        if (state.xboxLocalSnapshot && Array.isArray(state.xboxLocalSnapshot.games)) {
          state.xboxData = { ...state.xboxLocalSnapshot, configured: true };
          state.xboxError = live?.error || "";
        } else {
          state.xboxData = live || { configured: false };
          state.xboxError = live?.error || "";
        }
      }
    } else {
      if (!state.xboxLocalSnapshot) {
        state.xboxLocalSnapshot = await loadLocalXboxData();
      }
      if (state.xboxLocalSnapshot && Array.isArray(state.xboxLocalSnapshot.games)) {
        state.xboxData = { ...state.xboxLocalSnapshot, configured: true };
      } else {
        state.xboxData = { configured: false };
      }
    }
  } catch (err) {
    state.xboxError = err.message || "Could not load Xbox profile";
    if (!state.xboxLocalSnapshot) {
      state.xboxLocalSnapshot = await loadLocalXboxData();
    }
    if (!state.xboxData && state.xboxLocalSnapshot?.games) {
      state.xboxData = { ...state.xboxLocalSnapshot, configured: true };
    }
  } finally {
    state.xboxLoading = false;
    renderVaultIdentityAndNav();
    if (state.activeVault === "xbox") renderXbox();
    if (state.activeVault === "hub") renderHub();
    updateDocumentTitle();
  }
}

async function loadXboxAchievements(titleId, bust = false) {
  const key = String(titleId);
  if (!bust && state.xboxAchievementsByTitle.has(key)) {
    if (state.activeVault === "xbox") renderXbox();
    return;
  }

  if (state.xboxDemoMode) {
    const demo = createDemoXboxAchievements(titleId);
    state.xboxAchievementsByTitle.set(key, demo);
    if (state.activeVault === "xbox") renderXbox();
    updateDocumentTitle();
    return;
  }

  const snapAch = state.xboxLocalSnapshot?.achievementsByTitle?.[key];
  if (!bust && snapAch && !state.liveApiUrl) {
    state.xboxAchievementsByTitle.set(key, snapAch);
    if (state.activeVault === "xbox") renderXbox();
    return;
  }

  if (!state.liveApiUrl) {
    state.xboxAchievementsError = "Connect your Cloudflare Worker to load per-game Xbox achievements.";
    if (state.activeVault === "xbox") renderXbox();
    return;
  }

  state.xboxAchievementsLoading = true;
  state.xboxAchievementsError = "";
  if (state.activeVault === "xbox") renderXbox();

  try {
    const data = await fetchWorkerXboxAchievements(titleId, bust);
    if (data?.configured === false) {
      state.xboxAchievementsError = data.error || "OPENXBL_API_KEY is not configured in Cloudflare Worker.";
    } else {
      state.xboxAchievementsByTitle.set(key, data);
    }
  } catch (err) {
    if (snapAch) {
      state.xboxAchievementsByTitle.set(key, snapAch);
    } else {
      state.xboxAchievementsError = err.message || "Could not load Xbox achievements";
    }
  } finally {
    state.xboxAchievementsLoading = false;
    if (state.activeVault === "xbox") renderXbox();
    updateDocumentTitle();
  }
}

// --- Live Riot & Spotify Worker Fetchers & Polling ---
function handleTrackEnded() {
  refreshSpotifyNow(true, true);
}

async function refreshProfile(showFeedback = false, bust = false) {
  if (!state.liveApiUrl || state.fromShareLink || !state.userData) return;
  try {
    const live = await fetchWorkerProfile(15, bust);
    const mergedRanked = {
      solo: live.ranked?.solo || state.userData.ranked?.solo || null,
      flex: live.ranked?.flex || state.userData.ranked?.flex || null,
    };
    state.userData = {
      ...state.userData,
      summoner: live.summoner || state.userData.summoner,
      region: live.region || state.userData.region,
      summonerLevel: live.summonerLevel || state.userData.summonerLevel,
      profileIconId: live.profileIconId || state.userData.profileIconId,
      ranked: mergedRanked,
      mastery: live.mastery && Object.keys(live.mastery).length ? live.mastery : state.userData.mastery,
      matches: Array.isArray(live.matches) && live.matches.length ? live.matches : state.userData.matches,
      liveFetchedAt: live.fetchedAt || new Date().toISOString(),
    };
    state.isLiveHydrated = true;
    document.getElementById("live-error-banner")?.classList.add("hidden");
    renderAll();
    if (showFeedback) showToast("Live data refreshed.");
  } catch (err) {
    const errText = document.getElementById("live-error-text");
    if (errText) {
      errText.textContent = `Live API notice: ${err.message}. Showing last synced data.`;
    }
    document.getElementById("live-error-banner")?.classList.remove("hidden");
  }
}

async function refreshLiveGame(rerender = true, bust = false) {
  if (!state.liveApiUrl) {
    state.liveGame = null;
    if (rerender && state.activeVault === "lol" && state.activeTab === "live") renderLive();
    return;
  }
  state.liveGameLoading = true;
  state.liveGameError = "";
  if (rerender && state.activeVault === "lol" && state.activeTab === "live") renderLive();

  try {
    const data = await fetchWorkerLiveGame(bust);
    state.liveGame = data;
    state.liveGameError = "";
    renderLiveIndicators();
    if (state.activeVault === "hub") renderHub();
  } catch (err) {
    state.liveGameError = err.message || "Could not reach Live API";
  } finally {
    state.liveGameLoading = false;
    if (rerender && state.activeVault === "lol" && state.activeTab === "live") renderLive();
    updateDocumentTitle();
  }
}

async function refreshSpotifyNow(rerender = true, bust = false) {
  if (!state.liveApiUrl || state.spotifyDemoMode) {
    if (rerender) renderCompactSpotify(handleTrackEnded);
    return;
  }
  try {
    const data = await fetchWorkerSpotifyNow(bust);
    state.spotifyNow = data;
    state.spotifyError = data.error || "";
    state.spotifyFetchedAtMs = Date.now();
    state.spotifyAutoRefreshPending = false;

    if (state.spotifyDetails && data.configured) {
      state.spotifyDetails = {
        ...state.spotifyDetails,
        profile: data.profile || state.spotifyDetails.profile || null,
        isPlaying: data.isPlaying,
        isLiveNow: data.isLiveNow,
        progressMs: data.progressMs,
        playedAt: data.playedAt,
        track: data.track,
        fetchedAt: data.fetchedAt,
      };
    }

    if (rerender) {
      renderCompactSpotify(handleTrackEnded);
      if (state.activeVault === "spotify") renderSpotify();
      if (state.activeVault === "hub") renderHub();
    }
    updateDocumentTitle();
  } catch (err) {
    state.spotifyError = err.message || "Could not reach Spotify endpoint";
    if (rerender) renderCompactSpotify(handleTrackEnded);
  }
}

async function refreshSpotifyDetails(range = state.spotifyRange, bust = false) {
  if (!state.liveApiUrl || state.spotifyDemoMode) {
    renderSpotify();
    return;
  }
  state.spotifyRange = range;
  if (bust) {
    state.spotifyDetailsByRange.delete(range);
  } else {
    const cached = state.spotifyDetailsByRange.get(range);
    if (cached && Date.now() - cached.cachedAt < 120000) {
      state.spotifyDetails = {
        ...cached.data,
        ...(state.spotifyNow?.configured
          ? {
              isPlaying: state.spotifyNow.isPlaying,
              isLiveNow: state.spotifyNow.isLiveNow,
              progressMs: state.spotifyNow.progressMs,
              playedAt: state.spotifyNow.playedAt,
              track: state.spotifyNow.track,
              profile: state.spotifyNow.profile || cached.data.profile || null,
            }
          : {}),
      };
      state.spotifyError = "";
      if (state.activeVault === "spotify") renderSpotify();
      if (state.activeVault === "hub") renderHub();
      return;
    }
  }

  state.spotifyLoading = true;
  state.spotifyError = "";
  if (state.activeVault === "spotify") renderSpotify();

  try {
    const data = await fetchWorkerSpotifyDetails(range, bust);
    if (data && data.configured) {
      state.spotifyDetailsByRange.set(range, { data, cachedAt: Date.now() });
    }
    state.spotifyDetails = data;
    state.spotifyNow = {
      configured: data.configured,
      clientReady: data.clientReady,
      fetchedAt: data.fetchedAt,
      profile: data.profile || state.spotifyNow?.profile || null,
      isPlaying: data.isPlaying,
      isLiveNow: data.isLiveNow,
      progressMs: data.progressMs,
      playedAt: data.playedAt,
      track: data.track,
    };
    state.spotifyFetchedAtMs = Date.now();
    state.spotifyError = data.error || "";
    renderCompactSpotify(handleTrackEnded);
  } catch (err) {
    state.spotifyError = err.message || "Could not load Spotify details";
  } finally {
    state.spotifyLoading = false;
    if (state.activeVault === "spotify") renderSpotify();
    if (state.activeVault === "hub") renderHub();
    updateDocumentTitle();
  }
}

function startLivePolling() {
  stopLivePolling();
  if (!state.liveApiUrl) return;
  state.livePollTimer = setInterval(() => {
    if (state.activeVault === "lol" && state.activeTab === "live" && !document.hidden) {
      refreshLiveGame(true, false);
    }
  }, 30000);
}

function stopLivePolling() {
  if (state.livePollTimer) {
    clearInterval(state.livePollTimer);
    state.livePollTimer = null;
  }
  if (state.liveClockTimer) {
    clearInterval(state.liveClockTimer);
    state.liveClockTimer = null;
  }
}

function startSpotifyPolling() {
  if (state.spotifyPollTimer) {
    clearInterval(state.spotifyPollTimer);
    state.spotifyPollTimer = null;
  }
  if (!state.liveApiUrl || state.spotifyDemoMode) return;
  state.spotifyPollTimer = setInterval(() => {
    if (document.hidden || state.spotifyDemoMode) return;
    if (state.spotifyNow && state.spotifyNow.configured === false) return;
    refreshSpotifyNow(true, false);
  }, 20000);
}

// --- Discord Live Presence (Lanyard REST + WebSocket) ---
const DISCORD_CACHE_KEY = "lolskin_discord_presence_v1";

function loadCachedDiscordPresence(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(DISCORD_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.userId === userId && parsed.data && parsed.data.discord_user) {
      return parsed.data;
    }
  } catch {}
  return null;
}

function saveCachedDiscordPresence(userId, data) {
  if (!userId || !data || !data.discord_user) return;
  try {
    localStorage.setItem(DISCORD_CACHE_KEY, JSON.stringify({ userId, savedAt: Date.now(), data }));
  } catch {}
}

async function refreshDiscordPresence() {
  if (!state.discordUserId) {
    renderCompactDiscord();
    return;
  }
  try {
    const res = await fetchDiscordPresence(state.discordUserId);
    if (res.ok && res.data) {
      state.discordPresence = res.data;
      state.discordNotMonitored = false;
      state.discordError = "";
      saveCachedDiscordPresence(state.discordUserId, res.data);
    } else if (res.notMonitored) {
      state.discordPresence = null;
      state.discordNotMonitored = true;
      state.discordError = "";
    }
  } catch (err) {
    state.discordError = err.message || "Discord status unavailable";
  } finally {
    renderCompactDiscord();
  }
}

function startDiscordPollingFallback() {
  if (state.discordPollTimer || !state.discordUserId) return;
  state.discordPollTimer = setInterval(() => {
    if (document.hidden || state.discordNotMonitored) return;
    refreshDiscordPresence();
  }, 45000);
}

function stopDiscordPollingFallback() {
  if (state.discordPollTimer) {
    clearInterval(state.discordPollTimer);
    state.discordPollTimer = null;
  }
}

function connectDiscordSocket() {
  if (!state.discordUserId || typeof WebSocket === "undefined") return;
  if (state.discordWs && (state.discordWs.readyState === WebSocket.OPEN || state.discordWs.readyState === WebSocket.CONNECTING)) {
    return;
  }

  try {
    const ws = new WebSocket(LANYARD_WS_URL);
    state.discordWs = ws;

    ws.addEventListener("message", (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.op === 1) {
        const intervalMs = Number(msg.d?.heartbeat_interval) || 30000;
        ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: state.discordUserId } }));
        clearInterval(state.discordWsHeartbeat);
        state.discordWsHeartbeat = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ op: 3 }));
          }
        }, intervalMs);
        stopDiscordPollingFallback();
        return;
      }

      if (msg.op === 0 && (msg.t === "INIT_STATE" || msg.t === "PRESENCE_UPDATE")) {
        if (msg.d && msg.d.discord_user) {
          state.discordPresence = msg.d;
          state.discordNotMonitored = false;
          state.discordError = "";
          saveCachedDiscordPresence(state.discordUserId, msg.d);
          renderCompactDiscord();
        }
      }
    });

    ws.addEventListener("close", () => {
      clearInterval(state.discordWsHeartbeat);
      state.discordWsHeartbeat = null;
      if (state.discordWs === ws) state.discordWs = null;
      if (!state.discordNotMonitored) {
        startDiscordPollingFallback();
      }
    });

    ws.addEventListener("error", () => {
      try {
        ws.close();
      } catch {}
    });
  } catch {
    startDiscordPollingFallback();
  }
}

async function copyDiscordUsername() {
  const handle = getDiscordHandle();
  if (!handle) return;
  try {
    await navigator.clipboard.writeText(handle);
    showToast(`Copied Discord username: ${handle}`);
  } catch {
    showToast(`Discord: @${handle}`);
  }
}

// --- Event Binding ---
function bindEvents() {
  // Primary Vault Switcher
  document.getElementById("vault-tab-hub")?.addEventListener("click", () => setActiveVault("hub", {}, "push"));
  document.getElementById("vault-tab-lol")?.addEventListener("click", () => {
    state.activeChamp = null;
    setActiveVault("lol", { tab: "skins" }, "push");
    if (state.championsById.size) renderSkins(setActiveChampion);
  });
  document.getElementById("vault-tab-steam")?.addEventListener("click", () => setActiveVault("steam", { gameId: null }, "push"));
  document.getElementById("vault-tab-xbox")?.addEventListener("click", () => setActiveVault("xbox", { gameId: null }, "push"));
  document.getElementById("vault-tab-spotify")?.addEventListener("click", () => setActiveVault("spotify", {}, "push"));

  // LoL Sub-Tabs
  document.getElementById("tab-skins")?.addEventListener("click", () => {
    state.activeChamp = null;
    setActiveLolTab("skins", "push");
    renderSkins(setActiveChampion);
  });
  document.getElementById("tab-inventory")?.addEventListener("click", () => setActiveLolTab("inventory", "push"));
  document.getElementById("tab-matches")?.addEventListener("click", () => setActiveLolTab("matches", "push"));
  document.getElementById("tab-live")?.addEventListener("click", () => setActiveLolTab("live", "push"));

  // Header shortcuts
  document.getElementById("live-status-pill")?.addEventListener("click", () => setActiveVault("lol", { tab: "live" }, "push"));
  document.getElementById("dc-copy-btn")?.addEventListener("click", copyDiscordUsername);
  document.getElementById("dc-name")?.addEventListener("click", (e) => {
    const href = e.currentTarget.getAttribute("href");
    if (!href || href === "#") {
      e.preventDefault();
      copyDiscordUsername();
    }
  });
  document.getElementById("sp-compact-stats")?.addEventListener("click", () => setActiveVault("spotify", {}, "push"));
  document.getElementById("sp-compact-track")?.addEventListener("click", (e) => {
    const href = e.currentTarget.getAttribute("href");
    if (!href || href === "#") {
      e.preventDefault();
      setActiveVault("spotify", {}, "push");
    }
  });

  // Recent form KPI cell
  const formCard = document.getElementById("recent-form-card");
  formCard?.addEventListener("click", () => setActiveLolTab("matches", "push"));
  formCard?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setActiveLolTab("matches", "push");
    }
  });

  // Global Refresh live button (context-aware per active vault)
  const refreshBtn = document.getElementById("refresh-live-btn");
  refreshBtn?.addEventListener("click", async () => {
    refreshBtn.disabled = true;
    const jobs = [];
    if (state.liveApiUrl) {
      if (state.activeVault === "steam") {
        jobs.push(refreshSteamProfile(true, true));
        if (state.steamSelectedAppId) {
          jobs.push(loadSteamAchievements(state.steamSelectedAppId, true));
        }
      } else if (state.activeVault === "xbox") {
        jobs.push(refreshXboxProfile(true, true));
        if (state.xboxSelectedTitleId) {
          jobs.push(loadXboxAchievements(state.xboxSelectedTitleId, true));
        }
      } else if (state.activeVault === "hub") {
        jobs.push(
          refreshProfile(false, true),
          refreshLiveGame(true, true),
          refreshSteamProfile(true, false),
          refreshXboxProfile(true, false)
        );
      } else {
        jobs.push(refreshProfile(true, true), refreshLiveGame(true, true));
      }

      if (!state.spotifyDemoMode) {
        jobs.push(
          state.activeVault === "spotify"
            ? refreshSpotifyDetails(state.spotifyRange, true)
            : refreshSpotifyNow(true, true)
        );
      }
    }
    if (state.discordUserId) {
      jobs.push(refreshDiscordPresence());
    }
    await Promise.all(jobs);
    if (state.activeVault === "hub") showToast("Vault data refreshed.");
    refreshBtn.disabled = false;
  });

  // Overflow tools popover
  const toolsToggle = document.getElementById("tools-toggle");
  const toolsMenu = document.getElementById("tools-menu");
  const closeTools = () => {
    toolsMenu?.classList.add("hidden");
    toolsToggle?.setAttribute("aria-expanded", "false");
  };
  toolsToggle?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = toolsMenu.classList.toggle("hidden");
    toolsToggle.setAttribute("aria-expanded", String(!isHidden));
  });
  document.addEventListener("click", (e) => {
    if (toolsMenu && !toolsMenu.contains(e.target) && e.target !== toolsToggle) {
      closeTools();
    }
  });

  // Share & Import (LoL)
  document.getElementById("share-btn")?.addEventListener("click", async () => {
    closeTools();
    if (!state.userData || !state.userData.skinIds?.length) {
      showToast("No skins to share yet.");
      return;
    }
    const encoded = encodeShareHash(state.userData);
    const url = `${buildViewUrl("skins")}#s=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Share link copied to clipboard.");
    } catch {
      window.location.hash = `s=${encoded}`;
      showToast("Share link added to address bar.");
    }
  });

  document.getElementById("import-file")?.addEventListener("change", async (e) => {
    closeTools();
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed.skinIds)) {
        throw new Error("Invalid JSON: missing skinIds array.");
      }
      state.userData = { ...parsed, isDemo: false };
      state.fromShareLink = false;
      state.activeChamp = null;
      setActiveVault("lol", { tab: "skins" }, "replace");
      renderAll();
      showToast(`Loaded ${parsed.skinIds.length} skins.`);
    } catch (err) {
      showToast(err.message || "Could not parse JSON file.");
    } finally {
      e.target.value = "";
    }
  });

  document.getElementById("reset-shared-btn")?.addEventListener("click", async () => {
    pushOrReplaceUrl(buildViewUrl("skins"), "replace");
    state.userData = await loadLocalSkinData();
    state.activeChamp = null;
    renderAll();
  });

  // Champion Spotlight controls
  document.getElementById("spotlight-back")?.addEventListener("click", () => setActiveChampion(null, "push"));
  document.getElementById("spotlight-copy")?.addEventListener("click", async () => {
    if (!state.activeChamp) return;
    const url = buildChampionUrl(state.activeChamp);
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied link for ${state.activeChamp.name}.`);
    } catch {
      showToast(url);
    }
  });
  document.getElementById("toggle-unowned")?.addEventListener("change", (e) => {
    state.showUnownedInSpotlight = e.target.checked;
    renderSkins(setActiveChampion);
  });

  // Skins filters
  document.getElementById("search-input")?.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderSkins(setActiveChampion);
  });
  document.getElementById("rarity-filter")?.addEventListener("change", (e) => {
    state.rarityFilter = e.target.value;
    renderSkins(setActiveChampion);
  });
  document.getElementById("sort-select")?.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderSkins(setActiveChampion);
  });

  const viewGrouped = document.getElementById("view-grouped");
  const viewGallery = document.getElementById("view-gallery");
  viewGrouped?.addEventListener("click", () => {
    state.viewMode = "grouped";
    viewGrouped.classList.add("active");
    viewGallery?.classList.remove("active");
    renderSkins(setActiveChampion);
  });
  viewGallery?.addEventListener("click", () => {
    state.viewMode = "gallery";
    viewGallery.classList.add("active");
    viewGrouped?.classList.remove("active");
    renderSkins(setActiveChampion);
  });

  // Match filters
  const matchFilters = document.getElementById("match-filters");
  matchFilters?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-mfilter]");
    if (!btn) return;
    state.matchFilter = btn.dataset.mfilter;
    matchFilters.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
    renderMatches(setActiveChampion);
  });

  // Modal controls
  document.getElementById("modal-backdrop")?.addEventListener("click", closeModal);
  document.getElementById("modal-close")?.addEventListener("click", closeModal);
  document.getElementById("modal-prev")?.addEventListener("click", () => stepModal(-1));
  document.getElementById("modal-next")?.addEventListener("click", () => stepModal(1));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeTools();
      if (state.modalIndex >= 0) closeModal();
    }
    if (state.modalIndex < 0) return;
    if (e.key === "ArrowLeft") stepModal(-1);
    if (e.key === "ArrowRight") stepModal(1);
  });

  // History navigation
  window.addEventListener("popstate", () => {
    applyRouteFromUrl("none");
    if (state.activeVault === "lol" && state.championsById.size) {
      renderSkins(setActiveChampion);
    }
    updateDocumentTitle();
  });

  window.addEventListener("hashchange", async () => {
    if (window.location.hash.startsWith("#s=")) {
      state.userData = await loadLocalSkinData();
      state.activeChamp = null;
      setActiveVault("lol", { tab: "skins" }, "none");
      renderAll();
    } else {
      applyRouteFromUrl("none");
      if (state.activeVault === "lol" && state.championsById.size) {
        renderSkins(setActiveChampion);
      }
    }
  });
}

// --- Bootstrap ---
async function init() {
  state.liveApiUrl = resolveLiveApiUrl();
  const discordCfg = resolveDiscordConfig();
  state.discordUserId = discordCfg.userId;
  state.discordUsername = discordCfg.username;
  state.discordPresence = loadCachedDiscordPresence(state.discordUserId);

  const vaultCfg = resolveVaultConfig();
  state.steamVanity = vaultCfg.steamVanity;
  state.steamProfileUrl = vaultCfg.steamProfileUrl;
  state.xboxGamertag = vaultCfg.xboxGamertag;

  bindEvents();
  renderCompactDiscord();
  renderVaultIdentityAndNav();

  // Apply initial route immediately so Hub / Steam / Xbox paint without waiting for 3MB DDragon catalog
  const initialRoute = getRouteFromLocation();
  if (initialRoute.vault !== "lol") {
    applyRouteFromUrl("replace");
  } else {
    syncVaultShellVisibility("lol");
    renderVaultIdentityAndNav();
  }

  // Start independent live widgets & Steam/Xbox vaults immediately
  if (state.discordUserId) {
    refreshDiscordPresence();
    connectDiscordSocket();
  }
  if (state.liveApiUrl) {
    refreshSpotifyNow(true, false);
    startSpotifyPolling();
    refreshLiveGame(true);
  } else {
    renderCompactSpotify(handleTrackEnded);
  }

  // Background fetch Steam & Xbox profiles (non-blocking)
  refreshSteamProfile(false, false);
  refreshXboxProfile(false, false);

  const loadingEl = document.getElementById("loading-state");
  const errorEl = document.getElementById("error-state");

  // Warm-start LoL immediately when cached DDragon catalog + inline skin snapshot are available
  const hasCachedCatalog = hydrateDDragonFromCache();
  const isShareHash = (window.location.hash || "").startsWith("#s=");
  const hasInlineSkins =
    !isShareHash && window.LOL_SKINS_DATA && Array.isArray(window.LOL_SKINS_DATA.skinIds);

  if (hasCachedCatalog && hasInlineSkins) {
    state.userData = window.LOL_SKINS_DATA;
    if (window.LOL_INVENTORY_DATA && typeof window.LOL_INVENTORY_DATA === "object") {
      state.inventoryData = window.LOL_INVENTORY_DATA;
    }
    loadingEl?.classList.add("hidden");
    if (initialRoute.vault === "lol") {
      applyRouteFromUrl("replace");
    }
    renderAll();

    // Background refreshes
    fetchCDragonRarities(() => {
      renderSkins(setActiveChampion);
      if (state.activeVault === "lol" && state.activeTab === "inventory") renderInventory(setActiveChampion);
    });
    if (state.liveApiUrl) {
      refreshProfile(false);
    }
    fetchDDragonCatalog(true)
      .then((updated) => {
        if (updated) renderAll();
      })
      .catch(() => {});
    loadLocalSkinData()
      .then((fresh) => {
        if (!fresh || state.fromShareLink) return;
        const changed =
          fresh.syncedAt !== state.userData?.syncedAt ||
          (fresh.skinIds?.length || 0) !== (state.userData?.skinIds?.length || 0);
        if (changed) {
          if (state.isLiveHydrated && state.userData) {
            state.userData = {
              ...fresh,
              summoner: state.userData.summoner || fresh.summoner,
              region: state.userData.region || fresh.region,
              summonerLevel: state.userData.summonerLevel || fresh.summonerLevel,
              profileIconId: state.userData.profileIconId || fresh.profileIconId,
              ranked: state.userData.ranked || fresh.ranked,
              mastery: state.userData.mastery || fresh.mastery,
              matches: state.userData.matches || fresh.matches,
              liveFetchedAt: state.userData.liveFetchedAt,
            };
          } else {
            state.userData = fresh;
          }
          renderAll();
        }
      })
      .catch(() => {});
    loadLocalInventoryData()
      .then((freshInv) => {
        if (freshInv && freshInv.syncedAt !== state.inventoryData?.syncedAt) {
          state.inventoryData = freshInv;
          renderHeaderAndKpi();
          if (state.activeVault === "lol" && state.activeTab === "inventory") {
            renderInventory(setActiveChampion);
          }
          if (state.activeVault === "hub") renderHub();
        }
      })
      .catch(() => {});
    return;
  }

  try {
    const [userData, inventoryData] = await Promise.all([
      loadLocalSkinData(),
      loadLocalInventoryData(),
      hasCachedCatalog ? Promise.resolve(false) : fetchDDragonCatalog(false),
    ]);
    state.userData = userData;
    state.inventoryData = inventoryData;
    loadingEl?.classList.add("hidden");
    if (initialRoute.vault === "lol") {
      applyRouteFromUrl("replace");
    }
    renderAll();

    // Background enrichments
    fetchCDragonRarities(() => {
      renderSkins(setActiveChampion);
      if (state.activeVault === "lol" && state.activeTab === "inventory") renderInventory(setActiveChampion);
    });
    if (state.liveApiUrl) {
      refreshProfile(false);
    }
    if (hasCachedCatalog) {
      fetchDDragonCatalog(true)
        .then((updated) => {
          if (updated) renderAll();
        })
        .catch(() => {});
    }
  } catch (err) {
    loadingEl?.classList.add("hidden");
    if (errorEl) {
      errorEl.textContent = `Failed to load League catalog: ${err.message}`;
      errorEl.classList.remove("hidden");
    }
  }
}

init();
