(() => {
  "use strict";

  const DDRAGON_BASE = "https://ddragon.leagueoflegends.com";
  const CDRAGON_SKINS_URL =
    "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/skins.json";
  const CDRAGON_RANK_CREST_BASE =
    "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests";

  const APP_BASE = document.currentScript
    ? new URL("./", document.currentScript.src)
    : new URL("./", window.location.href);

  const LOCAL_API_STORAGE_KEY = "lolskin_live_api_url";

  const QUEUE_LABELS = {
    400: "Normal Draft",
    420: "Ranked Solo/Duo",
    430: "Normal Blind",
    440: "Ranked Flex",
    450: "ARAM",
    480: "Swiftplay",
    490: "Quickplay",
    700: "Clash",
    720: "ARAM Clash",
    900: "ARURF",
    1020: "One For All",
    1300: "Nexus Blitz",
    1400: "Ultimate Spellbook",
    1700: "Arena",
    1710: "Arena",
    1900: "URF",
    2400: "ARAM: Mayhem",
  };

  const state = {
    patch: "",
    championsById: new Map(),
    championBySlug: new Map(),
    summonerSpellsById: new Map(), // numeric spell key -> spell.id (e.g. 4 -> "SummonerFlash")
    totalCatalogSkins: 0,
    rarityMap: new Map(),
    userData: null,
    fromShareLink: false,
    liveApiUrl: "",
    isLiveHydrated: false,
    liveGame: null,
    liveGameLoading: false,
    liveGameError: "",
    liveClockTimer: null,
    livePollTimer: null,
    spotifyNow: null,
    spotifyDetails: null,
    spotifyRange: "this_week", // "this_week" | "short_term" (4 weeks)
    spotifyLoading: false,
    spotifyError: "",
    spotifyFetchedAtMs: 0,
    spotifyPollTimer: null,
    spotifyTickTimer: null,
    spotifyAutoRefreshPending: false,
    spotifyDemoMode: false,
    activeTab: "skins", // "skins" | "matches" | "live" | "spotify"
    activeChamp: null,
    showUnownedInSpotlight: false,
    viewMode: "grouped",
    search: "",
    rarityFilter: "all",
    sortBy: "count-desc",
    matchFilter: "all",
    renderedSkinsFlat: [],
    modalIndex: -1,
  };

  const els = {
    summonerIcon: document.getElementById("summoner-icon"),
    summonerLevel: document.getElementById("summoner-level"),
    summonerName: document.getElementById("summoner-name"),
    regionBadge: document.getElementById("region-badge"),
    liveStatusPill: document.getElementById("live-status-pill"),
    accountAge: document.getElementById("account-age"),
    syncMeta: document.getElementById("sync-meta"),

    refreshLiveBtn: document.getElementById("refresh-live-btn"),
    shareBtn: document.getElementById("share-btn"),
    importFile: document.getElementById("import-file"),

    rankSoloIcon: document.getElementById("rank-solo-icon"),
    rankSoloFallback: document.getElementById("rank-solo-fallback"),
    rankSoloTier: document.getElementById("rank-solo-tier"),
    rankSoloSub: document.getElementById("rank-solo-sub"),
    rankSoloBar: document.getElementById("rank-solo-bar"),
    rankSoloBarFill: document.getElementById("rank-solo-bar-fill"),

    rankFlexIcon: document.getElementById("rank-flex-icon"),
    rankFlexFallback: document.getElementById("rank-flex-fallback"),
    rankFlexTier: document.getElementById("rank-flex-tier"),
    rankFlexSub: document.getElementById("rank-flex-sub"),
    rankFlexBar: document.getElementById("rank-flex-bar"),
    rankFlexBarFill: document.getElementById("rank-flex-bar-fill"),

    statSkins: document.getElementById("stat-skins"),
    statCollectionSub: document.getElementById("stat-collection-sub"),
    recentFormCard: document.getElementById("recent-form-card"),
    formSummary: document.getElementById("form-summary"),
    formPills: document.getElementById("form-pills"),

    tabSkins: document.getElementById("tab-skins"),
    tabMatches: document.getElementById("tab-matches"),
    tabLive: document.getElementById("tab-live"),
    tabSpotify: document.getElementById("tab-spotify"),
    tabLiveDot: document.getElementById("tab-live-dot"),
    tabSpotifyDot: document.getElementById("tab-spotify-dot"),
    tabSkinsCount: document.getElementById("tab-skins-count"),
    tabMatchesCount: document.getElementById("tab-matches-count"),
    panelSkins: document.getElementById("panel-skins"),
    panelMatches: document.getElementById("panel-matches"),
    panelLive: document.getElementById("panel-live"),
    panelSpotify: document.getElementById("panel-spotify"),
    liveContainer: document.getElementById("live-container"),
    spotifyContainer: document.getElementById("spotify-container"),

    spotifyMainBar: document.getElementById("spotify-main-bar"),
    spotifyBarArt: document.getElementById("spotify-bar-art"),
    spotifyBarIcon: document.getElementById("spotify-bar-icon"),
    spotifyBarEq: document.getElementById("spotify-bar-eq"),
    spotifyBarStatus: document.getElementById("spotify-bar-status"),
    spotifyBarTrack: document.getElementById("spotify-bar-track"),
    spotifyBarArtist: document.getElementById("spotify-bar-artist"),
    spotifyBarProgressWrap: document.getElementById("spotify-bar-progress-wrap"),
    spotifyBarElapsed: document.getElementById("spotify-bar-elapsed"),
    spotifyBarProgressFill: document.getElementById("spotify-bar-progress-fill"),
    spotifyBarDuration: document.getElementById("spotify-bar-duration"),
    spotifyBarProfile: document.getElementById("spotify-bar-profile"),
    spotifyBarOpenTab: document.getElementById("spotify-bar-open-tab"),

    demoBanner: document.getElementById("demo-banner"),
    sharedBanner: document.getElementById("shared-banner"),
    resetSharedBtn: document.getElementById("reset-shared-btn"),
    liveErrorBanner: document.getElementById("live-error-banner"),
    liveErrorText: document.getElementById("live-error-text"),

    champSpotlight: document.getElementById("champ-spotlight"),
    spotlightBg: document.getElementById("spotlight-bg"),
    spotlightBack: document.getElementById("spotlight-back"),
    spotlightCopy: document.getElementById("spotlight-copy"),
    toggleUnowned: document.getElementById("toggle-unowned"),
    spotlightIcon: document.getElementById("spotlight-icon"),
    spotlightName: document.getElementById("spotlight-name"),
    spotlightTitle: document.getElementById("spotlight-title"),
    spotlightBadges: document.getElementById("spotlight-badges"),

    skinsControls: document.getElementById("skins-controls"),
    searchInput: document.getElementById("search-input"),
    rarityFilter: document.getElementById("rarity-filter"),
    sortSelect: document.getElementById("sort-select"),
    viewGrouped: document.getElementById("view-grouped"),
    viewGallery: document.getElementById("view-gallery"),
    resultsInfo: document.getElementById("results-info"),

    loadingState: document.getElementById("loading-state"),
    errorState: document.getElementById("error-state"),
    emptyState: document.getElementById("empty-state"),
    emptyStateMsg: document.getElementById("empty-state-msg"),
    content: document.getElementById("content"),

    matchFilters: document.getElementById("match-filters"),
    matchesSummaryLine: document.getElementById("matches-summary-line"),
    matchesEmpty: document.getElementById("matches-empty"),
    matchesList: document.getElementById("matches-list"),

    footerPatch: document.getElementById("footer-patch"),

    modal: document.getElementById("modal"),
    modalBackdrop: document.getElementById("modal-backdrop"),
    modalClose: document.getElementById("modal-close"),
    modalPrev: document.getElementById("modal-prev"),
    modalNext: document.getElementById("modal-next"),
    modalImg: document.getElementById("modal-img"),
    modalChamp: document.getElementById("modal-champ"),
    modalTitle: document.getElementById("modal-title"),
    modalBadges: document.getElementById("modal-badges"),
    toast: document.getElementById("toast"),
  };

  let toastTimer = null;
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 2800);
  }

  function resolveLiveApiUrl() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("api");
    if (fromQuery) {
      const cleaned = fromQuery.trim().replace(/\/+$/, "");
      try { localStorage.setItem(LOCAL_API_STORAGE_KEY, cleaned); } catch {}
      return cleaned;
    }
    const fromConfig = (window.LOL_CONFIG?.liveApiUrl || "").trim().replace(/\/+$/, "");
    if (fromConfig) return fromConfig;
    try {
      const fromStorage = (localStorage.getItem(LOCAL_API_STORAGE_KEY) || "").trim().replace(/\/+$/, "");
      if (fromStorage) return fromStorage;
    } catch {}
    return "";
  }

  function normalizeSlug(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  function canonicalChampSlug(champ) {
    return champ.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/['’.]/g, "")
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function normalizeRarity(rawRarity) {
    switch (rawRarity) {
      case "kExalted": return { key: "exalted", label: "Exalted" };
      case "kTranscendent": return { key: "exalted", label: "Transcendent" };
      case "kUltimate": return { key: "ultimate", label: "Ultimate" };
      case "kMythic": return { key: "mythic", label: "Mythic" };
      case "kLegendary": return { key: "legendary", label: "Legendary" };
      case "kEpic": return { key: "epic", label: "Epic" };
      default: return { key: "standard", label: "Standard" };
    }
  }

  function formatAccountAge(isoStr) {
    if (!isoStr) return "";
    const created = new Date(isoStr);
    if (Number.isNaN(created.getTime())) return "";
    const now = new Date();
    let years = now.getFullYear() - created.getFullYear();
    const mDiff = now.getMonth() - created.getMonth();
    if (mDiff < 0 || (mDiff === 0 && now.getDate() < created.getDate())) years--;
    const dateLabel = created.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    const ageLabel = years >= 1 ? `${years} yr${years === 1 ? "" : "s"}` : "<1 yr";
    return `Account since ${dateLabel} (${ageLabel})`;
  }

  function formatRelativeTime(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
    if (diffSec < 60) return "just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDays = Math.floor(diffHr / 24);
    if (diffDays < 30) return `${diffDays}d ago`;
    return d.toLocaleDateString();
  }

  function formatDuration(seconds) {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}m ${String(rem).padStart(2, "0")}s`;
  }

  function formatClock(seconds) {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  function formatTrackMs(ms) {
    const totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const m = Math.floor(totalSec / 60);
    const rem = totalSec % 60;
    return `${m}:${String(rem).padStart(2, "0")}`;
  }

  function formatMasteryPoints(pts) {
    if (pts >= 1000000) return `${(pts / 1000000).toFixed(2)}M`;
    if (pts >= 1000) return `${(pts / 1000).toFixed(1)}k`;
    return String(pts);
  }

  function formatTierLabel(tier) {
    if (!tier) return "";
    return tier.charAt(0).toUpperCase() + tier.slice(1).toLowerCase();
  }

  function getChampionMastery(champKey) {
    const raw = state.userData?.mastery?.[String(champKey)];
    if (!Array.isArray(raw) || raw.length < 2) return null;
    return { level: Number(raw[0]) || 0, points: Number(raw[1]) || 0 };
  }

  // --- URL Routing (/lolskin/, /lolskin/live, /lolskin/matches, /lolskin/spotify, /lolskin/<champion>) ---
  function getRouteFromLocation() {
    const params = new URLSearchParams(window.location.search);
    const qView = (params.get("view") || "").toLowerCase();
    if (qView === "live" || qView === "matches" || qView === "spotify") {
      return { tab: qView, champSlug: null };
    }
    const qChamp = params.get("champ") || params.get("champion");
    if (qChamp) {
      const lower = qChamp.toLowerCase();
      if (lower === "live" || lower === "matches" || lower === "spotify") {
        return { tab: lower, champSlug: null };
      }
      return { tab: "skins", champSlug: qChamp };
    }

    const hash = window.location.hash || "";
    if (hash === "#live") return { tab: "live", champSlug: null };
    if (hash === "#matches") return { tab: "matches", champSlug: null };
    if (hash === "#spotify") return { tab: "spotify", champSlug: null };
    if (hash.startsWith("#champ=")) {
      return { tab: "skins", champSlug: decodeURIComponent(hash.slice(7)) };
    }

    const basePath = APP_BASE.pathname.replace(/\/+$/, "");
    const currPath = window.location.pathname.replace(/\/+$/, "");
    if (basePath && currPath.toLowerCase().startsWith(basePath.toLowerCase() + "/")) {
      const rest = currPath.slice(basePath.length + 1);
      if (rest && rest.toLowerCase() !== "index.html" && !rest.includes("/")) {
        const decoded = decodeURIComponent(rest);
        const lower = decoded.toLowerCase();
        if (lower === "live" || lower === "matches" || lower === "spotify") {
          return { tab: lower, champSlug: null };
        }
        return { tab: "skins", champSlug: decoded };
      }
    }
    return { tab: "skins", champSlug: null };
  }

  function buildChampionUrl(champ) {
    const slug = canonicalChampSlug(champ);
    if (window.location.protocol === "file:") {
      return `${APP_BASE.href}index.html#champ=${encodeURIComponent(slug)}`;
    }
    return new URL(slug, APP_BASE).href;
  }

  function buildViewUrl(view) {
    if (window.location.protocol === "file:") {
      return view === "skins" ? `${APP_BASE.href}index.html` : `${APP_BASE.href}index.html#${view}`;
    }
    if (view === "skins") return APP_BASE.href;
    return new URL(view, APP_BASE).href;
  }

  function pushOrReplaceUrl(targetUrl, mode) {
    if (window.location.protocol === "file:" || mode === "none") return;
    if (mode === "push" && window.location.href !== targetUrl) {
      history.pushState({}, "", targetUrl);
    } else if (mode === "replace" && window.location.href !== targetUrl) {
      history.replaceState({}, "", targetUrl);
    }
  }

  function setActiveChampion(champ, historyMode = "push") {
    state.activeChamp = champ;
    state.showUnownedInSpotlight = false;
    els.toggleUnowned.checked = false;

    if (champ) {
      setActiveTab("skins", "none");
    }

    if (window.location.protocol !== "file:") {
      pushOrReplaceUrl(champ ? buildChampionUrl(champ) : buildViewUrl("skins"), historyMode);
    } else if (historyMode !== "none") {
      if (champ) {
        window.location.hash = `champ=${encodeURIComponent(canonicalChampSlug(champ))}`;
      } else if (window.location.hash.startsWith("#champ=")) {
        history.replaceState(null, "", window.location.pathname);
      }
    }

    updateDocumentTitle();
    renderSkins();
    if (champ && historyMode === "push") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function setActiveTab(tab, historyMode = "push") {
    state.activeTab = tab;
    if (tab !== "skins") {
      state.activeChamp = null;
    }

    const isSkins = tab === "skins";
    const isMatches = tab === "matches";
    const isLive = tab === "live";
    const isSpotify = tab === "spotify";

    els.tabSkins.classList.toggle("active", isSkins);
    els.tabSkins.setAttribute("aria-selected", String(isSkins));
    els.tabMatches.classList.toggle("active", isMatches);
    els.tabMatches.setAttribute("aria-selected", String(isMatches));
    els.tabLive.classList.toggle("active", isLive);
    els.tabLive.setAttribute("aria-selected", String(isLive));
    els.tabSpotify.classList.toggle("active", isSpotify);
    els.tabSpotify.setAttribute("aria-selected", String(isSpotify));

    els.panelSkins.classList.toggle("hidden", !isSkins);
    els.panelMatches.classList.toggle("hidden", !isMatches);
    els.panelLive.classList.toggle("hidden", !isLive);
    els.panelSpotify.classList.toggle("hidden", !isSpotify);

    if (historyMode !== "none") {
      if (window.location.protocol !== "file:") {
        pushOrReplaceUrl(buildViewUrl(tab), historyMode);
      } else {
        window.location.hash = tab === "skins" ? "" : tab;
      }
    }

    if (isLive) {
      renderLivePanel();
      if (state.liveApiUrl && !state.liveGame && !state.liveGameLoading) {
        fetchLiveGameStatus(true);
      }
      startLivePolling();
    } else {
      stopLivePolling();
    }

    if (isSpotify) {
      renderSpotifyPanel();
      if (state.liveApiUrl && !state.spotifyDemoMode && !state.spotifyDetails && !state.spotifyLoading) {
        fetchSpotifyDetails(state.spotifyRange, false);
      }
    }

    updateDocumentTitle();
  }

  function updateDocumentTitle() {
    const name = state.userData?.summoner || "LoL";
    if (state.activeChamp) {
      document.title = `${state.activeChamp.name} Skins — ${name}`;
    } else if (state.activeTab === "live") {
      document.title = state.liveGame?.inGame ? `LIVE GAME — ${name}` : `Live Game — ${name}`;
    } else if (state.activeTab === "matches") {
      document.title = `Match History — ${name}`;
    } else if (state.activeTab === "spotify") {
      const sp = state.spotifyNow;
      document.title = sp?.isPlaying && sp.track ? `♫ ${sp.track.name} — ${name}` : `Spotify — ${name}`;
    } else {
      document.title = `LoL Skin Collection — ${name}`;
    }
  }

  // --- Real-Time Worker Integration ---
  async function fetchLiveProfile(showFeedback = false) {
    if (!state.liveApiUrl || state.fromShareLink) return;
    try {
      const res = await fetch(`${state.liveApiUrl}/api/profile?count=15`, { cache: "no-store" });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Worker HTTP ${res.status}`);
      }
      const live = await res.json();
      if (!live || live.error) throw new Error(live?.error || "Invalid live profile response");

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
      els.liveErrorBanner.classList.add("hidden");
      renderAll();
      if (showFeedback) showToast("Live ELO & Match History refreshed!");
    } catch (err) {
      els.liveErrorText.textContent = `Live API notice: ${err.message}. Showing last synced data.`;
      els.liveErrorBanner.classList.remove("hidden");
    }
  }

  async function fetchLiveGameStatus(rerender = true) {
    if (!state.liveApiUrl) {
      state.liveGame = null;
      if (rerender) renderLivePanel();
      return;
    }
    state.liveGameLoading = true;
    state.liveGameError = "";
    if (rerender && state.activeTab === "live") renderLivePanel();

    try {
      const res = await fetch(`${state.liveApiUrl}/api/live`, { cache: "no-store" });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Worker HTTP ${res.status}`);
      }
      const data = await res.json();
      state.liveGame = data;
      state.liveGameError = "";
      updateLiveIndicators();
    } catch (err) {
      state.liveGameError = err.message || "Could not reach Live API";
    } finally {
      state.liveGameLoading = false;
      if (rerender) renderLivePanel();
      updateDocumentTitle();
    }
  }

  function updateLiveIndicators() {
    const inGame = Boolean(state.liveGame?.inGame);
    els.tabLiveDot.classList.toggle("hidden", !inGame);
    els.refreshLiveBtn.classList.toggle("hidden", !state.liveApiUrl);

    if (inGame) {
      els.liveStatusPill.className = "live-status-pill is-ingame";
      els.liveStatusPill.innerHTML = `<span class="pulse-dot"></span> In Game`;
      els.liveStatusPill.classList.remove("hidden");
    } else if (state.isLiveHydrated) {
      els.liveStatusPill.className = "live-status-pill is-live";
      els.liveStatusPill.innerHTML = `<span class="pulse-dot"></span> Live`;
      els.liveStatusPill.classList.remove("hidden");
    } else {
      els.liveStatusPill.classList.add("hidden");
    }
  }

  function startLivePolling() {
    stopLivePolling();
    if (!state.liveApiUrl) return;
    state.livePollTimer = setInterval(() => {
      if (state.activeTab === "live" && !document.hidden) {
        fetchLiveGameStatus(true);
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

  function createDemoLiveGame() {
    const myName = state.userData?.summoner || "david#papá";
    return {
      inGame: true,
      isDemoLive: true,
      checkedAt: new Date().toISOString(),
      summoner: myName,
      mapId: 11,
      queueId: 420,
      gameMode: "CLASSIC",
      positionsOrdered: true,
      gameStartTime: Date.now() - 14 * 60 * 1000 - 22 * 1000,
      gameLength: 862,
      bannedChampions: [
        { championId: 238, teamId: 100 },
        { championId: 157, teamId: 100 },
        { championId: 114, teamId: 100 },
        { championId: 222, teamId: 200 },
        { championId: 103, teamId: 200 },
        { championId: 64, teamId: 200 },
      ],
      participants: [
        { riotId: "TopLaner#EUW", isSelf: false, teamId: 100, position: "TOP", championId: 266, spell1Id: 4, spell2Id: 12, rank: { tier: "GOLD", division: "I", lp: 42, wins: 88, losses: 80 } },
        { riotId: "Jungler#EUW", isSelf: false, teamId: 100, position: "JUNGLE", championId: 254, spell1Id: 4, spell2Id: 11, rank: { tier: "PLATINUM", division: "IV", lp: 18, wins: 102, losses: 95 } },
        { riotId: "MidDiff#EUW", isSelf: false, teamId: 100, position: "MIDDLE", championId: 103, spell1Id: 4, spell2Id: 14, rank: { tier: "GOLD", division: "II", lp: 65, wins: 61, losses: 59 } },
        { riotId: myName, isSelf: true, teamId: 100, position: "BOTTOM", championId: 222, spell1Id: 4, spell2Id: 21, rank: state.userData?.ranked?.solo || { tier: "GOLD", division: "II", lp: 89, wins: 173, losses: 176 } },
        { riotId: "ThreshMain#EUW", isSelf: false, teamId: 100, position: "UTILITY", championId: 412, spell1Id: 4, spell2Id: 14, rank: { tier: "GOLD", division: "III", lp: 12, wins: 74, losses: 71 } },
        { riotId: "RivalTop#EUW", isSelf: false, teamId: 200, position: "TOP", championId: 122, spell1Id: 4, spell2Id: 6, rank: { tier: "GOLD", division: "II", lp: 55, wins: 90, losses: 86 } },
        { riotId: "RivalJgl#EUW", isSelf: false, teamId: 200, position: "JUNGLE", championId: 64, spell1Id: 4, spell2Id: 11, rank: { tier: "GOLD", division: "I", lp: 77, wins: 115, losses: 108 } },
        { riotId: "RivalMid#EUW", isSelf: false, teamId: 200, position: "MIDDLE", championId: 99, spell1Id: 4, spell2Id: 21, rank: { tier: "GOLD", division: "II", lp: 31, wins: 54, losses: 52 } },
        { riotId: "RivalAdc#EUW", isSelf: false, teamId: 200, position: "BOTTOM", championId: 67, spell1Id: 4, spell2Id: 7, rank: { tier: "GOLD", division: "I", lp: 10, wins: 82, losses: 79 } },
        { riotId: "RivalSup#EUW", isSelf: false, teamId: 200, position: "UTILITY", championId: 89, spell1Id: 4, spell2Id: 14, rank: { tier: "GOLD", division: "III", lp: 84, wins: 66, losses: 68 } },
      ],
    };
  }

  const LIVE_ROLE_ORDER = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
  const LIVE_ROLE_META = {
    TOP: { short: "TOP", label: "Top", cls: "role-top" },
    JUNGLE: { short: "JGL", label: "Jungle", cls: "role-jungle" },
    MIDDLE: { short: "MID", label: "Mid", cls: "role-middle" },
    BOTTOM: { short: "BOT", label: "Bot", cls: "role-bottom" },
    UTILITY: { short: "SUP", label: "Support", cls: "role-utility" },
  };

  function normalizeLiveRole(raw) {
    const s = String(raw || "").trim().toUpperCase();
    if (s === "TOP") return "TOP";
    if (s === "JUNGLE" || s === "JGL") return "JUNGLE";
    if (s === "MIDDLE" || s === "MID") return "MIDDLE";
    if (s === "BOTTOM" || s === "BOT" || s === "ADC" || s === "DUO_CARRY") return "BOTTOM";
    if (s === "UTILITY" || s === "SUPPORT" || s === "SUP" || s === "DUO_SUPPORT") return "UTILITY";
    return "";
  }

  function orderTeamByPosition(players, game) {
    if (!Array.isArray(players) || players.length === 0) return [];
    const mapId = Number(game?.mapId);
    const queueId = Number(game?.queueId) || 0;
    const mode = String(game?.gameMode || "").toUpperCase();
    const isSR =
      (!mapId || mapId === 11) &&
      queueId !== 450 &&
      queueId !== 1700 &&
      queueId !== 1710 &&
      mode !== "ARAM" &&
      mode !== "CHERRY";

    if (!isSR) return players;

    const normalized = players.map((p) => ({
      ...p,
      position: normalizeLiveRole(p.position || p.teamPosition || p.lane),
    }));

    // If Worker/Riot already supplied positions for all players, just sort by canonical lane order
    if (normalized.every((p) => p.position)) {
      return normalized.sort(
        (a, b) => LIVE_ROLE_ORDER.indexOf(a.position) - LIVE_ROLE_ORDER.indexOf(b.position)
      );
    }

    if (normalized.length !== 5) return normalized;

    // Client-side fallback solver (uses Smite + Summoner Spells + Data Dragon champion tags)
    const scoreRole = (p, role) => {
      let sc = 0;
      if (p.position === role) sc += 500;
      const spells = [Number(p.spell1Id) || 0, Number(p.spell2Id) || 0];
      const has = (id) => spells.includes(id);

      if (has(11)) sc += role === "JUNGLE" ? 1000 : -1000;
      else if (role === "JUNGLE") sc -= 200;

      const champ = state.championsById.get(Number(p.championId));
      const tags = Array.isArray(champ?.tags) ? champ.tags : [];
      const primary = tags[0] || "";
      const secondary = tags[1] || "";

      const tagScores = {
        Marksman: { TOP: 2, JUNGLE: 4, MIDDLE: 8, BOTTOM: 55, UTILITY: 4 },
        Support: { TOP: 2, JUNGLE: 2, MIDDLE: 10, BOTTOM: 4, UTILITY: 55 },
        Mage: { TOP: 6, JUNGLE: 4, MIDDLE: 42, BOTTOM: 8, UTILITY: 22 },
        Assassin: { TOP: 8, JUNGLE: 24, MIDDLE: 40, BOTTOM: 2, UTILITY: 4 },
        Fighter: { TOP: 42, JUNGLE: 26, MIDDLE: 16, BOTTOM: 2, UTILITY: 4 },
        Tank: { TOP: 38, JUNGLE: 20, MIDDLE: 4, BOTTOM: 0, UTILITY: 32 },
      };

      if (tagScores[primary]) sc += tagScores[primary][role] || 0;
      if (tagScores[secondary]) sc += (tagScores[secondary][role] || 0) * 0.45;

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
    };

    const matrix = normalized.map((p) => LIVE_ROLE_ORDER.map((r) => scoreRole(p, r)));
    const used = [false, false, false, false, false];
    const cur = [0, 0, 0, 0, 0];
    let best = [0, 1, 2, 3, 4];
    let bestSc = -Infinity;

    const dfs = (idx, acc) => {
      if (idx === 5) {
        if (acc > bestSc) {
          bestSc = acc;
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

  function renderLivePanel() {
    if (state.liveClockTimer) {
      clearInterval(state.liveClockTimer);
      state.liveClockTimer = null;
    }

    const container = els.liveContainer;
    container.innerHTML = "";

    // Case 1: Active game (real or demo preview)
    if (state.liveGame && state.liveGame.inGame) {
      const g = state.liveGame;
      const bar = document.createElement("div");
      bar.className = "live-header-bar";

      const left = document.createElement("div");
      left.className = "live-header-left";

      const badge = document.createElement("span");
      badge.className = "live-badge-lg";
      badge.innerHTML = `<span class="pulse-dot"></span> ${g.isDemoLive ? "Demo Preview" : "Live In Game"}`;

      const qTitle = document.createElement("div");
      qTitle.className = "live-queue-title";
      qTitle.textContent = QUEUE_LABELS[g.queueId] || g.gameMode || "Active Match";

      const clockEl = document.createElement("div");
      clockEl.className = "live-clock";

      const updateClock = () => {
        const elapsed =
          g.gameStartTime > 0
            ? Math.max(0, Math.floor((Date.now() - g.gameStartTime) / 1000))
            : g.gameLength || 0;
        clockEl.textContent = formatClock(elapsed);
      };
      updateClock();
      state.liveClockTimer = setInterval(updateClock, 1000);

      left.append(badge, qTitle, clockEl);

      const right = document.createElement("div");
      right.className = "spotlight-actions";
      if (g.isDemoLive) {
        const exitDemo = document.createElement("button");
        exitDemo.className = "btn btn-sm btn-ghost";
        exitDemo.textContent = "Exit Preview";
        exitDemo.addEventListener("click", () => {
          state.liveGame = null;
          renderLivePanel();
        });
        right.appendChild(exitDemo);
      } else {
        const refreshBtn = document.createElement("button");
        refreshBtn.className = "btn btn-sm btn-ghost";
        refreshBtn.textContent = "↻ Refresh";
        refreshBtn.addEventListener("click", () => fetchLiveGameStatus(true));
        right.appendChild(refreshBtn);
      }

      bar.append(left, right);
      container.appendChild(bar);

      const teamsGrid = document.createElement("div");
      teamsGrid.className = "live-teams-grid";

      const bluePlayers = orderTeamByPosition(
        (g.participants || []).filter((p) => p.teamId === 100),
        g
      );
      const redPlayers = orderTeamByPosition(
        (g.participants || []).filter((p) => p.teamId !== 100),
        g
      );
      const blueBans = (g.bannedChampions || []).filter((b) => b.teamId === 100 && b.championId > 0);
      const redBans = (g.bannedChampions || []).filter((b) => b.teamId !== 100 && b.championId > 0);

      const buildTeamPanel = (label, cls, players, bans) => {
        const panel = document.createElement("div");
        panel.className = `team-panel ${cls}`;

        const head = document.createElement("div");
        head.className = "team-panel-head";
        const title = document.createElement("span");
        title.textContent = label;
        head.appendChild(title);

        if (bans.length > 0) {
          const bansWrap = document.createElement("div");
          bansWrap.className = "team-bans";
          const bLabel = document.createElement("span");
          bLabel.textContent = "Bans:";
          bansWrap.appendChild(bLabel);
          for (const b of bans) {
            const c = state.championsById.get(b.championId);
            if (!c) continue;
            const img = document.createElement("img");
            img.className = "ban-icon";
            img.src = getChampIconUrl(c.id);
            img.alt = c.name;
            img.title = `Banned: ${c.name}`;
            bansWrap.appendChild(img);
          }
          head.appendChild(bansWrap);
        }
        panel.appendChild(head);

        for (const p of players) {
          const champ = state.championsById.get(Number(p.championId));
          const roleMeta = p.position ? LIVE_ROLE_META[p.position] : null;
          const row = document.createElement("div");
          row.className = `live-player-row${p.isSelf ? " is-self" : ""}${roleMeta ? " has-role" : ""}`;

          if (roleMeta) {
            const rolePill = document.createElement("span");
            rolePill.className = `live-role-pill ${roleMeta.cls}`;
            rolePill.textContent = roleMeta.short;
            rolePill.title = roleMeta.label;
            row.appendChild(rolePill);
          }

          const cLink = document.createElement("a");
          cLink.className = "live-champ-link";
          if (champ) {
            cLink.href = buildChampionUrl(champ);
            cLink.title = `Open ${champ.name} skins`;
            cLink.addEventListener("click", (e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              setActiveChampion(champ, "push");
            });
          }
          const cImg = document.createElement("img");
          cImg.src = champ
            ? getChampIconUrl(champ.id)
            : `${DDRAGON_BASE}/cdn/${state.patch}/img/profileicon/29.png`;
          cImg.alt = champ ? champ.name : "Champion";
          cLink.appendChild(cImg);

          const spells = document.createElement("div");
          spells.className = "live-spells";
          for (const sid of [p.spell1Id, p.spell2Id]) {
            const sKey = state.summonerSpellsById.get(Number(sid));
            if (sKey) {
              const sImg = document.createElement("img");
              sImg.src = `${DDRAGON_BASE}/cdn/${state.patch}/img/spell/${sKey}.png`;
              sImg.alt = sKey;
              spells.appendChild(sImg);
            }
          }

          const info = document.createElement("div");
          info.style.minWidth = "0";
          const nameEl = document.createElement("div");
          nameEl.className = "live-player-name";
          nameEl.textContent = p.riotId || "Summoner";
          if (p.isSelf) {
            const tag = document.createElement("span");
            tag.className = "you-tag";
            tag.textContent = "YOU";
            nameEl.appendChild(tag);
          }
          const champSub = document.createElement("div");
          champSub.className = "live-player-champ";
          champSub.textContent = champ ? champ.name : `Champion #${p.championId}`;
          info.append(nameEl, champSub);

          const rankWrap = document.createElement("div");
          rankWrap.className = "live-player-rank";
          if (p.rank && p.rank.tier) {
            const t = formatTierLabel(p.rank.tier);
            const div = p.rank.division ? ` ${p.rank.division}` : "";
            const total = (p.rank.wins || 0) + (p.rank.losses || 0);
            const wr = total > 0 ? Math.round((p.rank.wins / total) * 100) : 0;
            rankWrap.innerHTML = `${t}${div}<div class="live-player-wr">${p.rank.lp} LP · ${wr}% WR</div>`;
          } else {
            rankWrap.innerHTML = `<span style="color:var(--text-muted)">Unranked</span>`;
          }

          row.append(cLink, spells, info, rankWrap);
          panel.appendChild(row);
        }
        return panel;
      };

      teamsGrid.append(
        buildTeamPanel("Blue Team", "blue", bluePlayers, blueBans),
        buildTeamPanel("Red Team", "red", redPlayers, redBans)
      );
      container.appendChild(teamsGrid);
      return;
    }

    // Case 2: Worker not configured yet
    if (!state.liveApiUrl) {
      const card = document.createElement("div");
      card.className = "live-empty-card";
      card.innerHTML = `
        <h2>Connect Real-Time Live API</h2>
        <p>
          To show live active games on <code>/lolskin/live</code> and real-time ELO &amp; Match History on every page load,
          connect your free Cloudflare Worker proxy (included in <code>worker/worker.js</code>).
        </p>
        <div class="setup-box">
          <strong>3-Minute Setup:</strong>
          <ol>
            <li>Get a Riot API Key at <strong>developer.riotgames.com</strong>.</li>
            <li>Deploy <code>worker/worker.js</code> on <strong>dash.cloudflare.com</strong> and add secret <code>RIOT_API_KEY</code>.</li>
            <li>Paste your Worker URL below (or into <code>config.js</code> for everyone).</li>
          </ol>
          <div class="setup-input-row">
            <input id="worker-url-input" type="url" placeholder="https://lolskin-live.your-name.workers.dev" />
            <button id="worker-url-save" class="btn btn-sm btn-gold" type="button">Connect</button>
          </div>
        </div>
        <div class="live-actions-row">
          <button id="preview-live-btn" class="btn btn-ghost" type="button">Preview Demo Live Game</button>
          <button id="live-to-matches-btn" class="btn btn-ghost" type="button">View Synced Match History</button>
        </div>
      `;
      container.appendChild(card);

      card.querySelector("#worker-url-save").addEventListener("click", async () => {
        const val = (card.querySelector("#worker-url-input").value || "").trim().replace(/\/+$/, "");
        if (!val.startsWith("http")) {
          showToast("Enter a valid https:// Worker URL.");
          return;
        }
        state.liveApiUrl = val;
        try { localStorage.setItem(LOCAL_API_STORAGE_KEY, val); } catch {}
        showToast("Connecting to Worker...");
        await Promise.all([fetchLiveProfile(true), fetchLiveGameStatus(true), fetchSpotifyNow(true, false)]);
        startLivePolling();
        startSpotifyPolling();
      });

      card.querySelector("#preview-live-btn").addEventListener("click", () => {
        state.liveGame = createDemoLiveGame();
        renderLivePanel();
      });

      card.querySelector("#live-to-matches-btn").addEventListener("click", () => {
        setActiveTab("matches", "push");
      });
      return;
    }

    // Case 3: Loading live status
    if (state.liveGameLoading && !state.liveGame) {
      const box = document.createElement("div");
      box.className = "state-box";
      box.innerHTML = `<div class="spinner"></div><p>Checking live game for ${state.userData?.summoner || "Summoner"}...</p>`;
      container.appendChild(box);
      return;
    }

    // Case 4: Connected to Worker, currently not in a game (or error)
    const card = document.createElement("div");
    card.className = "live-empty-card";
    const summ = state.userData?.summoner || "Summoner";
    const checked = state.liveGame?.checkedAt ? `Last checked ${formatRelativeTime(state.liveGame.checkedAt)} · auto-refreshes every 30s.` : "";
    card.innerHTML = `
      <h2>${state.liveGameError ? "Could Not Check Live Game" : `${summ} is not currently in a game`}</h2>
      <p>${state.liveGameError ? state.liveGameError : `As soon as a match starts, this page will show both teams, ranks, summoner spells, bans, and a live clock. ${checked}`}</p>
      <div class="live-actions-row">
        <button id="check-live-again" class="btn btn-gold" type="button">&#8635; Check Again</button>
        <button id="live-to-matches-btn" class="btn btn-ghost" type="button">View Match History</button>
      </div>
    `;
    container.appendChild(card);

    card.querySelector("#check-live-again").addEventListener("click", () => fetchLiveGameStatus(true));
    card.querySelector("#live-to-matches-btn").addEventListener("click", () => setActiveTab("matches", "push"));
  }

  // --- Spotify Live Tracker Integration ---
  function safeExternalUrl(url) {
    if (typeof url !== "string") return "";
    const trimmed = url.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : "";
  }

  function createDemoSpotifyData() {
    const now = Date.now();
    const demoTrack = {
      id: "demo-1",
      type: "track",
      name: "Legends Never Die",
      artists: ["Against The Current", "League of Legends"],
      album: "Worlds 2017",
      albumArt: `${DDRAGON_BASE}/cdn/img/champion/splash/Ahri_15.jpg`,
      albumArtSmall: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Ahri.png`,
      durationMs: 235000,
      url: "https://open.spotify.com/",
      explicit: false,
    };
    return {
      configured: true,
      isDemoSpotify: true,
      fetchedAt: new Date(now).toISOString(),
      range: state.spotifyRange,
      profile: {
        id: "demo",
        displayName: "David",
        url: "https://open.spotify.com/",
        image: "",
      },
      isPlaying: true,
      isLiveNow: true,
      progressMs: 92000,
      playedAt: "",
      track: demoTrack,
      topArtists: [
        { id: "a1", name: "Daft Punk", image: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Ekko.png`, genres: ["french house", "electronic"], url: "https://open.spotify.com/" },
        { id: "a2", name: "Linkin Park", image: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Vi.png`, genres: ["alternative rock", "nu metal"], url: "https://open.spotify.com/" },
        { id: "a3", name: "League of Legends", image: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Jinx.png`, genres: ["soundtrack", "gaming"], url: "https://open.spotify.com/" },
        { id: "a4", name: "Arctic Monkeys", image: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Ezreal.png`, genres: ["indie rock", "garage rock"], url: "https://open.spotify.com/" },
        { id: "a5", name: "The Weeknd", image: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Yasuo.png`, genres: ["r&b", "synth-pop"], url: "https://open.spotify.com/" },
      ],
      topTracks: [
        demoTrack,
        { id: "t2", name: "POP/STARS", artists: ["K/DA", "Madison Beer", "(G)I-DLE"], album: "POP/STARS", albumArtSmall: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Akali.png`, durationMs: 191000, url: "https://open.spotify.com/" },
        { id: "t3", name: "Enemy (with JID)", artists: ["Imagine Dragons", "JID", "Arcane"], album: "Arcane League of Legends", albumArtSmall: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Jinx.png`, durationMs: 173000, url: "https://open.spotify.com/" },
        { id: "t4", name: "RISE", artists: ["The Glitch Mob", "Mako", "The Word Alive"], album: "Worlds 2018", albumArtSmall: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/LeeSin.png`, durationMs: 192000, url: "https://open.spotify.com/" },
        { id: "t5", name: "Heavy Is the Crown", artists: ["Linkin Park"], album: "From Zero", albumArtSmall: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Viego.png`, durationMs: 167000, url: "https://open.spotify.com/" },
      ],
      recentTracks: [
        { ...demoTrack, playedAt: new Date(now - 5 * 60 * 1000).toISOString() },
        { id: "r2", name: "POP/STARS", artists: ["K/DA", "Madison Beer"], album: "POP/STARS", albumArtSmall: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Akali.png`, durationMs: 191000, playedAt: new Date(now - 18 * 60 * 1000).toISOString(), url: "https://open.spotify.com/" },
        { id: "r3", name: "Enemy (with JID)", artists: ["Imagine Dragons", "JID"], album: "Arcane", albumArtSmall: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Jinx.png`, durationMs: 173000, playedAt: new Date(now - 42 * 60 * 1000).toISOString(), url: "https://open.spotify.com/" },
        { id: "r4", name: "Warriors", artists: ["Imagine Dragons"], album: "Worlds 2014", albumArtSmall: `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/Garen.png`, durationMs: 170000, playedAt: new Date(now - 95 * 60 * 1000).toISOString(), url: "https://open.spotify.com/" },
      ],
    };
  }

  function getSpotifyLiveProgressMs(sp) {
    if (!sp || !sp.track || !sp.isLiveNow) return 0;
    const base = Number(sp.progressMs) || 0;
    const dur = Number(sp.track.durationMs) || 0;
    if (!sp.isPlaying) return Math.min(dur || base, base);
    const elapsedSinceFetch = Math.max(0, Date.now() - (state.spotifyFetchedAtMs || Date.now()));
    return dur > 0 ? Math.min(dur, base + elapsedSinceFetch) : base + elapsedSinceFetch;
  }

  function updateSpotifyProgressVisuals() {
    const sp = state.spotifyNow;
    if (!sp || !sp.track || !sp.isLiveNow || !(sp.track.durationMs > 0)) {
      els.spotifyBarProgressWrap.classList.add("hidden");
      return;
    }

    const dur = Number(sp.track.durationMs);
    const cur = getSpotifyLiveProgressMs(sp);
    const pct = Math.min(100, Math.max(0, (cur / dur) * 100));

    els.spotifyBarProgressWrap.classList.remove("hidden");
    els.spotifyBarElapsed.textContent = formatTrackMs(cur);
    els.spotifyBarDuration.textContent = formatTrackMs(dur);
    els.spotifyBarProgressFill.style.width = `${pct.toFixed(2)}%`;

    // Sync hero progress bar inside the Spotify tab if currently rendered
    const heroElapsed = document.getElementById("spotify-hero-elapsed");
    const heroFill = document.getElementById("spotify-hero-progress-fill");
    const heroDur = document.getElementById("spotify-hero-duration");
    if (heroElapsed && heroFill && heroDur) {
      heroElapsed.textContent = formatTrackMs(cur);
      heroDur.textContent = formatTrackMs(dur);
      heroFill.style.width = `${pct.toFixed(2)}%`;
    }

    // If a live track just finished playing, fetch the next track automatically
    if (sp.isPlaying && !state.spotifyDemoMode && cur >= dur && !state.spotifyAutoRefreshPending) {
      state.spotifyAutoRefreshPending = true;
      setTimeout(() => {
        state.spotifyAutoRefreshPending = false;
        if (!document.hidden) fetchSpotifyNow(true, true);
      }, 1600);
    }
  }

  function syncSpotifyTicker() {
    if (state.spotifyTickTimer) {
      clearInterval(state.spotifyTickTimer);
      state.spotifyTickTimer = null;
    }
    const sp = state.spotifyNow;
    if (sp && sp.isPlaying && sp.isLiveNow && sp.track && sp.track.durationMs > 0) {
      state.spotifyTickTimer = setInterval(updateSpotifyProgressVisuals, 1000);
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
      fetchSpotifyNow(true, false);
    }, 20000);
  }

  async function fetchSpotifyNow(rerender = true, bust = false) {
    if (!state.liveApiUrl || state.spotifyDemoMode) {
      if (rerender) renderSpotifyBar();
      return;
    }
    try {
      const qs = bust ? "?bust=1" : "";
      const res = await fetch(`${state.liveApiUrl}/api/spotify${qs}`, { cache: "no-store" });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Spotify Worker HTTP ${res.status}`);
      }
      const data = await res.json();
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
        renderSpotifyBar();
        if (state.activeTab === "spotify") renderSpotifyPanel();
      }
      updateDocumentTitle();
    } catch (err) {
      state.spotifyError = err.message || "Could not reach Spotify endpoint";
      if (rerender) renderSpotifyBar();
    }
  }

  async function fetchSpotifyDetails(range = state.spotifyRange, bust = false) {
    if (!state.liveApiUrl || state.spotifyDemoMode) {
      renderSpotifyPanel();
      return;
    }
    state.spotifyRange = range;
    state.spotifyLoading = true;
    state.spotifyError = "";
    if (state.activeTab === "spotify") renderSpotifyPanel();

    try {
      const qs = `?range=${encodeURIComponent(range)}${bust ? "&bust=1" : ""}`;
      const res = await fetch(`${state.liveApiUrl}/api/spotify/details${qs}`, { cache: "no-store" });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Spotify Worker HTTP ${res.status}`);
      }
      const data = await res.json();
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
      renderSpotifyBar();
    } catch (err) {
      state.spotifyError = err.message || "Could not load Spotify details";
    } finally {
      state.spotifyLoading = false;
      if (state.activeTab === "spotify") renderSpotifyPanel();
      updateDocumentTitle();
    }
  }

  function getSpotifyProfileInfo() {
    const p = state.spotifyDetails?.profile || state.spotifyNow?.profile || null;
    const url = safeExternalUrl(p?.url || window.LOL_CONFIG?.spotifyProfileUrl || "");
    if (!url) return null;
    return {
      url,
      displayName: p?.displayName || "",
      image: p?.image || "",
    };
  }

  function renderSpotifyBar() {
    const sp = state.spotifyNow;
    const playing = Boolean(sp && sp.configured && sp.isPlaying && sp.track);

    const profile = getSpotifyProfileInfo();
    if (profile && els.spotifyBarProfile) {
      els.spotifyBarProfile.href = profile.url;
      els.spotifyBarProfile.textContent = "Spotify Profile ↗";
      els.spotifyBarProfile.title = profile.displayName
        ? `Open ${profile.displayName}'s Spotify Profile`
        : "Open Spotify Profile";
      els.spotifyBarProfile.classList.remove("hidden");
    } else if (els.spotifyBarProfile) {
      els.spotifyBarProfile.classList.add("hidden");
    }

    els.tabSpotifyDot.classList.toggle("hidden", !playing);
    els.spotifyMainBar.classList.toggle("is-playing", playing);
    els.spotifyMainBar.classList.toggle("is-idle", !playing);
    els.spotifyBarEq.classList.toggle("hidden", !playing);

    // No Worker URL configured at all
    if (!state.liveApiUrl && !state.spotifyDemoMode) {
      els.spotifyBarArt.classList.add("hidden");
      els.spotifyBarIcon.classList.remove("hidden");
      els.spotifyBarStatus.textContent = "Spotify Tracker";
      els.spotifyBarTrack.textContent = "Connect your Worker to enable Spotify";
      els.spotifyBarTrack.setAttribute("href", "#");
      els.spotifyBarArtist.textContent = "Show Now Playing, Recently Played & Top Artists";
      els.spotifyBarProgressWrap.classList.add("hidden");
      els.spotifyBarOpenTab.textContent = "Set Up Spotify ↗";
      syncSpotifyTicker();
      return;
    }

    // Loading initial status
    if (!sp && !state.spotifyError) {
      els.spotifyBarArt.classList.add("hidden");
      els.spotifyBarIcon.classList.remove("hidden");
      els.spotifyBarStatus.textContent = "Spotify";
      els.spotifyBarTrack.textContent = "Checking Spotify...";
      els.spotifyBarTrack.setAttribute("href", "#");
      els.spotifyBarArtist.textContent = "Fetching live playback status";
      els.spotifyBarProgressWrap.classList.add("hidden");
      els.spotifyBarOpenTab.textContent = "Spotify Stats ↗";
      syncSpotifyTicker();
      return;
    }

    // Worker reached, but Spotify secrets not added yet
    if (sp && sp.configured === false) {
      els.spotifyBarArt.classList.add("hidden");
      els.spotifyBarIcon.classList.remove("hidden");
      els.spotifyBarStatus.textContent = "Spotify · Setup Needed";
      els.spotifyBarTrack.textContent = sp.clientReady
        ? "Finish 1-click Spotify Authorization"
        : "Connect your Spotify account";
      els.spotifyBarTrack.setAttribute("href", "#");
      els.spotifyBarArtist.textContent = sp.clientReady
        ? "Client secrets detected — open the Spotify tab to authorize"
        : "Display what you're listening to right here on main";
      els.spotifyBarProgressWrap.classList.add("hidden");
      els.spotifyBarOpenTab.textContent = "Connect Spotify ↗";
      syncSpotifyTicker();
      return;
    }

    // Error state
    if (state.spotifyError && (!sp || !sp.track)) {
      els.spotifyBarArt.classList.add("hidden");
      els.spotifyBarIcon.classList.remove("hidden");
      els.spotifyBarStatus.textContent = "Spotify";
      els.spotifyBarTrack.textContent = "Spotify status unavailable";
      els.spotifyBarTrack.setAttribute("href", "#");
      els.spotifyBarArtist.textContent = state.spotifyError;
      els.spotifyBarProgressWrap.classList.add("hidden");
      els.spotifyBarOpenTab.textContent = "Open Spotify Tab ↗";
      syncSpotifyTicker();
      return;
    }

    // Configured, track available (playing, paused, or last played)
    const track = sp?.track;
    if (track) {
      const artUrl = track.albumArtSmall || track.albumArt;
      if (artUrl) {
        els.spotifyBarArt.src = artUrl;
        els.spotifyBarArt.alt = track.album || track.name;
        els.spotifyBarArt.classList.remove("hidden");
        els.spotifyBarIcon.classList.add("hidden");
      } else {
        els.spotifyBarArt.classList.add("hidden");
        els.spotifyBarIcon.classList.remove("hidden");
      }

      if (sp.isPlaying) {
        els.spotifyBarStatus.textContent = sp.isDemoSpotify ? "Now Playing · Demo" : "Now Playing on Spotify";
      } else if (sp.isLiveNow) {
        els.spotifyBarStatus.textContent = "Paused on Spotify";
      } else {
        const ago = sp.playedAt ? ` · ${formatRelativeTime(sp.playedAt)}` : "";
        els.spotifyBarStatus.textContent = `Last Played on Spotify${ago}`;
      }

      els.spotifyBarTrack.textContent = track.name || "Unknown Track";
      const safeUrl = safeExternalUrl(track.url);
      if (safeUrl) {
        els.spotifyBarTrack.href = safeUrl;
        els.spotifyBarTrack.target = "_blank";
      } else {
        els.spotifyBarTrack.setAttribute("href", "#");
      }

      const artistsStr = Array.isArray(track.artists) ? track.artists.join(", ") : "";
      els.spotifyBarArtist.textContent = track.album
        ? `${artistsStr} · ${track.album}`
        : artistsStr;

      els.spotifyBarOpenTab.textContent = "Spotify Stats ↗";
      updateSpotifyProgressVisuals();
      syncSpotifyTicker();
      return;
    }

    // Configured but no recent history returned
    els.spotifyBarArt.classList.add("hidden");
    els.spotifyBarIcon.classList.remove("hidden");
    els.spotifyBarStatus.textContent = "Spotify";
    els.spotifyBarTrack.textContent = "Not listening right now";
    els.spotifyBarTrack.setAttribute("href", "#");
    els.spotifyBarArtist.textContent = "Play any song on Spotify to light this up";
    els.spotifyBarProgressWrap.classList.add("hidden");
    els.spotifyBarOpenTab.textContent = "Spotify Stats ↗";
    syncSpotifyTicker();
  }

  function buildSpotifyTrackRow(track, idxLabel, rightLabel) {
    const safeUrl = safeExternalUrl(track.url);
    const row = document.createElement(safeUrl ? "a" : "div");
    row.className = "spotify-track-row";
    if (safeUrl) {
      row.href = safeUrl;
      row.target = "_blank";
      row.rel = "noopener";
    }

    const idxEl = document.createElement("div");
    idxEl.className = "spotify-track-idx";
    idxEl.textContent = idxLabel;

    const img = document.createElement("img");
    img.className = "spotify-track-cover";
    img.loading = "lazy";
    img.alt = track.album || track.name || "Track";
    img.src = track.albumArtSmall || track.albumArt || `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/profileicon/29.png`;

    const meta = document.createElement("div");
    meta.className = "spotify-track-meta";
    const nameEl = document.createElement("div");
    nameEl.className = "spotify-track-name";
    nameEl.textContent = track.name || "Unknown Track";
    const artistEl = document.createElement("div");
    artistEl.className = "spotify-track-artist";
    const artistsStr = Array.isArray(track.artists) ? track.artists.join(", ") : "";
    artistEl.textContent = track.album ? `${artistsStr} · ${track.album}` : artistsStr;
    meta.append(nameEl, artistEl);

    const rightEl = document.createElement("div");
    rightEl.className = "spotify-track-right";
    rightEl.textContent = rightLabel;

    row.append(idxEl, img, meta, rightEl);
    return row;
  }

  function renderSpotifyPanel() {
    const container = els.spotifyContainer;
    container.innerHTML = "";

    const details = state.spotifyDetails;
    const now = state.spotifyNow;

    // Case 1: Loading initial details
    if (state.spotifyLoading && !details && !state.spotifyDemoMode) {
      const box = document.createElement("div");
      box.className = "state-box";
      box.innerHTML = `<div class="spinner"></div><p>Loading your Spotify activity, top artists, and recent tracks...</p>`;
      container.appendChild(box);
      return;
    }

    // Case 2: Not configured on Worker yet (or no Worker URL)
    const isUnconfigured =
      !state.spotifyDemoMode &&
      (!state.liveApiUrl || (details && details.configured === false) || (!details && now && now.configured === false));

    if (isUnconfigured) {
      const clientReady = Boolean(details?.clientReady || now?.clientReady);
      const workerBase = safeExternalUrl(state.liveApiUrl) || "https://lolskin-track.david-jimenezcastro61.workers.dev";
      const callbackUri = `${workerBase}/api/spotify/callback`;
      const loginUrl = `${workerBase}/api/spotify/login`;

      const card = document.createElement("div");
      card.className = "live-empty-card";
      card.innerHTML = `
        <h2>Connect Your Spotify Tracker</h2>
        <p>
          Display what you're listening to live in the main header of <code>/lolskin/</code>, plus your
          <strong>Top Artists</strong>, <strong>Top Tracks</strong>, and <strong>Recently Played</strong> history here.
        </p>
        <div class="setup-box">
          <strong>3-Minute Setup (Free, Uses Your Existing Cloudflare Worker):</strong>
          <ol>
            <li>Deploy the updated <code>worker/worker.js</code> to your Cloudflare Worker.</li>
            <li>Create a free app at <strong>developer.spotify.com/dashboard</strong> and add this exact Redirect URI:<br/><code id="sp-setup-callback"></code></li>
            <li>Add secrets <code>SPOTIFY_CLIENT_ID</code> &amp; <code>SPOTIFY_CLIENT_SECRET</code> in Cloudflare Worker Settings.</li>
            <li>Open <code id="sp-setup-login"></code>, authorize Spotify, copy the refresh token, and save it as secret <code>SPOTIFY_REFRESH_TOKEN</code>.</li>
          </ol>
        </div>
        <div class="live-actions-row">
          <a id="sp-setup-cta" class="btn btn-spotify-solid" target="_blank" rel="noopener"></a>
          <button id="preview-spotify-btn" class="btn btn-ghost" type="button">Preview Demo Spotify</button>
          <button id="retry-spotify-btn" class="btn btn-ghost" type="button">&#8635; Check Again</button>
        </div>
      `;
      card.querySelector("#sp-setup-callback").textContent = callbackUri;
      card.querySelector("#sp-setup-login").textContent = loginUrl;
      const cta = card.querySelector("#sp-setup-cta");
      if (clientReady) {
        cta.href = loginUrl;
        cta.textContent = "Authorize with Spotify →";
      } else {
        cta.href = "https://developer.spotify.com/dashboard";
        cta.textContent = "Open Spotify Dashboard ↗";
      }
      container.appendChild(card);

      card.querySelector("#preview-spotify-btn").addEventListener("click", () => {
        const demo = createDemoSpotifyData();
        state.spotifyDemoMode = true;
        state.spotifyDetails = demo;
        state.spotifyNow = demo;
        state.spotifyFetchedAtMs = Date.now();
        renderSpotifyBar();
        renderSpotifyPanel();
      });

      card.querySelector("#retry-spotify-btn").addEventListener("click", () => {
        fetchSpotifyDetails(state.spotifyRange, true);
      });
      return;
    }

    // Case 3: Error without data
    if (state.spotifyError && !details) {
      const card = document.createElement("div");
      card.className = "live-empty-card";
      const h2 = document.createElement("h2");
      h2.textContent = "Could Not Load Spotify Data";
      const p = document.createElement("p");
      p.textContent = state.spotifyError;
      const actions = document.createElement("div");
      actions.className = "live-actions-row";
      const retry = document.createElement("button");
      retry.className = "btn btn-spotify-solid";
      retry.type = "button";
      retry.textContent = "↻ Try Again";
      retry.addEventListener("click", () => fetchSpotifyDetails(state.spotifyRange, true));
      actions.appendChild(retry);
      card.append(h2, p, actions);
      container.appendChild(card);
      return;
    }

    const data = details || now;
    if (!data) return;

    // 1. Hero Now Playing / Last Played Card
    const hero = document.createElement("div");
    hero.className = "spotify-hero-card";

    const track = data.track;
    if (track && (track.albumArt || track.albumArtSmall)) {
      const bg = document.createElement("div");
      bg.className = "spotify-hero-bg";
      bg.style.backgroundImage = `url("${track.albumArt || track.albumArtSmall}")`;
      hero.appendChild(bg);
    }

    const inner = document.createElement("div");
    inner.className = "spotify-hero-inner";

    const cover = document.createElement("img");
    cover.className = "spotify-hero-cover";
    cover.alt = track ? track.album || track.name : "Spotify";
    cover.src =
      (track && (track.albumArt || track.albumArtSmall)) ||
      `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/profileicon/29.png`;

    const body = document.createElement("div");
    body.className = "spotify-hero-body";

    const kicker = document.createElement("div");
    kicker.className = "spotify-hero-kicker";
    if (data.isPlaying) {
      kicker.innerHTML = `<span class="spotify-eq"><span></span><span></span><span></span></span>`;
      const lbl = document.createElement("span");
      lbl.textContent = state.spotifyDemoMode ? "Now Playing · Demo Preview" : "Now Playing Live";
      kicker.appendChild(lbl);
    } else if (data.isLiveNow) {
      kicker.textContent = "Paused on Spotify";
    } else if (track) {
      const ago = data.playedAt ? ` · ${formatRelativeTime(data.playedAt)}` : "";
      kicker.textContent = `Last Played${ago}`;
    } else {
      kicker.textContent = "Spotify Connected";
    }

    const title = document.createElement("h2");
    title.className = "spotify-hero-title";
    title.textContent = track ? track.name : "Nothing playing right now";

    const sub = document.createElement("div");
    sub.className = "spotify-hero-sub";
    if (track) {
      const artistsStr = Array.isArray(track.artists) ? track.artists.join(", ") : "";
      sub.textContent = track.album ? `${artistsStr} — ${track.album}` : artistsStr;
    } else {
      sub.textContent = "Start playing music on Spotify and it will appear here automatically.";
    }

    body.append(kicker, title, sub);

    if (track && data.isLiveNow && track.durationMs > 0) {
      const progWrap = document.createElement("div");
      progWrap.className = "spotify-progress-wrap spotify-hero-progress";
      const cur = getSpotifyLiveProgressMs(data);
      const dur = Number(track.durationMs);
      const pct = Math.min(100, Math.max(0, (cur / dur) * 100));

      const elap = document.createElement("span");
      elap.id = "spotify-hero-elapsed";
      elap.className = "spotify-time";
      elap.textContent = formatTrackMs(cur);

      const pTrack = document.createElement("div");
      pTrack.className = "spotify-progress-track";
      const pFill = document.createElement("div");
      pFill.id = "spotify-hero-progress-fill";
      pFill.className = "spotify-progress-fill";
      pFill.style.width = `${pct.toFixed(2)}%`;
      pTrack.appendChild(pFill);

      const durEl = document.createElement("span");
      durEl.id = "spotify-hero-duration";
      durEl.className = "spotify-time";
      durEl.textContent = formatTrackMs(dur);

      progWrap.append(elap, pTrack, durEl);
      body.appendChild(progWrap);
    }

    const actions = document.createElement("div");
    actions.className = "spotify-hero-actions";

    const safeTrackUrl = track ? safeExternalUrl(track.url) : "";
    if (safeTrackUrl) {
      const openBtn = document.createElement("a");
      openBtn.className = "btn btn-sm btn-spotify-solid";
      openBtn.href = safeTrackUrl;
      openBtn.target = "_blank";
      openBtn.rel = "noopener";
      openBtn.textContent = "Open Track in Spotify ↗";
      actions.appendChild(openBtn);
    }

    const profileInfo = getSpotifyProfileInfo();
    if (profileInfo) {
      const profBtn = document.createElement("a");
      profBtn.className = "btn btn-sm btn-spotify";
      profBtn.href = profileInfo.url;
      profBtn.target = "_blank";
      profBtn.rel = "noopener";
      profBtn.textContent = profileInfo.displayName
        ? `${profileInfo.displayName}'s Spotify Profile ↗`
        : "Spotify Profile ↗";
      actions.appendChild(profBtn);
    }

    if (state.spotifyDemoMode) {
      const exitBtn = document.createElement("button");
      exitBtn.className = "btn btn-sm btn-ghost";
      exitBtn.type = "button";
      exitBtn.textContent = "Exit Demo Preview";
      exitBtn.addEventListener("click", () => {
        state.spotifyDemoMode = false;
        state.spotifyDetails = null;
        state.spotifyNow = null;
        fetchSpotifyNow(true, false);
        fetchSpotifyDetails(state.spotifyRange, false);
      });
      actions.appendChild(exitBtn);
    } else {
      const refreshBtn = document.createElement("button");
      refreshBtn.className = "btn btn-sm btn-ghost";
      refreshBtn.type = "button";
      refreshBtn.textContent = state.spotifyLoading ? "Refreshing..." : "↻ Refresh Spotify";
      refreshBtn.disabled = state.spotifyLoading;
      refreshBtn.addEventListener("click", () => fetchSpotifyDetails(state.spotifyRange, true));
      actions.appendChild(refreshBtn);
    }

    body.appendChild(actions);
    inner.append(cover, body);
    hero.appendChild(inner);
    container.appendChild(hero);

    // 2. Top Artists Section + Range Switcher (This Week & Last 4 Weeks only)
    const toolbar = document.createElement("div");
    toolbar.className = "spotify-toolbar";

    const headText = document.createElement("div");
    const secTitle = document.createElement("h3");
    secTitle.className = "spotify-section-title";
    secTitle.textContent = "Top Artists";
    const secSub = document.createElement("p");
    secSub.className = "spotify-section-sub";
    const rangeLabels = {
      this_week: "This Week",
      short_term: "Last 4 Weeks",
    };
    secSub.textContent =
      state.spotifyRange === "this_week"
        ? "Most played artists & tracks from the last 7 days"
        : "Most listened artists & tracks over the last 4 weeks";
    headText.append(secTitle, secSub);

    const rangeSeg = document.createElement("div");
    rangeSeg.className = "segmented";
    rangeSeg.setAttribute("role", "group");
    rangeSeg.setAttribute("aria-label", "Spotify time range");

    for (const [key, label] of Object.entries(rangeLabels)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `seg-btn${state.spotifyRange === key ? " active" : ""}`;
      btn.textContent = label;
      btn.addEventListener("click", () => {
        if (state.spotifyRange === key) return;
        state.spotifyRange = key;
        if (state.spotifyDemoMode) {
          renderSpotifyPanel();
        } else {
          fetchSpotifyDetails(key, false);
        }
      });
      rangeSeg.appendChild(btn);
    }

    toolbar.append(headText, rangeSeg);
    container.appendChild(toolbar);

    // If "This Week" is selected and Worker hasn't been updated to aggregate this_week yet,
    // gracefully derive this week's top artists & tracks from recentTracks (last 7 days).
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentTracks = (Array.isArray(data.recentTracks) ? data.recentTracks : []).filter((t) => {
      if (!t.playedAt) return true;
      const ts = Date.parse(t.playedAt);
      return Number.isNaN(ts) || ts >= sevenDaysAgo;
    });

    let topArtists = Array.isArray(data.topArtists) ? data.topArtists : [];
    let topTracks = Array.isArray(data.topTracks) ? data.topTracks : [];

    if (state.spotifyRange === "this_week" && data.range !== "this_week" && !state.spotifyDemoMode) {
      const knownArtists = new Map();
      for (const a of topArtists) {
        if (a.name) knownArtists.set(a.name.toLowerCase(), a);
      }
      const tMap = new Map();
      const aMap = new Map();
      for (const t of recentTracks) {
        const tid = t.id || `${t.name}:${(t.artists || []).join(",")}`;
        if (tMap.has(tid)) {
          tMap.get(tid).playCount += 1;
        } else {
          tMap.set(tid, { ...t, playCount: 1 });
        }
        for (const aName of Array.isArray(t.artists) ? t.artists : []) {
          const key = aName.toLowerCase();
          if (aMap.has(key)) {
            aMap.get(key).playCount += 1;
          } else {
            const known = knownArtists.get(key);
            aMap.set(key, {
              name: aName,
              image: known?.image || t.albumArtSmall || t.albumArt || "",
              genres: known?.genres || [],
              url: known?.url || t.url || "",
              playCount: 1,
            });
          }
        }
      }
      topTracks = Array.from(tMap.values())
        .sort((a, b) => b.playCount - a.playCount)
        .slice(0, 10);
      topArtists = Array.from(aMap.values())
        .sort((a, b) => b.playCount - a.playCount)
        .slice(0, 10);
    }

    if (topArtists.length > 0) {
      const artistsGrid = document.createElement("div");
      artistsGrid.className = "spotify-artists-grid";

      topArtists.forEach((artist, i) => {
        const safeUrl = safeExternalUrl(artist.url);
        const aCard = document.createElement(safeUrl ? "a" : "div");
        aCard.className = "spotify-artist-card";
        if (safeUrl) {
          aCard.href = safeUrl;
          aCard.target = "_blank";
          aCard.rel = "noopener";
        }

        const rank = document.createElement("span");
        rank.className = "spotify-artist-rank";
        rank.textContent = `#${i + 1}`;

        const img = document.createElement("img");
        img.className = "spotify-artist-img";
        img.loading = "lazy";
        img.alt = artist.name;
        img.src = artist.image || `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/profileicon/29.png`;

        const nameEl = document.createElement("div");
        nameEl.className = "spotify-artist-name";
        nameEl.textContent = artist.name;

        const genresEl = document.createElement("div");
        genresEl.className = "spotify-artist-genres";
        if (state.spotifyRange === "this_week" && artist.playCount) {
          genresEl.textContent = `${artist.playCount} play${artist.playCount === 1 ? "" : "s"} this week`;
        } else {
          genresEl.textContent = Array.isArray(artist.genres) && artist.genres.length
            ? artist.genres.join(" · ")
            : "Artist";
        }

        aCard.append(rank, img, nameEl, genresEl);
        artistsGrid.appendChild(aCard);
      });
      container.appendChild(artistsGrid);
    } else {
      const emptyA = document.createElement("div");
      emptyA.className = "state-box";
      emptyA.textContent = "No top artist stats available for this time range yet.";
      container.appendChild(emptyA);
    }

    // 3. Two-Column Lists: Top Tracks & Recently Played
    const twoCol = document.createElement("div");
    twoCol.className = "spotify-two-col";

    const topTracksCard = document.createElement("div");
    topTracksCard.className = "spotify-list-card";
    const ttHead = document.createElement("div");
    ttHead.className = "spotify-list-head";
    const ttTitle = document.createElement("h3");
    ttTitle.className = "spotify-section-title";
    ttTitle.textContent = "Top Tracks";
    const ttSub = document.createElement("span");
    ttSub.className = "spotify-section-sub";
    ttSub.textContent = rangeLabels[state.spotifyRange] || "";
    ttHead.append(ttTitle, ttSub);
    topTracksCard.appendChild(ttHead);

    const ttList = document.createElement("div");
    ttList.className = "spotify-track-list";
    if (topTracks.length > 0) {
      topTracks.forEach((t, idx) => {
        const rightLbl =
          state.spotifyRange === "this_week" && t.playCount
            ? `${t.playCount} play${t.playCount === 1 ? "" : "s"}`
            : formatTrackMs(t.durationMs);
        ttList.appendChild(buildSpotifyTrackRow(t, String(idx + 1), rightLbl));
      });
    } else {
      const p = document.createElement("p");
      p.className = "spotify-section-sub";
      p.textContent = "No top tracks available for this range yet.";
      ttList.appendChild(p);
    }
    topTracksCard.appendChild(ttList);

    const recentCard = document.createElement("div");
    recentCard.className = "spotify-list-card";
    const rcHead = document.createElement("div");
    rcHead.className = "spotify-list-head";
    const rcTitle = document.createElement("h3");
    rcTitle.className = "spotify-section-title";
    rcTitle.textContent = "Recently Played";
    const rcSub = document.createElement("span");
    rcSub.className = "spotify-section-sub";
    rcSub.textContent = recentTracks.length ? `This week · ${recentTracks.length} plays` : "";
    rcHead.append(rcTitle, rcSub);
    recentCard.appendChild(rcHead);

    const rcList = document.createElement("div");
    rcList.className = "spotify-track-list";
    if (recentTracks.length > 0) {
      recentTracks.forEach((t, idx) => {
        rcList.appendChild(
          buildSpotifyTrackRow(t, String(idx + 1), t.playedAt ? formatRelativeTime(t.playedAt) : formatTrackMs(t.durationMs))
        );
      });
    } else {
      const p = document.createElement("p");
      p.className = "spotify-section-sub";
      p.textContent = "No recently played tracks yet.";
      rcList.appendChild(p);
    }
    recentCard.appendChild(rcList);

    twoCol.append(topTracksCard, recentCard);
    container.appendChild(twoCol);
  }

  // --- Compact URL Share Codec (#s=...) ---
  function encodeShareHash(data) {
    const ids = [...new Set((data.skinIds || []).map(Number).filter(Number.isFinite))].sort((a, b) => a - b);
    const deltas = [];
    let prev = 0;
    for (const id of ids) {
      deltas.push((id - prev).toString(36));
      prev = id;
    }
    const payload = {
      n: data.summoner || "Summoner",
      i: data.profileIconId || 29,
      d: deltas.join("."),
    };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeShareHash(hashStr) {
    try {
      let b64 = hashStr.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const payload = JSON.parse(new TextDecoder().decode(bytes));
      const skinIds = [];
      if (payload.d) {
        let acc = 0;
        for (const part of payload.d.split(".")) {
          if (!part) continue;
          acc += parseInt(part, 36);
          if (Number.isFinite(acc)) skinIds.push(acc);
        }
      }
      return {
        summoner: payload.n || "Shared Summoner",
        profileIconId: Number(payload.i) || 29,
        syncedAt: null,
        skinIds,
        matches: [],
        ranked: {},
        mastery: {},
        isDemo: false,
      };
    } catch {
      return null;
    }
  }

  function getShareHashFromUrl() {
    const hash = window.location.hash || "";
    if (!hash.startsWith("#s=")) return null;
    return decodeShareHash(hash.slice(3));
  }

  async function loadLocalSkinData() {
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

  async function fetchDDragonCatalog() {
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
      const nonBaseSkins = (champ.skins || []).filter((s) => Number(s.num) !== 0);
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

  async function fetchCDragonRarities() {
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
      renderSkins();
    } catch {}
  }

  function getLoadingImgUrl(champId, skinNum) {
    return `${DDRAGON_BASE}/cdn/img/champion/loading/${champId}_${skinNum}.jpg`;
  }
  function getSplashImgUrl(champId, skinNum) {
    return `${DDRAGON_BASE}/cdn/img/champion/splash/${champId}_${skinNum}.jpg`;
  }
  function getChampIconUrl(champId) {
    return `${DDRAGON_BASE}/cdn/${state.patch}/img/champion/${champId}.png`;
  }
  function getItemImgUrl(itemId) {
    return `${DDRAGON_BASE}/cdn/${state.patch}/img/item/${itemId}.png`;
  }

  function attachFiddleFallback(imgEl, kind, champId, skinNum) {
    imgEl.onerror = () => {
      if (champId === "Fiddlesticks" && !imgEl.dataset.fallbackTried) {
        imgEl.dataset.fallbackTried = "1";
        imgEl.src = `${DDRAGON_BASE}/cdn/img/champion/${kind}/FiddleSticks_${skinNum}.jpg`;
      }
    };
  }

  function renderRankCard(rankObj, iconEl, fallbackEl, tierEl, subEl, barEl, barFillEl) {
    if (!rankObj || !rankObj.tier) {
      iconEl.classList.add("hidden");
      fallbackEl.classList.remove("hidden");
      fallbackEl.textContent = "—";
      tierEl.textContent = "Unranked";
      subEl.textContent = "No ranked games";
      barEl.classList.add("hidden");
      return;
    }

    const tierLower = rankObj.tier.toLowerCase();
    const tierNice = formatTierLabel(rankObj.tier);
    const highTier = ["master", "grandmaster", "challenger"].includes(tierLower);
    const divStr = !highTier && rankObj.division ? ` ${rankObj.division}` : "";

    tierEl.textContent = `${tierNice}${divStr} · ${rankObj.lp} LP`;

    const wins = Number(rankObj.wins) || 0;
    const losses = Number(rankObj.losses) || 0;
    const total = wins + losses;
    const wr = total > 0 ? Math.round((wins / total) * 100) : 0;
    subEl.textContent = total > 0 ? `${wins}W ${losses}L · ${wr}% WR` : "Placements";

    if (total > 0) {
      barEl.classList.remove("hidden");
      barFillEl.style.width = `${wr}%`;
    } else {
      barEl.classList.add("hidden");
    }

    iconEl.src = `${CDRAGON_RANK_CREST_BASE}/${tierLower}.svg`;
    iconEl.classList.remove("hidden");
    fallbackEl.classList.add("hidden");
    iconEl.onerror = () => {
      iconEl.classList.add("hidden");
      fallbackEl.classList.remove("hidden");
      fallbackEl.textContent = tierNice.slice(0, 1);
    };
  }

  function renderHeaderAndOverview() {
    const data = state.userData;
    const ownedSet = new Set((data.skinIds || []).map(Number));

    let matchedSkins = 0;
    let champsWithSkins = 0;
    for (const champ of state.championsById.values()) {
      const count = champ.skins.filter((s) => ownedSet.has(s.id)).length;
      if (count > 0) {
        champsWithSkins++;
        matchedSkins += count;
      }
    }

    els.summonerName.textContent = data.summoner || "Summoner";
    const iconId = data.profileIconId || 29;
    els.summonerIcon.src = `${DDRAGON_BASE}/cdn/${state.patch}/img/profileicon/${iconId}.png`;
    els.summonerIcon.onerror = () => {
      els.summonerIcon.src = `${DDRAGON_BASE}/cdn/${state.patch}/img/profileicon/29.png`;
    };

    if (data.summonerLevel) {
      els.summonerLevel.textContent = `Lv. ${data.summonerLevel}`;
      els.summonerLevel.classList.remove("hidden");
    } else {
      els.summonerLevel.classList.add("hidden");
    }

    if (data.region) {
      els.regionBadge.textContent = data.region;
      els.regionBadge.classList.remove("hidden");
    } else {
      els.regionBadge.classList.add("hidden");
    }

    const ageStr = formatAccountAge(data.accountCreatedAt);
    if (ageStr) {
      els.accountAge.textContent = ageStr;
      els.accountAge.classList.remove("hidden");
    } else {
      els.accountAge.classList.add("hidden");
    }

    if (state.isLiveHydrated && data.liveFetchedAt) {
      els.syncMeta.textContent = `Live Riot data (${formatRelativeTime(data.liveFetchedAt)})`;
    } else if (data.syncedAt) {
      const d = new Date(data.syncedAt);
      els.syncMeta.textContent = `Skins synced ${formatRelativeTime(data.syncedAt)} (${d.toLocaleDateString()})`;
    } else if (state.fromShareLink) {
      els.syncMeta.textContent = "Loaded from shareable link";
    } else {
      els.syncMeta.textContent = "Run sync-and-publish.bat with League Client open to update";
    }

    updateLiveIndicators();

    renderRankCard(
      data.ranked?.solo,
      els.rankSoloIcon,
      els.rankSoloFallback,
      els.rankSoloTier,
      els.rankSoloSub,
      els.rankSoloBar,
      els.rankSoloBarFill
    );
    renderRankCard(
      data.ranked?.flex,
      els.rankFlexIcon,
      els.rankFlexFallback,
      els.rankFlexTier,
      els.rankFlexSub,
      els.rankFlexBar,
      els.rankFlexBarFill
    );

    els.statSkins.textContent = matchedSkins.toLocaleString();
    const pct =
      state.totalCatalogSkins > 0
        ? ((matchedSkins / state.totalCatalogSkins) * 100).toFixed(1)
        : "0.0";
    els.statCollectionSub.textContent = `${champsWithSkins} / ${state.championsById.size} champions · ${pct}% of catalog`;
    els.tabSkinsCount.textContent = matchedSkins.toLocaleString();

    const matches = Array.isArray(data.matches) ? data.matches : [];
    els.tabMatchesCount.textContent = String(matches.length);
    els.formPills.innerHTML = "";
    if (matches.length > 0) {
      const wins = matches.filter((m) => m.win).length;
      const losses = matches.length - wins;
      const wr = Math.round((wins / matches.length) * 100);
      els.formSummary.textContent = `${wins}W ${losses}L (${wr}%) — Last ${matches.length}`;
      matches.slice(0, 10).forEach((m) => {
        const pill = document.createElement("span");
        pill.className = `form-pill ${m.win ? "win" : "loss"}`;
        pill.textContent = m.win ? "W" : "L";
        els.formPills.appendChild(pill);
      });
    } else {
      els.formSummary.textContent = "No recent matches";
    }

    els.footerPatch.textContent = state.patch ? `Patch ${state.patch}.` : "";
    els.demoBanner.classList.toggle("hidden", !data.isDemo || state.fromShareLink);
    els.sharedBanner.classList.toggle("hidden", !state.fromShareLink);
  }

  function enrichSkin(champ, skin, ownedSet) {
    const meta = state.rarityMap.get(skin.id) || {
      rarityKey: "standard",
      rarityLabel: "Standard",
      isLegacy: false,
    };
    return {
      ...skin,
      champKey: champ.key,
      champId: champ.id,
      champName: champ.name,
      owned: ownedSet.has(skin.id),
      rarityKey: meta.rarityKey,
      rarityLabel: meta.rarityLabel,
      isLegacy: meta.isLegacy,
    };
  }

  function createSkinCard(skin, flatIndex, showChampLabel) {
    const card = document.createElement("article");
    card.className = `skin-card${skin.owned ? "" : " unowned"}`;
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `${skin.name} (${skin.champName})`);

    const img = document.createElement("img");
    img.loading = "lazy";
    img.alt = skin.name;
    img.src = getLoadingImgUrl(skin.champId, skin.num);
    attachFiddleFallback(img, "loading", skin.champId, skin.num);
    card.appendChild(img);

    if (!skin.owned) {
      const tag = document.createElement("span");
      tag.className = "unowned-pill";
      tag.textContent = "Unowned";
      card.appendChild(tag);
    } else if (skin.isLegacy) {
      const leg = document.createElement("span");
      leg.className = "legacy-dot";
      leg.textContent = "Legacy";
      card.appendChild(leg);
    }

    if (skin.rarityKey !== "standard") {
      const pill = document.createElement("span");
      pill.className = `rarity-pill rarity-${skin.rarityKey}`;
      pill.textContent = skin.rarityLabel;
      card.appendChild(pill);
    }

    const overlay = document.createElement("div");
    overlay.className = "skin-overlay";
    if (showChampLabel) {
      const champTag = document.createElement("div");
      champTag.className = "skin-champ-tag";
      champTag.textContent = skin.champName;
      overlay.appendChild(champTag);
    }
    const title = document.createElement("div");
    title.className = "skin-name";
    title.textContent = skin.name;
    overlay.appendChild(title);
    card.appendChild(overlay);

    const open = () => openModal(flatIndex);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    });

    return card;
  }

  function renderChampionSpotlight(champ, ownedSet) {
    els.champSpotlight.classList.remove("hidden");
    els.skinsControls.classList.add("hidden");

    els.spotlightBg.style.backgroundImage = `url("${getSplashImgUrl(champ.id, 0)}")`;
    els.spotlightIcon.src = getChampIconUrl(champ.id);
    els.spotlightIcon.alt = champ.name;
    els.spotlightName.textContent = champ.name;
    els.spotlightTitle.textContent = champ.title;

    const allSkins = champ.skins.map((s) => enrichSkin(champ, s, ownedSet));
    const ownedSkins = allSkins.filter((s) => s.owned);
    const displaySkins = state.showUnownedInSpotlight ? allSkins : ownedSkins;

    els.spotlightBadges.innerHTML = "";
    const skinsPill = document.createElement("span");
    skinsPill.className = "meta-pill";
    skinsPill.textContent = `${ownedSkins.length} / ${allSkins.length} skins owned`;
    els.spotlightBadges.appendChild(skinsPill);

    const mastery = getChampionMastery(champ.key);
    if (mastery && mastery.points > 0) {
      const mPill = document.createElement("span");
      mPill.className = "meta-pill mastery";
      mPill.textContent = `Mastery ${mastery.level} · ${formatMasteryPoints(mastery.points)} pts`;
      els.spotlightBadges.appendChild(mPill);
    }

    state.renderedSkinsFlat = displaySkins;
    els.resultsInfo.textContent = state.showUnownedInSpotlight
      ? `Showing all ${displaySkins.length} skins for ${champ.name} (${ownedSkins.length} owned)`
      : `Showing ${ownedSkins.length} owned skin${ownedSkins.length === 1 ? "" : "s"} for ${champ.name}`;

    els.content.innerHTML = "";
    if (displaySkins.length === 0) {
      els.emptyStateMsg.textContent = `No owned skins for ${champ.name} yet. Toggle "Show unowned skins" above to browse all ${allSkins.length} skins.`;
      els.emptyState.classList.remove("hidden");
      return;
    }

    els.emptyState.classList.add("hidden");
    const grid = document.createElement("div");
    grid.className = "skins-grid";
    displaySkins.forEach((skin, idx) => {
      grid.appendChild(createSkinCard(skin, idx, false));
    });
    els.content.appendChild(grid);
  }

  function renderSkins() {
    if (!state.userData || state.championsById.size === 0) return;
    const ownedSet = new Set((state.userData.skinIds || []).map(Number));

    if (state.activeChamp) {
      renderChampionSpotlight(state.activeChamp, ownedSet);
      return;
    }

    els.champSpotlight.classList.add("hidden");
    els.skinsControls.classList.remove("hidden");

    const query = state.search.trim().toLowerCase();
    const rarity = state.rarityFilter;

    const filteredGroups = [];
    for (const champ of state.championsById.values()) {
      const champMatches = query && champ.name.toLowerCase().includes(query);
      const ownedSkins = [];
      for (const s of champ.skins) {
        if (!ownedSet.has(s.id)) continue;
        const enriched = enrichSkin(champ, s, ownedSet);
        if (rarity !== "all" && enriched.rarityKey !== rarity) continue;
        if (query && !champMatches && !enriched.name.toLowerCase().includes(query)) continue;
        ownedSkins.push(enriched);
      }

      if (ownedSkins.length > 0) {
        const mastery = getChampionMastery(champ.key);
        filteredGroups.push({
          champ,
          ownedSkins,
          totalChampSkins: champ.skins.length,
          mastery,
          masteryPoints: mastery ? mastery.points : 0,
        });
      }
    }

    filteredGroups.sort((a, b) => {
      if (state.sortBy === "count-desc") {
        return b.ownedSkins.length - a.ownedSkins.length || a.champ.name.localeCompare(b.champ.name);
      }
      if (state.sortBy === "count-asc") {
        return a.ownedSkins.length - b.ownedSkins.length || a.champ.name.localeCompare(b.champ.name);
      }
      if (state.sortBy === "mastery-desc") {
        return b.masteryPoints - a.masteryPoints || b.ownedSkins.length - a.ownedSkins.length;
      }
      return a.champ.name.localeCompare(b.champ.name);
    });

    const flatSkins = [];
    for (const g of filteredGroups) {
      for (const s of g.ownedSkins) flatSkins.push(s);
    }
    state.renderedSkinsFlat = flatSkins;

    els.resultsInfo.textContent = `Showing ${flatSkins.length} skin${
      flatSkins.length === 1 ? "" : "s"
    } across ${filteredGroups.length} champion${filteredGroups.length === 1 ? "" : "s"} — click any champion to open /lolskin/<champion>`;

    els.content.innerHTML = "";
    els.emptyStateMsg.textContent = "No skins match your current filters.";
    els.emptyState.classList.toggle("hidden", flatSkins.length > 0);
    if (flatSkins.length === 0) return;

    const frag = document.createDocumentFragment();

    if (state.viewMode === "gallery") {
      const grid = document.createElement("div");
      grid.className = "skins-grid";
      flatSkins.forEach((skin, idx) => {
        grid.appendChild(createSkinCard(skin, idx, true));
      });
      frag.appendChild(grid);
    } else {
      let runningIdx = 0;
      for (const g of filteredGroups) {
        const section = document.createElement("section");
        section.className = "champion-section";

        const header = document.createElement("div");
        header.className = "champion-header";

        const link = document.createElement("a");
        link.className = "champion-title-link";
        link.href = buildChampionUrl(g.champ);
        link.addEventListener("click", (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          setActiveChampion(g.champ, "push");
        });

        const icon = document.createElement("img");
        icon.className = "champion-icon";
        icon.loading = "lazy";
        icon.alt = g.champ.name;
        icon.src = getChampIconUrl(g.champ.id);
        link.appendChild(icon);

        const textWrap = document.createElement("div");
        const h2 = document.createElement("h2");
        h2.className = "champion-name";
        h2.textContent = g.champ.name;
        const arrow = document.createElement("span");
        arrow.className = "champ-link-arrow";
        arrow.textContent = "↗";
        h2.appendChild(arrow);

        const sub = document.createElement("div");
        sub.className = "champion-subtitle";
        sub.textContent = g.champ.title;
        textWrap.appendChild(h2);
        textWrap.appendChild(sub);
        link.appendChild(textWrap);

        const right = document.createElement("div");
        right.className = "champion-header-right";

        if (g.mastery && g.mastery.points > 0) {
          const mChip = document.createElement("span");
          mChip.className = "mastery-chip";
          mChip.textContent = `M${g.mastery.level} · ${formatMasteryPoints(g.mastery.points)}`;
          right.appendChild(mChip);
        }

        const badge = document.createElement("div");
        badge.className = "champion-count";
        badge.textContent = `${g.ownedSkins.length} / ${g.totalChampSkins} skins`;
        right.appendChild(badge);

        header.appendChild(link);
        header.appendChild(right);
        section.appendChild(header);

        const grid = document.createElement("div");
        grid.className = "skins-grid";
        for (const skin of g.ownedSkins) {
          grid.appendChild(createSkinCard(skin, runningIdx++, false));
        }
        section.appendChild(grid);
        frag.appendChild(section);
      }
    }

    els.content.appendChild(frag);
  }

  function renderMatches() {
    const allMatches = Array.isArray(state.userData?.matches) ? state.userData.matches : [];
    const filtered = allMatches.filter((m) => {
      if (state.matchFilter === "ranked") return m.queueId === 420 || m.queueId === 440;
      if (state.matchFilter === "wins") return Boolean(m.win);
      return true;
    });

    els.matchesList.innerHTML = "";
    els.matchesEmpty.classList.toggle("hidden", filtered.length > 0);
    if (filtered.length === 0) return;

    const wins = filtered.filter((m) => m.win).length;
    const wr = Math.round((wins / filtered.length) * 100);
    const liveNote = state.isLiveHydrated ? " · Live Riot API" : "";
    els.matchesSummaryLine.textContent = `${wins}W ${filtered.length - wins}L (${wr}% WR) across ${filtered.length} game${filtered.length === 1 ? "" : "s"}${liveNote} — click any champion to open their skins.`;

    const frag = document.createDocumentFragment();
    for (const m of filtered) {
      const champ = state.championsById.get(Number(m.championId));
      const row = document.createElement("article");
      row.className = `match-row ${m.win ? "win" : "loss"}`;

      const colMeta = document.createElement("div");
      const queue = document.createElement("div");
      queue.className = "match-queue";
      queue.textContent = QUEUE_LABELS[m.queueId] || m.gameMode || "Match";
      const result = document.createElement("div");
      result.className = "match-result";
      result.textContent = m.win ? "Victory" : "Defeat";
      const time = document.createElement("div");
      time.className = "match-time";
      time.textContent = `${formatDuration(m.duration)} · ${formatRelativeTime(m.playedAt)}`;
      colMeta.append(queue, result, time);

      const colChamp = document.createElement("a");
      colChamp.className = "match-champ";
      if (champ) {
        colChamp.href = buildChampionUrl(champ);
        colChamp.addEventListener("click", (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          setActiveChampion(champ, "push");
        });
      }
      const cImg = document.createElement("img");
      cImg.loading = "lazy";
      cImg.alt = champ ? champ.name : "Champion";
      cImg.src = champ
        ? getChampIconUrl(champ.id)
        : `${DDRAGON_BASE}/cdn/${state.patch}/img/profileicon/29.png`;
      const cInfo = document.createElement("div");
      const cName = document.createElement("div");
      cName.className = "match-champ-name";
      cName.textContent = champ ? champ.name : `Champion #${m.championId}`;
      const cHint = document.createElement("div");
      cHint.className = "match-champ-hint";
      cHint.textContent = champ ? "View skins ↗" : "";
      cInfo.append(cName, cHint);
      colChamp.append(cImg, cInfo);

      const colStats = document.createElement("div");
      const kda = document.createElement("div");
      kda.className = "match-kda";
      kda.innerHTML = `${m.kills} / <span class="deaths">${m.deaths}</span> / ${m.assists}`;
      const ratio =
        m.deaths === 0 ? "Perfect" : `${((m.kills + m.assists) / m.deaths).toFixed(2)}:1`;
      const mins = Math.max(1, (Number(m.duration) || 60) / 60);
      const csMin = ((Number(m.cs) || 0) / mins).toFixed(1);
      const kdaSub = document.createElement("div");
      kdaSub.className = "match-kda-sub";
      kdaSub.textContent = `${ratio} KDA · ${m.cs || 0} CS (${csMin}/m)`;
      colStats.append(kda, kdaSub);

      const colItems = document.createElement("div");
      colItems.className = "match-items";
      const items = Array.isArray(m.items) ? m.items.slice(0, 6) : [];
      for (let i = 0; i < 6; i++) {
        const itemId = Number(items[i]) || 0;
        const slot = document.createElement("div");
        slot.className = "item-slot";
        if (itemId > 0) {
          const img = document.createElement("img");
          img.loading = "lazy";
          img.alt = "";
          img.src = getItemImgUrl(itemId);
          img.onerror = () => img.remove();
          slot.appendChild(img);
        }
        colItems.appendChild(slot);
      }

      row.append(colMeta, colChamp, colStats, colItems);
      frag.appendChild(row);
    }

    els.matchesList.appendChild(frag);
  }

  function renderAll() {
    renderHeaderAndOverview();
    renderSpotifyBar();
    renderSkins();
    renderMatches();
    if (state.activeTab === "live") renderLivePanel();
    if (state.activeTab === "spotify") renderSpotifyPanel();
    updateDocumentTitle();
  }

  // --- Modal Lightbox ---
  function openModal(index) {
    if (index < 0 || index >= state.renderedSkinsFlat.length) return;
    state.modalIndex = index;
    const skin = state.renderedSkinsFlat[index];

    els.modalImg.dataset.fallbackTried = "";
    els.modalImg.src = getSplashImgUrl(skin.champId, skin.num);
    els.modalImg.alt = skin.name;
    attachFiddleFallback(els.modalImg, "splash", skin.champId, skin.num);

    els.modalChamp.textContent = skin.champName;
    els.modalTitle.textContent = skin.name;

    els.modalBadges.innerHTML = "";
    const rarityBadge = document.createElement("span");
    rarityBadge.className = `modal-badge rarity-${skin.rarityKey}`;
    rarityBadge.textContent = skin.rarityLabel;
    els.modalBadges.appendChild(rarityBadge);

    if (!skin.owned) {
      const unownedBadge = document.createElement("span");
      unownedBadge.className = "modal-badge";
      unownedBadge.style.color = "var(--text-muted)";
      unownedBadge.textContent = "Unowned";
      els.modalBadges.appendChild(unownedBadge);
    } else if (skin.isLegacy) {
      const legacyBadge = document.createElement("span");
      legacyBadge.className = "modal-badge";
      legacyBadge.style.color = "var(--gold)";
      legacyBadge.textContent = "Legacy";
      els.modalBadges.appendChild(legacyBadge);
    }

    els.modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    els.modal.classList.add("hidden");
    document.body.style.overflow = "";
    state.modalIndex = -1;
  }

  function stepModal(delta) {
    if (state.modalIndex < 0 || state.renderedSkinsFlat.length === 0) return;
    const len = state.renderedSkinsFlat.length;
    openModal((state.modalIndex + delta + len) % len);
  }

  function applyRouteFromUrl(historyMode = "replace") {
    const route = getRouteFromLocation();
    if (route.tab === "live" || route.tab === "matches" || route.tab === "spotify") {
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
        showToast(`Champion "${route.champSlug}" not found — showing all skins.`);
        if (window.location.protocol !== "file:") {
          history.replaceState(null, "", buildViewUrl("skins"));
        }
      }
      return;
    }
    state.activeChamp = null;
    setActiveTab("skins", "none");
  }

  // --- Events ---
  els.tabSkins.addEventListener("click", () => {
    state.activeChamp = null;
    setActiveTab("skins", "push");
    renderSkins();
  });
  els.tabMatches.addEventListener("click", () => setActiveTab("matches", "push"));
  els.tabLive.addEventListener("click", () => setActiveTab("live", "push"));
  els.tabSpotify.addEventListener("click", () => setActiveTab("spotify", "push"));
  els.spotifyBarOpenTab.addEventListener("click", () => setActiveTab("spotify", "push"));
  els.spotifyBarTrack.addEventListener("click", (e) => {
    const href = els.spotifyBarTrack.getAttribute("href");
    if (!href || href === "#") {
      e.preventDefault();
      setActiveTab("spotify", "push");
    }
  });

  els.recentFormCard.addEventListener("click", () => setActiveTab("matches", "push"));
  els.recentFormCard.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setActiveTab("matches", "push");
    }
  });

  els.refreshLiveBtn.addEventListener("click", async () => {
    els.refreshLiveBtn.disabled = true;
    const jobs = [fetchLiveProfile(true), fetchLiveGameStatus(true)];
    if (!state.spotifyDemoMode) {
      jobs.push(
        state.activeTab === "spotify"
          ? fetchSpotifyDetails(state.spotifyRange, true)
          : fetchSpotifyNow(true, true)
      );
    }
    await Promise.all(jobs);
    els.refreshLiveBtn.disabled = false;
  });

  els.spotlightBack.addEventListener("click", () => setActiveChampion(null, "push"));

  els.spotlightCopy.addEventListener("click", async () => {
    if (!state.activeChamp) return;
    const url = buildChampionUrl(state.activeChamp);
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied link for ${state.activeChamp.name}!`);
    } catch {
      showToast(url);
    }
  });

  els.toggleUnowned.addEventListener("change", (e) => {
    state.showUnownedInSpotlight = e.target.checked;
    renderSkins();
  });

  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderSkins();
  });

  els.rarityFilter.addEventListener("change", (e) => {
    state.rarityFilter = e.target.value;
    renderSkins();
  });

  els.sortSelect.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderSkins();
  });

  els.viewGrouped.addEventListener("click", () => {
    state.viewMode = "grouped";
    els.viewGrouped.classList.add("active");
    els.viewGallery.classList.remove("active");
    renderSkins();
  });

  els.viewGallery.addEventListener("click", () => {
    state.viewMode = "gallery";
    els.viewGallery.classList.add("active");
    els.viewGrouped.classList.remove("active");
    renderSkins();
  });

  els.matchFilters.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-mfilter]");
    if (!btn) return;
    state.matchFilter = btn.dataset.mfilter;
    els.matchFilters.querySelectorAll("button").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    renderMatches();
  });

  els.shareBtn.addEventListener("click", async () => {
    if (!state.userData || !state.userData.skinIds?.length) {
      showToast("No skins to share yet.");
      return;
    }
    const encoded = encodeShareHash(state.userData);
    const url = `${buildViewUrl("skins")}#s=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Share link copied to clipboard!");
    } catch {
      window.location.hash = `s=${encoded}`;
      showToast("Share link added to address bar — copy the URL!");
    }
  });

  els.importFile.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.skinIds)) {
        throw new Error("Invalid file: missing skinIds array.");
      }
      state.userData = { ...parsed, isDemo: false };
      state.fromShareLink = false;
      state.activeChamp = null;
      if (window.location.protocol !== "file:") {
        history.replaceState(null, "", buildViewUrl("skins"));
      }
      renderAll();
      showToast(`Loaded ${parsed.skinIds.length} skins for ${parsed.summoner || "Summoner"}!`);
    } catch (err) {
      showToast(err.message || "Could not parse JSON file.");
    } finally {
      e.target.value = "";
    }
  });

  els.resetSharedBtn.addEventListener("click", async () => {
    history.replaceState(null, "", buildViewUrl("skins"));
    state.userData = await loadLocalSkinData();
    state.activeChamp = null;
    renderAll();
  });

  els.modalBackdrop.addEventListener("click", closeModal);
  els.modalClose.addEventListener("click", closeModal);
  els.modalPrev.addEventListener("click", () => stepModal(-1));
  els.modalNext.addEventListener("click", () => stepModal(1));

  document.addEventListener("keydown", (e) => {
    if (state.modalIndex < 0) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft") stepModal(-1);
    if (e.key === "ArrowRight") stepModal(1);
  });

  window.addEventListener("popstate", () => {
    applyRouteFromUrl("none");
    renderSkins();
    updateDocumentTitle();
  });

  window.addEventListener("hashchange", async () => {
    if (window.location.hash.startsWith("#s=")) {
      state.userData = await loadLocalSkinData();
      state.activeChamp = null;
      renderAll();
    } else {
      applyRouteFromUrl("none");
      renderSkins();
    }
  });

  // --- Init ---
  async function init() {
    state.liveApiUrl = resolveLiveApiUrl();

    try {
      const [userData] = await Promise.all([loadLocalSkinData(), fetchDDragonCatalog()]);
      state.userData = userData;
      els.loadingState.classList.add("hidden");
      applyRouteFromUrl("replace");
      renderAll();

      // Background enrichments: skin rarities + real-time Worker data (ELO, matches, active game, Spotify)
      fetchCDragonRarities();
      if (state.liveApiUrl) {
        fetchLiveProfile(false);
        fetchLiveGameStatus(true);
        fetchSpotifyNow(true, false);
        startSpotifyPolling();
      } else {
        renderSpotifyBar();
      }
    } catch (err) {
      els.loadingState.classList.add("hidden");
      els.errorState.textContent = `Failed to load League catalog: ${err.message}`;
      els.errorState.classList.remove("hidden");
    }
  }

  init();
})();
