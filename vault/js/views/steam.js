import { state } from "../state.js?v=15";
import { buildSteamUrl } from "../router.js?v=15";
import {
  createIcon,
  formatPlaytimeHours,
  formatRelativeTime,
  formatShortDate,
  safeExternalUrl,
  showToast,
} from "../utils.js?v=15";

export function createDemoSteamData() {
  const now = Date.now();
  const games = [
    {
      appid: 1245620,
      name: "ELDEN RING",
      playtimeForever: 11240,
      playtime2Weeks: 420,
      lastPlayedAt: new Date(now - 18 * 3600 * 1000).toISOString(),
      hasStats: true,
      headerUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1245620/header.jpg",
      heroUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1245620/library_hero.jpg",
      achievementSummary: { unlocked: 42, total: 42, pct: 100, isPerfect: true },
    },
    {
      appid: 1145360,
      name: "Hades",
      playtimeForever: 6810,
      playtime2Weeks: 195,
      lastPlayedAt: new Date(now - 3 * 86400 * 1000).toISOString(),
      hasStats: true,
      headerUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1145360/header.jpg",
      heroUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1145360/library_hero.jpg",
      achievementSummary: { unlocked: 41, total: 49, pct: 84, isPerfect: false },
    },
    {
      appid: 367520,
      name: "Hollow Knight",
      playtimeForever: 5420,
      playtime2Weeks: 0,
      lastPlayedAt: new Date(now - 24 * 86400 * 1000).toISOString(),
      hasStats: true,
      headerUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/367520/header.jpg",
      heroUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/367520/library_hero.jpg",
      achievementSummary: { unlocked: 56, total: 63, pct: 89, isPerfect: false },
    },
    {
      appid: 1091500,
      name: "Cyberpunk 2077",
      playtimeForever: 4950,
      playtime2Weeks: 0,
      lastPlayedAt: new Date(now - 45 * 86400 * 1000).toISOString(),
      hasStats: true,
      headerUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/header.jpg",
      heroUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/library_hero.jpg",
      achievementSummary: { unlocked: 38, total: 57, pct: 67, isPerfect: false },
    },
    {
      appid: 730,
      name: "Counter-Strike 2",
      playtimeForever: 18400,
      playtime2Weeks: 310,
      lastPlayedAt: new Date(now - 2 * 86400 * 1000).toISOString(),
      hasStats: true,
      headerUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/730/header.jpg",
      heroUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/730/library_hero.jpg",
      achievementSummary: { unlocked: 1, total: 1, pct: 100, isPerfect: true },
    },
    {
      appid: 504230,
      name: "Celeste",
      playtimeForever: 2340,
      playtime2Weeks: 0,
      lastPlayedAt: new Date(now - 90 * 86400 * 1000).toISOString(),
      hasStats: true,
      headerUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/504230/header.jpg",
      heroUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/504230/library_hero.jpg",
      achievementSummary: { unlocked: 27, total: 32, pct: 84, isPerfect: false },
    },
  ];

  return {
    configured: true,
    isDemoSteam: true,
    fetchedAt: new Date(now).toISOString(),
    profile: {
      steamId: "76561198000000000",
      vanity: state.steamVanity || "sassygauss",
      personaName: state.steamVanity || "sassygauss",
      avatar: "",
      profileUrl: state.steamProfileUrl || "https://steamcommunity.com/id/sassygauss/",
      level: 42,
      personaState: 1,
      statusLabel: "Online (Demo)",
      currentGame: "",
      createdAt: "2016-06-14T12:00:00.000Z",
      isPublicLibrary: true,
    },
    summary: {
      totalGames: games.length,
      playedGames: games.length,
      statsGames: games.length,
      totalPlaytimeMinutes: games.reduce((a, g) => a + g.playtimeForever, 0),
      recent2WeeksMinutes: games.reduce((a, g) => a + g.playtime2Weeks, 0),
      sampleUnlocked: 205,
      sampleTotal: 244,
      samplePerfect: 2,
      enrichedGamesCount: games.length,
    },
    recentGames: games.filter((g) => g.playtime2Weeks > 0),
    games,
  };
}

