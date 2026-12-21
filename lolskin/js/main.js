import { LANYARD_WS_URL, resolveDiscordConfig, resolveLiveApiUrl, state } from "./state.js?v=8";
import {
  fetchCDragonInventoryCatalogs,
  fetchCDragonRarities,
  fetchDDragonCatalog,
  fetchDiscordPresence,
  fetchWorkerLiveGame,
  fetchWorkerProfile,
  fetchWorkerSpotifyDetails,
  fetchWorkerSpotifyNow,
  hydrateDDragonFromCache,
  loadLocalInventoryData,
  loadLocalSkinData,
} from "./api.js?v=8";
import {
  buildChampionUrl,
  buildViewUrl,
  getRouteFromLocation,
  pushOrReplaceUrl,
  updateDocumentTitle,
} from "./router.js?v=8";
import {
  encodeShareHash,
  normalizeSlug,
  showToast,
} from "./utils.js?v=8";
import {
  getDiscordHandle,
  renderCompactDiscord,
  renderCompactSpotify,
  renderHeaderAndKpi,
  renderLiveIndicators,
} from "./views/header.js?v=8";
import {
  closeModal,
  renderSkins,
  stepModal,
} from "./views/skins.js?v=8";
import { renderInventory } from "./views/inventory.js?v=8";
import { renderMatches } from "./views/matches.js?v=8";
import { renderLivePanel } from "./views/live.js?v=8";
import {
  createDemoSpotifyData,
  renderSpotifyPanel,
} from "./views/spotify.js?v=8";

// --- Navigation & View Orchestration ---
function renderLive() {
  renderLivePanel({
    onSelectChampion: setActiveChampion,
    onSwitchTab: setActiveTab,
    onRefreshLive: (bust) => refreshLiveGame(true, bust),
    onConnectWorker: async () => {
      await Promise.all([refreshProfile(true), refreshLiveGame(true), refreshSpotifyNow(true, false)]);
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
      state.spotifyNow = null;
      refreshSpotifyNow(true, false);
      refreshSpotifyDetails(state.spotifyRange, false);
    },
  });
}

function renderAll() {
  renderHeaderAndKpi();
  renderCompactDiscord();
  renderCompactSpotify(handleTrackEnded);
  renderSkins(setActiveChampion);
  renderMatches(setActiveChampion);
  if (state.activeTab === "inventory") renderInventory(setActiveChampion);
  if (state.activeTab === "live") renderLive();
  if (state.activeTab === "spotify") renderSpotify();
  updateDocumentTitle();
}

