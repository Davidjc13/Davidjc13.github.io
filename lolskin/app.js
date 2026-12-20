(() => {
  "use strict";

  const DDRAGON_BASE = "https://ddragon.leagueoflegends.com";
  const CDRAGON_SKINS_URL =
    "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/skins.json";
  const CDRAGON_RANK_CREST_BASE =
    "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests";

  // Anchor relative asset paths to where app.js lives so /lolskin/<champion> URL rewrites never break fetches
  const APP_BASE = document.currentScript
    ? new URL("./", document.currentScript.src)
    : new URL("./", window.location.href);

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
    championsById: new Map(), // numeric champion key -> champion object
    championBySlug: new Map(), // normalized slug -> champion object
    totalCatalogSkins: 0,
    rarityMap: new Map(), // numeric skinId -> { rarityKey, rarityLabel, isLegacy }
    userData: null,
    fromShareLink: false,
    activeTab: "skins", // "skins" | "matches"
    activeChamp: null, // champion object when on /lolskin/<champion>
    showUnownedInSpotlight: false,
    viewMode: "grouped", // "grouped" | "gallery"
    search: "",
    rarityFilter: "all",
    sortBy: "count-desc",
    matchFilter: "all", // "all" | "ranked" | "wins"
    renderedSkinsFlat: [],
    modalIndex: -1,
  };

  const els = {
    summonerIcon: document.getElementById("summoner-icon"),
    summonerLevel: document.getElementById("summoner-level"),
    summonerName: document.getElementById("summoner-name"),
    regionBadge: document.getElementById("region-badge"),
    accountAge: document.getElementById("account-age"),
    syncMeta: document.getElementById("sync-meta"),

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
    tabSkinsCount: document.getElementById("tab-skins-count"),
    tabMatchesCount: document.getElementById("tab-matches-count"),
    panelSkins: document.getElementById("panel-skins"),
    panelMatches: document.getElementById("panel-matches"),

    demoBanner: document.getElementById("demo-banner"),
    sharedBanner: document.getElementById("shared-banner"),
    resetSharedBtn: document.getElementById("reset-shared-btn"),
    shareBtn: document.getElementById("share-btn"),
    importFile: document.getElementById("import-file"),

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
      case "kExalted":
        return { key: "exalted", label: "Exalted" };
      case "kTranscendent":
        return { key: "exalted", label: "Transcendent" };
      case "kUltimate":
        return { key: "ultimate", label: "Ultimate" };
      case "kMythic":
        return { key: "mythic", label: "Mythic" };
      case "kLegendary":
        return { key: "legendary", label: "Legendary" };
      case "kEpic":
        return { key: "epic", label: "Epic" };
      default:
        return { key: "standard", label: "Standard" };
    }
  }

  function formatAccountAge(isoStr) {
    if (!isoStr) return "";
    const created = new Date(isoStr);
    if (Number.isNaN(created.getTime())) return "";
    const now = new Date();
    let years = now.getFullYear() - created.getFullYear();
    const mDiff = now.getMonth() - created.getMonth();
    if (mDiff < 0 || (mDiff === 0 && now.getDate() < created.getDate())) {
      years--;
    }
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
    const s = Number(seconds) || 0;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}m ${String(rem).padStart(2, "0")}s`;
  }

  function formatMasteryPoints(pts) {
    if (pts >= 1000000) return `${(pts / 1000000).toFixed(2)}M`;
    if (pts >= 1000) return `${(pts / 1000).toFixed(1)}k`;
    return String(pts);
  }

  function getChampionMastery(champKey) {
    const raw = state.userData?.mastery?.[String(champKey)];
    if (!Array.isArray(raw) || raw.length < 2) return null;
    return { level: Number(raw[0]) || 0, points: Number(raw[1]) || 0 };
  }

  // --- URL Routing (/lolskin/<champion>, ?champ=<champion>, #champ=<champion>) ---
  function getChampSlugFromLocation() {
    const params = new URLSearchParams(window.location.search);
    const qChamp = params.get("champ") || params.get("champion");
    if (qChamp) return qChamp;

    const hash = window.location.hash || "";
    if (hash.startsWith("#champ=")) {
      return decodeURIComponent(hash.slice(7));
    }

    const basePath = APP_BASE.pathname.replace(/\/+$/, "");
    const currPath = window.location.pathname.replace(/\/+$/, "");
    if (basePath && currPath.toLowerCase().startsWith(basePath.toLowerCase() + "/")) {
      const rest = currPath.slice(basePath.length + 1);
      if (rest && rest.toLowerCase() !== "index.html" && !rest.includes("/")) {
        return decodeURIComponent(rest);
      }
    }
    return null;
  }

  function buildChampionUrl(champ) {
    const slug = canonicalChampSlug(champ);
    if (window.location.protocol === "file:") {
      return `${APP_BASE.href}index.html#champ=${encodeURIComponent(slug)}`;
    }
    return new URL(slug, APP_BASE).href;
  }

  function buildHomeUrl() {
    if (window.location.protocol === "file:") {
      return `${APP_BASE.href}index.html`;
    }
    return APP_BASE.href;
  }

  function setActiveChampion(champ, historyMode = "push") {
    state.activeChamp = champ;
    state.showUnownedInSpotlight = false;
    els.toggleUnowned.checked = false;

    if (champ) {
      setActiveTab("skins", false);
    }

    if (window.location.protocol !== "file:") {
      const targetUrl = champ ? buildChampionUrl(champ) : buildHomeUrl();
      if (historyMode === "push" && window.location.href !== targetUrl) {
        history.pushState({ champKey: champ ? champ.key : null }, "", targetUrl);
      } else if (historyMode === "replace" && window.location.href !== targetUrl) {
        history.replaceState({ champKey: champ ? champ.key : null }, "", targetUrl);
      }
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

  function updateDocumentTitle() {
    const name = state.userData?.summoner || "LoL";
    if (state.activeChamp) {
      document.title = `${state.activeChamp.name} Skins — ${name}`;
    } else if (state.activeTab === "matches") {
      document.title = `Match History — ${name}`;
    } else {
      document.title = `LoL Skin Collection — ${name}`;
    }
  }

  function setActiveTab(tab, updateTitle = true) {
    state.activeTab = tab;
    const isSkins = tab === "skins";
    els.tabSkins.classList.toggle("active", isSkins);
    els.tabSkins.setAttribute("aria-selected", String(isSkins));
    els.tabMatches.classList.toggle("active", !isSkins);
    els.tabMatches.setAttribute("aria-selected", String(!isSkins));
    els.panelSkins.classList.toggle("hidden", !isSkins);
    els.panelMatches.classList.toggle("hidden", isSkins);
    if (updateTitle) updateDocumentTitle();
  }

  // --- Compact URL Share Codec (#s=...) ---
  function encodeShareHash(data) {
    const ids = [...new Set((data.skinIds || []).map(Number).filter(Number.isFinite))].sort(
      (a, b) => a - b
    );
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
        if (res.ok) {
          return await res.json();
        }
      } catch {
        // Fall through to window.LOL_SKINS_DATA
      }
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

    const champRes = await fetch(`${DDRAGON_BASE}/cdn/${patch}/data/en_US/championFull.json`);
    if (!champRes.ok) throw new Error("Failed to fetch Data Dragon champion catalog.");
    const champJson = await champRes.json();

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
        skins: nonBaseSkins.map((s) => ({
          id: Number(s.id),
          num: Number(s.num),
          name: s.name,
        })),
      };

      state.championsById.set(numericKey, obj);
      state.championBySlug.set(normalizeSlug(champ.name), obj);
      state.championBySlug.set(normalizeSlug(champ.id), obj);
      if (champ.id === "Nunu") {
        state.championBySlug.set("nunu", obj);
      }
      if (champ.id === "MonkeyKing") {
        state.championBySlug.set("wukong", obj);
      }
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
    } catch {
      // Optional enrichment
    }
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

  function formatTierLabel(tier) {
    if (!tier) return "";
    return tier.charAt(0).toUpperCase() + tier.slice(1).toLowerCase();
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

    if (data.syncedAt) {
      const d = new Date(data.syncedAt);
      els.syncMeta.textContent = `Synced ${formatRelativeTime(data.syncedAt)} (${d.toLocaleDateString()})`;
    } else if (state.fromShareLink) {
      els.syncMeta.textContent = "Loaded from shareable link";
    } else {
      els.syncMeta.textContent = "Run sync-and-publish.bat with League Client open to update";
    }

    // Ranked cards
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

    // Collection overview
    els.statSkins.textContent = matchedSkins.toLocaleString();
    const pct =
      state.totalCatalogSkins > 0
        ? ((matchedSkins / state.totalCatalogSkins) * 100).toFixed(1)
        : "0.0";
    els.statCollectionSub.textContent = `${champsWithSkins} / ${state.championsById.size} champions · ${pct}% of catalog`;
    els.tabSkinsCount.textContent = matchedSkins.toLocaleString();

    // Recent Form overview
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

    // Dedicated /lolskin/<champion> view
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
    els.matchesSummaryLine.textContent = `${wins}W ${filtered.length - wins}L (${wr}% WR) across ${filtered.length} game${filtered.length === 1 ? "" : "s"} — click any champion to open their skins.`;

    const frag = document.createDocumentFragment();
    for (const m of filtered) {
      const champ = state.championsById.get(Number(m.championId));
      const row = document.createElement("article");
      row.className = `match-row ${m.win ? "win" : "loss"}`;

      // Col 1: Queue / Result / Time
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

      // Col 2: Champion (clickable -> /lolskin/<champion>)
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

      // Col 3: KDA & CS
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

      // Col 4: Items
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
    renderSkins();
    renderMatches();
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
    const slug = getChampSlugFromLocation();
    if (!slug) {
      state.activeChamp = null;
      return;
    }
    const champ = state.championBySlug.get(normalizeSlug(slug));
    if (champ) {
      setActiveChampion(champ, historyMode);
    } else {
      state.activeChamp = null;
      showToast(`Champion "${slug}" not found — showing all skins.`);
      if (window.location.protocol !== "file:") {
        history.replaceState(null, "", buildHomeUrl());
      }
    }
  }

  // --- Events ---
  els.tabSkins.addEventListener("click", () => setActiveTab("skins"));
  els.tabMatches.addEventListener("click", () => setActiveTab("matches"));

  els.recentFormCard.addEventListener("click", () => setActiveTab("matches"));
  els.recentFormCard.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setActiveTab("matches");
    }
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
    const url = `${buildHomeUrl()}#s=${encoded}`;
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
        history.replaceState(null, "", buildHomeUrl());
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
    history.replaceState(null, "", buildHomeUrl());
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
    } else if (window.location.hash.startsWith("#champ=")) {
      applyRouteFromUrl("none");
      renderSkins();
      updateDocumentTitle();
    }
  });

  // --- Init ---
  async function init() {
    try {
      const [userData] = await Promise.all([loadLocalSkinData(), fetchDDragonCatalog()]);
      state.userData = userData;
      els.loadingState.classList.add("hidden");
      applyRouteFromUrl("replace");
      renderAll();
      fetchCDragonRarities();
    } catch (err) {
      els.loadingState.classList.add("hidden");
      els.errorState.textContent = `Failed to load League catalog: ${err.message}`;
      els.errorState.classList.remove("hidden");
    }
  }

  init();
})();