export function createDemoSteamAchievements(appid, gameName) {
  const now = Date.now();
  const achievements = [
    {
      id: "demo_plat",
      name: "Completionist",
      description: "Obtained all achievements in this title.",
      hidden: false,
      icon: "",
      iconGray: "",
      achieved: true,
      unlockTime: new Date(now - 5 * 86400 * 1000).toISOString(),
      globalPercent: 3.4,
      rarityTier: "ultra",
    },
    {
      id: "demo_boss",
      name: "Unbroken Sovereign",
      description: "Defeat the final secret boss without summoning aid.",
      hidden: true,
      icon: "",
      iconGray: "",
      achieved: true,
      unlockTime: new Date(now - 12 * 86400 * 1000).toISOString(),
      globalPercent: 8.7,
      rarityTier: "rare",
    },
    {
      id: "demo_explore",
      name: "Cartographer",
      description: "Discover every region and hidden sanctuary.",
      hidden: false,
      icon: "",
      iconGray: "",
      achieved: true,
      unlockTime: new Date(now - 28 * 86400 * 1000).toISOString(),
      globalPercent: 26.5,
      rarityTier: "uncommon",
    },
    {
      id: "demo_first",
      name: "First Steps",
      description: "Complete the opening chapter.",
      hidden: false,
      icon: "",
      iconGray: "",
      achieved: true,
      unlockTime: new Date(now - 60 * 86400 * 1000).toISOString(),
      globalPercent: 88.2,
      rarityTier: "common",
    },
    {
      id: "demo_speed",
      name: "No-Hit Challenger",
      description: "Finish an entire endgame gauntlet without taking damage.",
      hidden: false,
      icon: "",
      iconGray: "",
      achieved: false,
      unlockTime: "",
      globalPercent: 1.9,
      rarityTier: "ultra",
    },
  ];
  const unlocked = achievements.filter((a) => a.achieved).length;
  return {
    configured: true,
    appid: Number(appid),
    gameName: gameName || `App ${appid}`,
    hasAchievements: true,
    fetchedAt: new Date(now).toISOString(),
    summary: {
      unlocked,
      total: achievements.length,
      pct: Math.round((unlocked / achievements.length) * 100),
      isPerfect: false,
      rareUnlocked: 2,
    },
    achievements,
  };
}

function getGameSummary(game) {
  const cached = state.steamAchievementsByApp.get(String(game.appid));
  if (cached && cached.summary && cached.summary.total > 0) {
    return cached.summary;
  }
  return game.achievementSummary || null;
}

function renderSetupView(container, { onEnterDemo, onRefresh }) {
  const card = document.createElement("div");
  card.className = "vault-setup-card";

  const head = document.createElement("div");
  head.className = "vault-setup-head";
  const left = document.createElement("div");
  const title = document.createElement("h2");
  title.className = "vault-setup-title";
  title.textContent = `Connect Steam Vault (${state.steamVanity})`;
  const sub = document.createElement("p");
  sub.className = "vault-setup-sub";
  sub.textContent = state.steamError
    ? `Worker notice: ${state.steamError}`
    : "Add your free Steam Web API Key to your Cloudflare Worker to load your live games and trophies.";
  left.append(title, sub);
  head.appendChild(left);

  const steps = document.createElement("ol");
  steps.className = "vault-setup-steps";
  steps.innerHTML = `
    <li>Get a free Steam Web API Key at <a href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener">steamcommunity.com/dev/apikey</a> (domain can be <code>davidjc13.github.io</code>).</li>
    <li>Confirm your Steam profile (<code>${state.steamVanity}</code>) has <strong>Game details</strong> set to <strong>Public</strong> in Steam Privacy Settings.</li>
    <li>Update your Cloudflare Worker with the latest <code>worker/worker.js</code> and add secret <code>STEAM_API_KEY</code> under <strong>Settings &rarr; Variables and Secrets</strong>.</li>
    <li><em>Optional:</em> Run <code>sync-vault.bat</code> locally to pre-cache achievement counts for every game into <code>data/steam.json</code>.</li>
  `;

  const actions = document.createElement("div");
  actions.className = "vault-setup-actions";

  const demoBtn = document.createElement("button");
  demoBtn.type = "button";
  demoBtn.className = "btn btn-primary";
  demoBtn.textContent = "Preview Demo Data";
  demoBtn.addEventListener("click", onEnterDemo);

  const retryBtn = document.createElement("button");
  retryBtn.type = "button";
  retryBtn.className = "btn";
  retryBtn.textContent = "Retry Live Fetch";
  retryBtn.addEventListener("click", () => onRefresh(true));

  const profileLink = document.createElement("a");
  profileLink.className = "btn btn-ghost";
  profileLink.href = safeExternalUrl(state.steamProfileUrl) || "https://steamcommunity.com/id/sassygauss/";
  profileLink.target = "_blank";
  profileLink.rel = "noopener";
  profileLink.textContent = "Open Steam Profile";
  profileLink.appendChild(createIcon("arrowUpRight", true));

  actions.append(demoBtn, retryBtn, profileLink);
  card.append(head, steps, actions);
  container.appendChild(card);
}