function setActiveChampion(champ, historyMode = "push") {
  state.activeChamp = champ;
  state.showUnownedInSpotlight = false;
  document.getElementById("toggle-unowned").checked = false;

  if (champ) {
    setActiveTab("skins", "none");
  }

  pushOrReplaceUrl(champ ? buildChampionUrl(champ) : buildViewUrl("skins"), historyMode);
  renderHeaderAndKpi();
  renderSkins(setActiveChampion);
  updateDocumentTitle();

  if (champ && historyMode === "push") {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function setActiveTab(tab, historyMode = "push") {
  state.activeTab = tab;
  if (tab !== "skins") {
    state.activeChamp = null;
  }

  const tabs = ["skins", "inventory", "matches", "live", "spotify"];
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
        if (state.activeTab === "inventory") renderInventory(setActiveChampion);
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

  if (tab === "spotify") {
    renderSpotify();
    if (state.liveApiUrl && !state.spotifyDemoMode && !state.spotifyDetails && !state.spotifyLoading) {
      refreshSpotifyDetails(state.spotifyRange, false);
    }
  }

  updateDocumentTitle();
}

function applyRouteFromUrl(historyMode = "replace") {
  const route = getRouteFromLocation();
  if (
    route.tab === "inventory" ||
    route.tab === "live" ||
    route.tab === "matches" ||
    route.tab === "spotify"
  ) {
    setActiveTab(route.tab, historyMode);
    return;
  }
  if (route.champSlug) {
    const champ = state.championBySlug.get(normalizeSlug(route.champSlug));
    if (champ) {
      setActiveChampion(champ, historyMode);
    } else {
      state.activeChamp = null;
      setActiveTab("skins", "none");
      showToast(`Champion "${route.champSlug}" not found.`);
      pushOrReplaceUrl(buildViewUrl("skins"), "replace");
    }
    return;
  }
  state.activeChamp = null;
  setActiveTab("skins", "none");
}

// --- Live Worker Fetchers & Polling ---
function handleTrackEnded() {
  refreshSpotifyNow(true, true);
}

async function refreshProfile(showFeedback = false, bust = false) {
  if (!state.liveApiUrl || state.fromShareLink) return;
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
    document.getElementById("live-error-banner").classList.add("hidden");
    renderAll();
    if (showFeedback) showToast("Live data refreshed.");
  } catch (err) {
    document.getElementById("live-error-text").textContent =
      `Live API notice: ${err.message}. Showing last synced data.`;
    document.getElementById("live-error-banner").classList.remove("hidden");
  }
}

async function refreshLiveGame(rerender = true, bust = false) {
  if (!state.liveApiUrl) {
    state.liveGame = null;
    if (rerender && state.activeTab === "live") renderLive();
    return;
  }
  state.liveGameLoading = true;
  state.liveGameError = "";
  if (rerender && state.activeTab === "live") renderLive();

  try {
    const data = await fetchWorkerLiveGame(bust);
    state.liveGame = data;
    state.liveGameError = "";
    renderLiveIndicators();
  } catch (err) {
    state.liveGameError = err.message || "Could not reach Live API";
  } finally {
    state.liveGameLoading = false;
    if (rerender && state.activeTab === "live") renderLive();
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
      if (state.activeTab === "spotify") renderSpotify();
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
  state.spotifyLoading = true;
  state.spotifyError = "";
  if (state.activeTab === "spotify") renderSpotify();

  try {
    const data = await fetchWorkerSpotifyDetails(range, bust);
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
    if (state.activeTab === "spotify") renderSpotify();
    updateDocumentTitle();
  }
}

function startLivePolling() {
  stopLivePolling();
  if (!state.liveApiUrl) return;
  state.livePollTimer = setInterval(() => {
    if (state.activeTab === "live" && !document.hidden) {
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
  // Tabs
  document.getElementById("tab-skins").addEventListener("click", () => {
    state.activeChamp = null;
    setActiveTab("skins", "push");
    renderSkins(setActiveChampion);
  });
  document.getElementById("tab-inventory").addEventListener("click", () => setActiveTab("inventory", "push"));
  document.getElementById("tab-matches").addEventListener("click", () => setActiveTab("matches", "push"));
  document.getElementById("tab-live").addEventListener("click", () => setActiveTab("live", "push"));
  document.getElementById("tab-spotify").addEventListener("click", () => setActiveTab("spotify", "push"));

  // Header shortcuts
  document.getElementById("live-status-pill").addEventListener("click", () => setActiveTab("live", "push"));
  document.getElementById("dc-copy-btn")?.addEventListener("click", copyDiscordUsername);
  document.getElementById("dc-name")?.addEventListener("click", (e) => {
    const href = e.currentTarget.getAttribute("href");
    if (!href || href === "#") {
      e.preventDefault();
      copyDiscordUsername();
    }
  });
  document.getElementById("sp-compact-stats").addEventListener("click", () => setActiveTab("spotify", "push"));
  document.getElementById("sp-compact-track").addEventListener("click", (e) => {
    const href = e.currentTarget.getAttribute("href");
    if (!href || href === "#") {
      e.preventDefault();
      setActiveTab("spotify", "push");
    }
  });

  // Recent form KPI cell
  const formCard = document.getElementById("recent-form-card");
  formCard.addEventListener("click", () => setActiveTab("matches", "push"));
  formCard.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setActiveTab("matches", "push");
    }
  });

  // Refresh live button
  const refreshBtn = document.getElementById("refresh-live-btn");
  refreshBtn.addEventListener("click", async () => {
    refreshBtn.disabled = true;
    const jobs = [];
    if (state.liveApiUrl) {
      jobs.push(refreshProfile(true, true), refreshLiveGame(true, true));
      if (!state.spotifyDemoMode) {
        jobs.push(
          state.activeTab === "spotify"
            ? refreshSpotifyDetails(state.spotifyRange, true)
            : refreshSpotifyNow(true, true)
        );
      }
    }
    if (state.discordUserId) {
      jobs.push(refreshDiscordPresence());
    }
    await Promise.all(jobs);
    refreshBtn.disabled = false;
  });

  // Overflow tools popover
  const toolsToggle = document.getElementById("tools-toggle");
  const toolsMenu = document.getElementById("tools-menu");
  const closeTools = () => {
    toolsMenu.classList.add("hidden");
    toolsToggle.setAttribute("aria-expanded", "false");
  };
  toolsToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = toolsMenu.classList.toggle("hidden");
    toolsToggle.setAttribute("aria-expanded", String(!isHidden));
  });
  document.addEventListener("click", (e) => {
    if (!toolsMenu.contains(e.target) && e.target !== toolsToggle) {
      closeTools();
    }
  });

  // Share & Import
  document.getElementById("share-btn").addEventListener("click", async () => {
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

  document.getElementById("import-file").addEventListener("change", async (e) => {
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
      pushOrReplaceUrl(buildViewUrl("skins"), "replace");
      renderAll();
      showToast(`Loaded ${parsed.skinIds.length} skins.`);
    } catch (err) {
      showToast(err.message || "Could not parse JSON file.");
    } finally {
      e.target.value = "";
    }
  });

  document.getElementById("reset-shared-btn").addEventListener("click", async () => {
    pushOrReplaceUrl(buildViewUrl("skins"), "replace");
    state.userData = await loadLocalSkinData();
    state.activeChamp = null;
    renderAll();
  });

  // Champion Spotlight controls
  document.getElementById("spotlight-back").addEventListener("click", () => setActiveChampion(null, "push"));
  document.getElementById("spotlight-copy").addEventListener("click", async () => {
    if (!state.activeChamp) return;
    const url = buildChampionUrl(state.activeChamp);
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied link for ${state.activeChamp.name}.`);
    } catch {
      showToast(url);
    }
  });
  document.getElementById("toggle-unowned").addEventListener("change", (e) => {
    state.showUnownedInSpotlight = e.target.checked;
    renderSkins(setActiveChampion);
  });

  // Skins filters
  document.getElementById("search-input").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderSkins(setActiveChampion);
  });
  document.getElementById("rarity-filter").addEventListener("change", (e) => {
    state.rarityFilter = e.target.value;
    renderSkins(setActiveChampion);
  });
  document.getElementById("sort-select").addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderSkins(setActiveChampion);
  });

  const viewGrouped = document.getElementById("view-grouped");
  const viewGallery = document.getElementById("view-gallery");
  viewGrouped.addEventListener("click", () => {
    state.viewMode = "grouped";
    viewGrouped.classList.add("active");
    viewGallery.classList.remove("active");
    renderSkins(setActiveChampion);
  });
  viewGallery.addEventListener("click", () => {
    state.viewMode = "gallery";
    viewGallery.classList.add("active");
    viewGrouped.classList.remove("active");
    renderSkins(setActiveChampion);
  });

  // Match filters
  const matchFilters = document.getElementById("match-filters");
  matchFilters.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-mfilter]");
    if (!btn) return;
    state.matchFilter = btn.dataset.mfilter;
    matchFilters.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
    renderMatches(setActiveChampion);
  });

  // Modal controls
  document.getElementById("modal-backdrop").addEventListener("click", closeModal);
  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.getElementById("modal-prev").addEventListener("click", () => stepModal(-1));
  document.getElementById("modal-next").addEventListener("click", () => stepModal(1));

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
    renderSkins(setActiveChampion);
    updateDocumentTitle();
  });

  window.addEventListener("hashchange", async () => {
    if (window.location.hash.startsWith("#s=")) {
      state.userData = await loadLocalSkinData();
      state.activeChamp = null;
      renderAll();
    } else {
      applyRouteFromUrl("none");
      renderSkins(setActiveChampion);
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
  bindEvents();
  renderCompactDiscord();

  // Start independent live widgets immediately (don't wait for 3MB DDragon catalog)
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

  const loadingEl = document.getElementById("loading-state");
  const errorEl = document.getElementById("error-state");

  // Warm-start immediately when cached DDragon catalog + inline skin snapshot are available
  const hasCachedCatalog = hydrateDDragonFromCache();
  const isShareHash = (window.location.hash || "").startsWith("#s=");
  const hasInlineSkins =
    !isShareHash && window.LOL_SKINS_DATA && Array.isArray(window.LOL_SKINS_DATA.skinIds);

  if (hasCachedCatalog && hasInlineSkins) {
    state.userData = window.LOL_SKINS_DATA;
    if (window.LOL_INVENTORY_DATA && typeof window.LOL_INVENTORY_DATA === "object") {
      state.inventoryData = window.LOL_INVENTORY_DATA;
    }
    loadingEl.classList.add("hidden");
    applyRouteFromUrl("replace");
    renderAll();

    // Background refreshes (keep data fresh without blocking initial paint)
    fetchCDragonRarities(() => {
      renderSkins(setActiveChampion);
      if (state.activeTab === "inventory") renderInventory(setActiveChampion);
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
          if (state.activeTab === "inventory") renderInventory(setActiveChampion);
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
    loadingEl.classList.add("hidden");
    applyRouteFromUrl("replace");
    renderAll();

    // Background enrichments
    fetchCDragonRarities(() => {
      renderSkins(setActiveChampion);
      if (state.activeTab === "inventory") renderInventory(setActiveChampion);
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
    loadingEl.classList.add("hidden");
    errorEl.textContent = `Failed to load League catalog: ${err.message}`;
    errorEl.classList.remove("hidden");
  }
}

init();
