(() => {
  "use strict";

  const DDRAGON_BASE = "https://ddragon.leagueoflegends.com";
  const CDRAGON_SKINS_URL =
    "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/skins.json";

  const state = {
    patch: "",
    championsById: new Map(), // numeric champion key -> champion object
    totalCatalogSkins: 0,
    rarityMap: new Map(), // numeric skinId -> { rarityKey, rarityLabel, isLegacy }
    userData: null,
    fromShareLink: false,
    viewMode: "grouped", // "grouped" | "gallery"
    search: "",
    rarityFilter: "all",
    sortBy: "count-desc",
    renderedSkinsFlat: [],
    modalIndex: -1,
  };

  const els = {
    summonerIcon: document.getElementById("summoner-icon"),
    summonerName: document.getElementById("summoner-name"),
    syncMeta: document.getElementById("sync-meta"),
    statSkins: document.getElementById("stat-skins"),
    statChamps: document.getElementById("stat-champs"),
    statPercent: document.getElementById("stat-percent"),
    statPatch: document.getElementById("stat-patch"),
    demoBanner: document.getElementById("demo-banner"),
    sharedBanner: document.getElementById("shared-banner"),
    resetSharedBtn: document.getElementById("reset-shared-btn"),
    shareBtn: document.getElementById("share-btn"),
    importFile: document.getElementById("import-file"),
    searchInput: document.getElementById("search-input"),
    rarityFilter: document.getElementById("rarity-filter"),
    sortSelect: document.getElementById("sort-select"),
    viewGrouped: document.getElementById("view-grouped"),
    viewGallery: document.getElementById("view-gallery"),
    resultsInfo: document.getElementById("results-info"),
    loadingState: document.getElementById("loading-state"),
    errorState: document.getElementById("error-state"),
    emptyState: document.getElementById("empty-state"),
    content: document.getElementById("content"),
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

  // --- Compact URL Share Codec (#s=...) ---
  function encodeShareHash(data) {
    const ids = [...new Set((data.skinIds || []).map(Number).filter(Number.isFinite))].sort(
      (a, b) => a - b
    );
    // Delta-encode sorted skin IDs in base36 for compact URLs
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
    // 1. Check URL share hash first
    const shared = getShareHashFromUrl();
    if (shared) {
      state.fromShareLink = true;
      return shared;
    }
    state.fromShareLink = false;

    // 2. Try fetching data/my-skins.json (works on GitHub Pages / Netlify / localhost)
    if (window.location.protocol !== "file:") {
      try {
        const res = await fetch("./data/my-skins.json?t=" + Date.now(), { cache: "no-store" });
        if (res.ok) {
          return await res.json();
        }
      } catch {
        // Fall through to window.LOL_SKINS_DATA
      }
    }

    // 3. Fallback to data/my-skins.js (works when opening index.html directly via file://)
    if (window.LOL_SKINS_DATA && Array.isArray(window.LOL_SKINS_DATA.skinIds)) {
      return window.LOL_SKINS_DATA;
    }

    // 4. Empty fallback
    return {
      summoner: "No Synced Data",
      profileIconId: 29,
      syncedAt: null,
      skinIds: [],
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

    for (const champ of Object.values(champJson.data)) {
      const numericKey = Number(champ.key);
      const nonBaseSkins = (champ.skins || []).filter((s) => Number(s.num) !== 0);
      totalSkins += nonBaseSkins.length;

      state.championsById.set(numericKey, {
        key: numericKey,
        id: champ.id,
        name: champ.name,
        title: champ.title,
        skins: nonBaseSkins.map((s) => ({
          id: Number(s.id),
          num: Number(s.num),
          name: s.name,
        })),
      });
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
      render();
    } catch {
      // Optional enrichment; silently ignore if unavailable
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

  function attachFiddleFallback(imgEl, kind, champId, skinNum) {
    imgEl.onerror = () => {
      if (champId === "Fiddlesticks" && !imgEl.dataset.fallbackTried) {
        imgEl.dataset.fallbackTried = "1";
        imgEl.src = `${DDRAGON_BASE}/cdn/img/champion/${kind}/FiddleSticks_${skinNum}.jpg`;
      }
    };
  }

  function buildOwnedGroups() {
    const ownedSet = new Set((state.userData?.skinIds || []).map(Number));
    const groups = [];
    let matchedSkinsCount = 0;

    for (const champ of state.championsById.values()) {
      const ownedSkins = [];
      for (const skin of champ.skins) {
        if (ownedSet.has(skin.id)) {
          const meta = state.rarityMap.get(skin.id) || {
            rarityKey: "standard",
            rarityLabel: "Standard",
            isLegacy: false,
          };
          ownedSkins.push({
            ...skin,
            champKey: champ.key,
            champId: champ.id,
            champName: champ.name,
            rarityKey: meta.rarityKey,
            rarityLabel: meta.rarityLabel,
            isLegacy: meta.isLegacy,
          });
        }
      }

      if (ownedSkins.length > 0) {
        matchedSkinsCount += ownedSkins.length;
        groups.push({
          champ,
          ownedSkins,
          totalChampSkins: champ.skins.length,
        });
      }
    }

    return { groups, matchedSkinsCount };
  }

  function updateHeader(groups, matchedSkinsCount) {
    const data = state.userData;
    els.summonerName.textContent = data.summoner || "Summoner";
    const iconId = data.profileIconId || 29;
    els.summonerIcon.src = `${DDRAGON_BASE}/cdn/${state.patch}/img/profileicon/${iconId}.png`;
    els.summonerIcon.onerror = () => {
      els.summonerIcon.src = `${DDRAGON_BASE}/cdn/${state.patch}/img/profileicon/29.png`;
    };

    if (data.syncedAt) {
      const d = new Date(data.syncedAt);
      els.syncMeta.textContent = `Last synced ${d.toLocaleString()}`;
    } else if (state.fromShareLink) {
      els.syncMeta.textContent = "Loaded from shareable link";
    } else {
      els.syncMeta.textContent = "Run sync-skins.bat with League Client open to update";
    }

    els.statSkins.textContent = matchedSkinsCount.toLocaleString();
    els.statChamps.textContent = `${groups.length} / ${state.championsById.size}`;
    const pct =
      state.totalCatalogSkins > 0
        ? ((matchedSkinsCount / state.totalCatalogSkins) * 100).toFixed(1)
        : "0.0";
    els.statPercent.textContent = `${pct}%`;
    els.statPatch.textContent = state.patch || "-";

    els.demoBanner.classList.toggle("hidden", !data.isDemo || state.fromShareLink);
    els.sharedBanner.classList.toggle("hidden", !state.fromShareLink);
  }

  function createSkinCard(skin, flatIndex, showChampLabel) {
    const card = document.createElement("article");
    card.className = "skin-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `${skin.name} (${skin.champName})`);

    const img = document.createElement("img");
    img.loading = "lazy";
    img.alt = skin.name;
    img.src = getLoadingImgUrl(skin.champId, skin.num);
    attachFiddleFallback(img, "loading", skin.champId, skin.num);
    card.appendChild(img);

    if (skin.isLegacy) {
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

  function render() {
    if (!state.userData || state.championsById.size === 0) return;

    const { groups: allGroups, matchedSkinsCount } = buildOwnedGroups();
    updateHeader(allGroups, matchedSkinsCount);

    const query = state.search.trim().toLowerCase();
    const rarity = state.rarityFilter;

    // Filter groups
    const filteredGroups = [];
    for (const g of allGroups) {
      const champMatches = query && g.champ.name.toLowerCase().includes(query);
      const filteredSkins = g.ownedSkins.filter((skin) => {
        if (rarity !== "all" && skin.rarityKey !== rarity) return false;
        if (!query) return true;
        return champMatches || skin.name.toLowerCase().includes(query);
      });
      if (filteredSkins.length > 0) {
        filteredGroups.push({
          ...g,
          ownedSkins: filteredSkins,
        });
      }
    }

    // Sort groups
    filteredGroups.sort((a, b) => {
      if (state.sortBy === "count-desc") {
        return b.ownedSkins.length - a.ownedSkins.length || a.champ.name.localeCompare(b.champ.name);
      }
      if (state.sortBy === "count-asc") {
        return a.ownedSkins.length - b.ownedSkins.length || a.champ.name.localeCompare(b.champ.name);
      }
      return a.champ.name.localeCompare(b.champ.name);
    });

    // Flatten for modal navigation & gallery mode
    const flatSkins = [];
    for (const g of filteredGroups) {
      for (const s of g.ownedSkins) flatSkins.push(s);
    }
    state.renderedSkinsFlat = flatSkins;

    els.resultsInfo.textContent = `Showing ${flatSkins.length} skin${
      flatSkins.length === 1 ? "" : "s"
    } across ${filteredGroups.length} champion${filteredGroups.length === 1 ? "" : "s"}`;

    els.content.innerHTML = "";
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

        const titleWrap = document.createElement("div");
        titleWrap.className = "champion-title-wrap";

        const icon = document.createElement("img");
        icon.className = "champion-icon";
        icon.loading = "lazy";
        icon.alt = g.champ.name;
        icon.src = getChampIconUrl(g.champ.id);
        titleWrap.appendChild(icon);

        const textWrap = document.createElement("div");
        const h2 = document.createElement("h2");
        h2.className = "champion-name";
        h2.textContent = g.champ.name;
        const sub = document.createElement("div");
        sub.className = "champion-subtitle";
        sub.textContent = g.champ.title;
        textWrap.appendChild(h2);
        textWrap.appendChild(sub);
        titleWrap.appendChild(textWrap);

        const badge = document.createElement("div");
        badge.className = "champion-count";
        badge.textContent = `${g.ownedSkins.length} / ${g.totalChampSkins} skins`;

        header.appendChild(titleWrap);
        header.appendChild(badge);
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

    if (skin.isLegacy) {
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

  // --- Events ---
  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    render();
  });

  els.rarityFilter.addEventListener("change", (e) => {
    state.rarityFilter = e.target.value;
    render();
  });

  els.sortSelect.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    render();
  });

  els.viewGrouped.addEventListener("click", () => {
    state.viewMode = "grouped";
    els.viewGrouped.classList.add("active");
    els.viewGallery.classList.remove("active");
    render();
  });

  els.viewGallery.addEventListener("click", () => {
    state.viewMode = "gallery";
    els.viewGallery.classList.add("active");
    els.viewGrouped.classList.remove("active");
    render();
  });

  els.shareBtn.addEventListener("click", async () => {
    if (!state.userData || !state.userData.skinIds?.length) {
      showToast("No skins to share yet.");
      return;
    }
    const encoded = encodeShareHash(state.userData);
    const url = `${window.location.origin}${window.location.pathname}#s=${encoded}`;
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
      history.replaceState(null, "", window.location.pathname);
      render();
      showToast(`Loaded ${parsed.skinIds.length} skins for ${parsed.summoner || "Summoner"}!`);
    } catch (err) {
      showToast(err.message || "Could not parse JSON file.");
    } finally {
      e.target.value = "";
    }
  });

  els.resetSharedBtn.addEventListener("click", async () => {
    history.replaceState(null, "", window.location.pathname);
    state.userData = await loadLocalSkinData();
    render();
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

  window.addEventListener("hashchange", async () => {
    state.userData = await loadLocalSkinData();
    render();
  });

  // --- Init ---
  async function init() {
    try {
      const [userData] = await Promise.all([loadLocalSkinData(), fetchDDragonCatalog()]);
      state.userData = userData;
      els.loadingState.classList.add("hidden");
      render();
      // Load skin rarities & legacy tags in background
      fetchCDragonRarities();
    } catch (err) {
      els.loadingState.classList.add("hidden");
      els.errorState.textContent = `Failed to load League catalog: ${err.message}`;
      els.errorState.classList.remove("hidden");
    }
  }

  init();
})();