function renderTrophySpotlight(container, game, { onBack, onReloadTrophies }) {
  const appid = String(game?.appid || state.steamSelectedAppId);
  const achData = state.steamAchievementsByApp.get(appid) || null;
  const gameName = game?.name || achData?.gameName || `App ${appid}`;
  const heroBg = game?.heroUrl || game?.headerUrl || `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`;
  const coverImg = game?.headerUrl || `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`;

  const spotlight = document.createElement("div");
  spotlight.className = "game-spotlight";

  const bg = document.createElement("div");
  bg.className = "game-spotlight-bg";
  bg.style.backgroundImage = `url("${heroBg}")`;

  const inner = document.createElement("div");
  inner.className = "game-spotlight-inner";

  // Top action row
  const top = document.createElement("div");
  top.className = "spotlight-top";

  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.className = "btn btn-sm";
  backBtn.innerHTML = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg> All Steam Games`;
  backBtn.addEventListener("click", onBack);

  const actions = document.createElement("div");
  actions.className = "spotlight-actions";

  const storeLink = document.createElement("a");
  storeLink.className = "btn btn-sm";
  storeLink.href = `https://store.steampowered.com/app/${encodeURIComponent(appid)}/`;
  storeLink.target = "_blank";
  storeLink.rel = "noopener";
  storeLink.textContent = "Steam Store";
  storeLink.appendChild(createIcon("arrowUpRight", true));

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "btn btn-sm btn-primary";
  copyBtn.textContent = "Copy Link";
  copyBtn.addEventListener("click", async () => {
    const url = buildSteamUrl(appid);
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied link for ${gameName}.`);
    } catch {
      showToast(url);
    }
  });

  actions.append(storeLink, copyBtn);
  top.append(backBtn, actions);

  // Hero body
  const hero = document.createElement("div");
  hero.className = "game-spotlight-hero";

  const img = document.createElement("img");
  img.className = "game-spotlight-cover";
  img.src = coverImg;
  img.alt = gameName;
  img.onerror = () => {
    if (!img.dataset.coverProxyTried && state.liveApiUrl) {
      img.dataset.coverProxyTried = "1";
      img.src = `${state.liveApiUrl}/api/steam/cover?appid=${encodeURIComponent(appid)}`;
    } else {
      img.style.display = "none";
    }
  };

  const info = document.createElement("div");
  info.className = "game-spotlight-info";

  const h2 = document.createElement("h2");
  h2.textContent = gameName;

  const meta = document.createElement("div");
  meta.className = "game-spotlight-meta";
  if (game?.playtimeForever) {
    const p = document.createElement("span");
    p.className = "vault-pill is-steam";
    p.textContent = `${formatPlaytimeHours(game.playtimeForever)} played`;
    meta.appendChild(p);
  }
  if (game?.playtime2Weeks) {
    const r = document.createElement("span");
    r.className = "vault-pill";
    r.textContent = `${formatPlaytimeHours(game.playtime2Weeks)} last 2w`;
    meta.appendChild(r);
  }
  if (game?.lastPlayedAt) {
    const lp = document.createElement("span");
    lp.textContent = `Last played ${formatRelativeTime(game.lastPlayedAt)}`;
    meta.appendChild(lp);
  }

  info.append(h2, meta);

  const sum = achData?.summary || game?.achievementSummary || null;
  if (sum && sum.total > 0) {
    const progWrap = document.createElement("div");
    progWrap.className = "game-spotlight-progress";
    const pHead = document.createElement("div");
    pHead.className = "game-progress-head";
    const leftTxt = document.createElement("span");
    leftTxt.textContent = `${sum.unlocked} / ${sum.total} achievements unlocked${sum.rareUnlocked ? ` Â· ${sum.rareUnlocked} rare (<10%)` : ""}`;
    const rightTxt = document.createElement("span");
    rightTxt.textContent = sum.isPerfect ? "100% â˜… Perfect" : `${sum.pct}%`;
    pHead.append(leftTxt, rightTxt);

    const track = document.createElement("div");
    track.className = "progress-track";
    const fill = document.createElement("div");
    fill.className = `progress-fill ${sum.isPerfect ? "is-perfect" : "is-steam"}`;
    fill.style.width = `${sum.pct}%`;
    track.appendChild(fill);
    progWrap.append(pHead, track);
    info.appendChild(progWrap);
  }

  hero.append(img, info);
  inner.append(top, hero);
  spotlight.append(bg, inner);
  container.appendChild(spotlight);

  // Loading / Error / Empty states for achievements
  if (state.steamAchievementsLoading && !achData) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    panel.innerHTML = `<div class="spinner"></div><p>Loading Steam achievements &amp; global rarityâ€¦</p>`;
    container.appendChild(panel);
    return;
  }

  if (state.steamAchievementsError && !achData) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    const msg = document.createElement("p");
    msg.textContent = `Could not load achievements: ${state.steamAchievementsError}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-sm";
    btn.style.marginTop = "10px";
    btn.textContent = "Retry";
    btn.addEventListener("click", () => onReloadTrophies(appid, true));
    panel.append(msg, btn);
    container.appendChild(panel);
    return;
  }

  if (!achData || !achData.hasAchievements || !achData.achievements?.length) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    const msg = document.createElement("p");
    msg.textContent = achData?.reason || "No Steam achievements available for this title.";
    panel.appendChild(msg);
    container.appendChild(panel);
    return;
  }

  if (achData.achievementsPrivate) {
    const privBanner = document.createElement("div");
    privBanner.className = "notice-banner notice-warn";
    privBanner.innerHTML = `<span><strong>Steam achievements are currently private:</strong> Steam returned the game's achievement list, but hid your unlocked progress. Set <strong>Game details &rarr; Public</strong> in your <a href="https://steamcommunity.com/id/${encodeURIComponent(state.steamVanity || "sassygauss")}/edit/settings" target="_blank" rel="noopener" style="color:var(--accent)">Steam Privacy Settings</a> and click Refresh.</span>`;
    container.appendChild(privBanner);
  }

  // Trophy Filter Controls
  const controls = document.createElement("div");
  controls.className = "controls-bar";

  const searchField = document.createElement("div");
  searchField.className = "search-field";
  searchField.innerHTML = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "input";
  searchInput.placeholder = "Search achievementsâ€¦";
  searchInput.value = state.steamTrophySearch;
  searchInput.addEventListener("input", (e) => {
    state.steamTrophySearch = e.target.value;
    renderTrophyRows(listWrap, metaLine, achData.achievements);
  });
  searchField.appendChild(searchInput);

  const rightControls = document.createElement("div");
  rightControls.className = "controls-right";

  const filterSeg = document.createElement("div");
  filterSeg.className = "segmented";
  const filterOpts = [
    ["all", "All"],
    ["unlocked", "Unlocked"],
    ["locked", "Locked"],
    ["rare", "Rare <10%"],
  ];
  for (const [val, lbl] of filterOpts) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `seg-btn ${state.steamTrophyFilter === val ? "active" : ""}`;
    b.textContent = lbl;
    b.addEventListener("click", () => {
      state.steamTrophyFilter = val;
      filterSeg.querySelectorAll("button").forEach((el) => el.classList.toggle("active", el === b));
      renderTrophyRows(listWrap, metaLine, achData.achievements);
    });
    filterSeg.appendChild(b);
  }

  const sortSel = document.createElement("select");
  sortSel.className = "select";
  sortSel.setAttribute("aria-label", "Sort achievements");
  const sortOpts = [
    ["unlocked-first", "Unlocked First"],
    ["unlock-date", "Recently Unlocked"],
    ["rarest", "Rarest First"],
    ["name-asc", "Name (Aâ€“Z)"],
  ];
  for (const [val, lbl] of sortOpts) {
    const o = document.createElement("option");
    o.value = val;
    o.textContent = lbl;
    o.selected = state.steamTrophySort === val;
    sortSel.appendChild(o);
  }
  sortSel.addEventListener("change", (e) => {
    state.steamTrophySort = e.target.value;
    renderTrophyRows(listWrap, metaLine, achData.achievements);
  });

  rightControls.append(filterSeg, sortSel);
  controls.append(searchField, rightControls);
  container.appendChild(controls);

  const metaLine = document.createElement("div");
  metaLine.className = "results-meta";
  container.appendChild(metaLine);

  const listWrap = document.createElement("div");
  listWrap.className = "trophy-list";
  container.appendChild(listWrap);

  renderTrophyRows(listWrap, metaLine, achData.achievements);
}

function renderTrophyRows(listWrap, metaLine, allAchievements) {
  listWrap.innerHTML = "";
  const q = state.steamTrophySearch.trim().toLowerCase();

  let filtered = allAchievements.filter((a) => {
    if (state.steamTrophyFilter === "unlocked" && !a.achieved) return false;
    if (state.steamTrophyFilter === "locked" && a.achieved) return false;
    if (state.steamTrophyFilter === "rare" && (a.globalPercent === null || a.globalPercent >= 10)) return false;
    if (q) {
      const hay = `${a.name} ${a.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    if (state.steamTrophySort === "unlock-date") {
      const ta = a.unlockTime ? Date.parse(a.unlockTime) : 0;
      const tb = b.unlockTime ? Date.parse(b.unlockTime) : 0;
      if (tb !== ta) return tb - ta;
      return Number(b.achieved) - Number(a.achieved);
    }
    if (state.steamTrophySort === "rarest") {
      const pa = a.globalPercent ?? 999;
      const pb = b.globalPercent ?? 999;
      if (pa !== pb) return pa - pb;
      return Number(b.achieved) - Number(a.achieved);
    }
    if (state.steamTrophySort === "name-asc") {
      return a.name.localeCompare(b.name);
    }
    // unlocked-first (then rarest within unlocked)
    if (a.achieved !== b.achieved) return Number(b.achieved) - Number(a.achieved);
    const pa = a.globalPercent ?? 999;
    const pb = b.globalPercent ?? 999;
    return pa - pb;
  });

  metaLine.textContent = `Showing ${filtered.length} of ${allAchievements.length} achievements`;

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No achievements match your filters.</p>";
    listWrap.appendChild(empty);
    return;
  }

  for (const a of filtered) {
    const row = document.createElement("div");
    row.className = `trophy-row ${a.achieved ? "is-unlocked" : "is-locked"} is-${a.rarityTier || "common"}`;

    const iconWrap = document.createElement("div");
    iconWrap.className = "trophy-icon-wrap";
    const iconUrl = a.achieved ? a.icon : a.iconGray || a.icon;
    if (iconUrl) {
      const img = document.createElement("img");
      img.src = iconUrl;
      img.alt = a.name;
      img.loading = "lazy";
      iconWrap.appendChild(img);
    } else {
      iconWrap.innerHTML = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`;
    }

    const body = document.createElement("div");
    body.className = "trophy-body";
    const titleRow = document.createElement("div");
    titleRow.className = "trophy-title-row";
    const nameEl = document.createElement("span");
    nameEl.className = "trophy-name";
    nameEl.textContent = a.name;
    titleRow.appendChild(nameEl);
    if (a.hidden) {
      const hPill = document.createElement("span");
      hPill.className = "inv-pill";
      hPill.textContent = "Hidden";
      titleRow.appendChild(hPill);
    }
    const descEl = document.createElement("div");
    descEl.className = "trophy-desc";
    descEl.textContent = a.description || (a.achieved ? "Unlocked" : "Locked achievement");
    body.append(titleRow, descEl);

    const right = document.createElement("div");
    right.className = "trophy-right";

    const statusPill = document.createElement("span");
    statusPill.className = `trophy-status-pill ${a.achieved ? "is-unlocked" : ""}`;
    statusPill.textContent = a.achieved ? "Unlocked" : "Locked";
    right.appendChild(statusPill);

    if (a.globalPercent !== null && a.globalPercent !== undefined) {
      const rar = document.createElement("span");
      rar.className = "trophy-rarity";
      const dot = document.createElement("span");
      dot.className = `trophy-rarity-dot is-${a.rarityTier || "common"}`;
      const lbl = document.createElement("span");
      lbl.textContent = `${a.globalPercent.toFixed(1)}% global`;
      rar.append(dot, lbl);
      right.appendChild(rar);
    }

    if (a.unlockTime) {
      const dt = document.createElement("span");
      dt.className = "trophy-date";
      dt.textContent = formatShortDate(a.unlockTime);
      right.appendChild(dt);
    }

    row.append(iconWrap, body, right);
    listWrap.appendChild(row);
  }
}

export function renderSteamPanel({
  onSelectGame,
  onReloadTrophies,
  onRefresh,
  onEnterDemo,
  onExitDemo,
}) {
  const container = document.getElementById("steam-container");
  if (!container) return;
  container.innerHTML = "";

  const data = state.steamData;

  if (state.steamLoading && !data && !state.steamDemoMode) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    panel.innerHTML = `<div class="spinner"></div><p>Loading Steam library for <strong>${state.steamVanity}</strong>â€¦</p>`;
    container.appendChild(panel);
    return;
  }

  const isUnconfigured =
    !state.steamDemoMode && (!data || data.configured === false || !Array.isArray(data.games));

  if (isUnconfigured) {
    renderSetupView(container, { onEnterDemo, onRefresh });
    return;
  }

  // Demo mode banner
  if (state.steamDemoMode) {
    const banner = document.createElement("div");
    banner.className = "notice-banner";
    const span = document.createElement("span");
    span.innerHTML = "<strong>Steam Demo Mode:</strong> Previewing sample library &amp; achievements. Add <code>STEAM_API_KEY</code> in Cloudflare Worker to load your live Steam profile.";
    const exitBtn = document.createElement("button");
    exitBtn.type = "button";
    exitBtn.className = "btn btn-sm";
    exitBtn.textContent = "Exit Demo";
    exitBtn.addEventListener("click", onExitDemo);
    banner.append(span, exitBtn);
    container.appendChild(banner);
  }

  // Game Trophy Spotlight Route (/vault/steam/<appid>)
  if (state.steamSelectedAppId) {
    const game =
      (data.games || []).find((g) => String(g.appid) === String(state.steamSelectedAppId)) || null;
    renderTrophySpotlight(container, game, {
      onBack: () => onSelectGame(null),
      onReloadTrophies,
    });
    return;
  }

  const games = data.games || [];
  const summary = data.summary || {};

  // Privacy notice if Steam returned 0 games or private achievements
  if (games.length === 0) {
    const notice = document.createElement("div");
    notice.className = "notice-banner notice-warn";
    notice.innerHTML =
      "<span><strong>No games returned by Steam:</strong> Make sure <strong>Game details</strong> is set to <strong>Public</strong> in your Steam Privacy Settings.</span>";
    container.appendChild(notice);
  } else if (data.achievementsPrivate) {
    const notice = document.createElement("div");
    notice.className = "notice-banner notice-warn";
    notice.innerHTML = `<span><strong>Steam achievements are hidden by privacy settings:</strong> Steam shared your library, but blocked unlocked achievement stats. Set <strong>Game details &rarr; Public</strong> at <a href="https://steamcommunity.com/id/${encodeURIComponent(state.steamVanity || "sassygauss")}/edit/settings" target="_blank" rel="noopener" style="color:var(--accent)">Steam Privacy Settings</a> to display all unlocked trophies.</span>`;
    container.appendChild(notice);
  }

  // KPI Strip
  const kpi = document.createElement("section");
  kpi.className = "kpi-strip";
  kpi.setAttribute("aria-label", "Steam account summary");

  let perfectCount = 0;
  let knownUnlocked = 0;
  for (const g of games) {
    const s = getGameSummary(g);
    if (s) {
      knownUnlocked += s.unlocked;
      if (s.isPerfect) perfectCount++;
    }
  }

  const cells = [
    [
      "Owned Games",
      games.length.toLocaleString(),
      `${(summary.playedGames ?? games.filter((g) => g.playtimeForever > 0).length).toLocaleString()} played`,
    ],
    [
      "Total Playtime",
      formatPlaytimeHours(summary.totalPlaytimeMinutes || 0),
      games[0] ? `Top: ${games[0].name}` : "Across library",
    ],
    [
      "Last 2 Weeks",
      formatPlaytimeHours(summary.recent2WeeksMinutes || 0),
      `${(data.recentGames || []).length} active titles`,
    ],
    [
      "Trophies Tracked",
      knownUnlocked > 0 ? `${knownUnlocked.toLocaleString()} unlocked` : `${summary.statsGames || 0} trophy games`,
      perfectCount > 0
        ? `${perfectCount} perfect 100% games`
        : "Click any game for full trophy list",
    ],
  ];

  for (const [label, value, sub] of cells) {
    const cell = document.createElement("div");
    cell.className = "kpi-cell";
    const l = document.createElement("div");
    l.className = "kpi-label";
    l.textContent = label;
    const vr = document.createElement("div");
    vr.className = "kpi-value-row";
    const v = document.createElement("span");
    v.className = "kpi-value mono";
    v.textContent = value;
    vr.appendChild(v);
    const s = document.createElement("div");
    s.className = "kpi-sub tabular";
    s.textContent = sub;
    cell.append(l, vr, s);
    kpi.appendChild(cell);
  }
  container.appendChild(kpi);

  // Controls Bar
  const controls = document.createElement("div");
  controls.className = "controls-bar";

  const searchField = document.createElement("div");
  searchField.className = "search-field";
  searchField.innerHTML = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "input";
  searchInput.placeholder = "Search Steam gamesâ€¦";
  searchInput.value = state.steamSearch;
  searchInput.addEventListener("input", (e) => {
    state.steamSearch = e.target.value;
    renderLibrary(libraryWrap, resultsMeta, games, onSelectGame);
  });
  searchField.appendChild(searchInput);

  const right = document.createElement("div");
  right.className = "controls-right";

  const filterSel = document.createElement("select");
  filterSel.className = "select";
  filterSel.setAttribute("aria-label", "Filter Steam games");
  const filterOptions = [
    ["all", "All Games"],
    ["played", "Played"],
    ["recent", "Played Recently"],
    ["stats", "With Achievements"],
    ["perfect", "100% Perfect"],
  ];
  for (const [val, lbl] of filterOptions) {
    const o = document.createElement("option");
    o.value = val;
    o.textContent = lbl;
    o.selected = state.steamFilter === val;
    filterSel.appendChild(o);
  }
  filterSel.addEventListener("change", (e) => {
    state.steamFilter = e.target.value;
    renderLibrary(libraryWrap, resultsMeta, games, onSelectGame);
  });

  const sortSel = document.createElement("select");
  sortSel.className = "select";
  sortSel.setAttribute("aria-label", "Sort Steam games");
  const sortOptions = [
    ["playtime-desc", "Most Played"],
    ["recent-desc", "Recently Played"],
    ["completion-desc", "Completion %"],
    ["name-asc", "Name (Aâ€“Z)"],
  ];
  for (const [val, lbl] of sortOptions) {
    const o = document.createElement("option");
    o.value = val;
    o.textContent = lbl;
    o.selected = state.steamSort === val;
    sortSel.appendChild(o);
  }
  sortSel.addEventListener("change", (e) => {
    state.steamSort = e.target.value;
    renderLibrary(libraryWrap, resultsMeta, games, onSelectGame);
  });

  const viewSeg = document.createElement("div");
  viewSeg.className = "segmented";
  const btnGrid = document.createElement("button");
  btnGrid.type = "button";
  btnGrid.className = `seg-btn ${state.steamViewMode === "grid" ? "active" : ""}`;
  btnGrid.textContent = "Grid";
  const btnList = document.createElement("button");
  btnList.type = "button";
  btnList.className = `seg-btn ${state.steamViewMode === "list" ? "active" : ""}`;
  btnList.textContent = "List";
  btnGrid.addEventListener("click", () => {
    state.steamViewMode = "grid";
    btnGrid.classList.add("active");
    btnList.classList.remove("active");
    renderLibrary(libraryWrap, resultsMeta, games, onSelectGame);
  });
  btnList.addEventListener("click", () => {
    state.steamViewMode = "list";
    btnList.classList.add("active");
    btnGrid.classList.remove("active");
    renderLibrary(libraryWrap, resultsMeta, games, onSelectGame);
  });
  viewSeg.append(btnGrid, btnList);

  right.append(filterSel, sortSel, viewSeg);
  controls.append(searchField, right);
  container.appendChild(controls);

  const resultsMeta = document.createElement("div");
  resultsMeta.className = "results-meta";
  container.appendChild(resultsMeta);

  const libraryWrap = document.createElement("div");
  container.appendChild(libraryWrap);

  renderLibrary(libraryWrap, resultsMeta, games, onSelectGame);
}

function renderLibrary(libraryWrap, resultsMeta, allGames, onSelectGame) {
  libraryWrap.innerHTML = "";
  const q = state.steamSearch.trim().toLowerCase();

  let filtered = allGames.filter((g) => {
    if (q && !g.name.toLowerCase().includes(q)) return false;
    if (state.steamFilter === "played" && !(g.playtimeForever > 0)) return false;
    if (state.steamFilter === "recent" && !(g.playtime2Weeks > 0)) return false;
    if (state.steamFilter === "stats" && !g.hasStats && !getGameSummary(g)) return false;
    if (state.steamFilter === "perfect" && !getGameSummary(g)?.isPerfect) return false;
    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    if (state.steamSort === "recent-desc") {
      if (b.playtime2Weeks !== a.playtime2Weeks) return b.playtime2Weeks - a.playtime2Weeks;
      const ta = a.lastPlayedAt ? Date.parse(a.lastPlayedAt) : 0;
      const tb = b.lastPlayedAt ? Date.parse(b.lastPlayedAt) : 0;
      if (tb !== ta) return tb - ta;
      return b.playtimeForever - a.playtimeForever;
    }
    if (state.steamSort === "completion-desc") {
      const pa = getGameSummary(a)?.pct ?? -1;
      const pb = getGameSummary(b)?.pct ?? -1;
      if (pb !== pa) return pb - pa;
      return b.playtimeForever - a.playtimeForever;
    }
    if (state.steamSort === "name-asc") {
      return a.name.localeCompare(b.name);
    }
    return b.playtimeForever - a.playtimeForever;
  });

  resultsMeta.textContent = `Showing ${filtered.length} of ${allGames.length} Steam games Â· Click any game to view achievements`;

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No Steam games match your current filters.</p>";
    libraryWrap.appendChild(empty);
    return;
  }

  if (state.steamViewMode === "list") {
    const list = document.createElement("div");
    list.className = "games-list";
    for (const g of filtered) {
      const sum = getGameSummary(g);
      const row = document.createElement("button");
      row.type = "button";
      row.className = "game-list-row";
      row.addEventListener("click", () => onSelectGame(g.appid));

      const img = document.createElement("img");
      img.className = "game-list-thumb";
      img.src = g.headerUrl;
      img.alt = g.name;
      img.loading = "lazy";
      img.onerror = () => {
        if (!img.dataset.coverProxyTried && state.liveApiUrl) {
          img.dataset.coverProxyTried = "1";
          img.src = `${state.liveApiUrl}/api/steam/cover?appid=${encodeURIComponent(g.appid)}`;
        }
      };

      const info = document.createElement("div");
      info.style.minWidth = "0";
      const t = document.createElement("div");
      t.className = "game-list-title";
      t.textContent = g.name;
      const sub = document.createElement("div");
      sub.className = "game-list-sub";
      sub.textContent = g.lastPlayedAt ? `Last played ${formatRelativeTime(g.lastPlayedAt)}` : "Never launched";
      info.append(t, sub);

      const play = document.createElement("div");
      play.className = "mono game-list-col-hide";
      play.style.fontSize = "12.5px";
      play.textContent = formatPlaytimeHours(g.playtimeForever);

      const prog = document.createElement("div");
      if (sum && sum.total > 0) {
        const ph = document.createElement("div");
        ph.className = "game-progress-head";
        ph.innerHTML = `<span>${sum.unlocked}/${sum.total}</span><span>${sum.isPerfect ? "100% â˜…" : `${sum.pct}%`}</span>`;
        const tr = document.createElement("div");
        tr.className = "progress-track";
        const fl = document.createElement("div");
        fl.className = `progress-fill ${sum.isPerfect ? "is-perfect" : "is-steam"}`;
        fl.style.width = `${sum.pct}%`;
        tr.appendChild(fl);
        prog.append(ph, tr);
      } else {
        const hint = document.createElement("span");
        hint.className = "vault-section-meta";
        hint.textContent = g.hasStats ? "View trophies â†’" : "Inspect";
        prog.appendChild(hint);
      }

      row.append(img, info, play, prog);
      list.appendChild(row);
    }
    libraryWrap.appendChild(list);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "games-grid";
  for (const g of filtered) {
    const sum = getGameSummary(g);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "game-card is-steam";
    card.addEventListener("click", () => onSelectGame(g.appid));

    const media = document.createElement("div");
    media.className = "game-card-media";
    const img = document.createElement("img");
    img.src = g.headerUrl;
    img.alt = g.name;
    img.loading = "lazy";
    img.onerror = () => {
      if (!img.dataset.coverProxyTried && state.liveApiUrl) {
        img.dataset.coverProxyTried = "1";
        img.src = `${state.liveApiUrl}/api/steam/cover?appid=${encodeURIComponent(g.appid)}`;
      } else if (!img.dataset.fallbackTried) {
        img.dataset.fallbackTried = "1";
        img.src = `https://cdn.cloudflare.steamstatic.com/steam/apps/${g.appid}/header.jpg`;
      } else {
        media.innerHTML = `<div class="game-card-media-fallback"></div>`;
        media.firstChild.textContent = g.name;
      }
    };
    media.appendChild(img);

    const topBadge = document.createElement("span");
    topBadge.className = `game-badge-top ${sum?.isPerfect ? "is-perfect" : ""}`;
    topBadge.textContent = sum?.isPerfect
      ? "100% â˜…"
      : formatPlaytimeHours(g.playtimeForever);
    media.appendChild(topBadge);

    if (g.playtime2Weeks > 0) {
      const recentBadge = document.createElement("span");
      recentBadge.className = "game-badge-platform";
      recentBadge.textContent = `${formatPlaytimeHours(g.playtime2Weeks)} (2w)`;
      media.appendChild(recentBadge);
    }

    const body = document.createElement("div");
    body.className = "game-card-body";

    const title = document.createElement("div");
    title.className = "game-card-title";
    title.textContent = g.name;

    const meta = document.createElement("div");
    meta.className = "game-card-meta";
    const leftM = document.createElement("span");
    leftM.className = "mono";
    leftM.textContent = formatPlaytimeHours(g.playtimeForever);
    const rightM = document.createElement("span");
    rightM.textContent = g.lastPlayedAt ? formatRelativeTime(g.lastPlayedAt) : "Unplayed";
    meta.append(leftM, rightM);

    body.append(title, meta);

    if (sum && sum.total > 0) {
      const progWrap = document.createElement("div");
      progWrap.className = "game-progress-wrap";
      const ph = document.createElement("div");
      ph.className = "game-progress-head";
      const pl = document.createElement("span");
      pl.textContent = `${sum.unlocked} / ${sum.total} trophies`;
      const pr = document.createElement("span");
      pr.textContent = `${sum.pct}%`;
      ph.append(pl, pr);
      const tr = document.createElement("div");
      tr.className = "progress-track";
      const fl = document.createElement("div");
      fl.className = `progress-fill ${sum.isPerfect ? "is-perfect" : "is-steam"}`;
      fl.style.width = `${sum.pct}%`;
      tr.appendChild(fl);
      progWrap.append(ph, tr);
      body.appendChild(progWrap);
    }

    card.append(media, body);
    grid.appendChild(card);
  }
  libraryWrap.appendChild(grid);
}
