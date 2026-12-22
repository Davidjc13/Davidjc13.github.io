import { state } from "../state.js?v=15";
import { buildXboxUrl } from "../router.js?v=15";
import {
  createIcon,
  formatRelativeTime,
  formatShortDate,
  isGenuineXboxGame,
  showToast,
} from "../utils.js?v=15";

export function createDemoXboxData() {
  const now = Date.now();
  const games = [
    {
      titleId: "2043073184",
      name: "Forza Horizon 5",
      displayImage: "",
      type: "Game",
      devices: ["XboxSeries", "PC"],
      currentGamerscore: 1450,
      maxGamerscore: 1500,
      earnedAchievements: 94,
      totalAchievements: 98,
      progressPercentage: 97,
      isCompleted: false,
      lastTimePlayed: new Date(now - 2 * 86400 * 1000).toISOString(),
    },
    {
      titleId: "1717113201",
      name: "Halo Infinite",
      displayImage: "",
      type: "Game",
      devices: ["XboxSeries", "XboxOne", "PC"],
      currentGamerscore: 1000,
      maxGamerscore: 1000,
      earnedAchievements: 119,
      totalAchievements: 119,
      progressPercentage: 100,
      isCompleted: true,
      lastTimePlayed: new Date(now - 9 * 86400 * 1000).toISOString(),
    },
    {
      titleId: "1805418723",
      name: "Hi-Fi RUSH",
      displayImage: "",
      type: "Game",
      devices: ["XboxSeries", "PC"],
      currentGamerscore: 820,
      maxGamerscore: 1000,
      earnedAchievements: 54,
      totalAchievements: 61,
      progressPercentage: 82,
      isCompleted: false,
      lastTimePlayed: new Date(now - 20 * 86400 * 1000).toISOString(),
    },
    {
      titleId: "1459668249",
      name: "Ori and the Will of the Wisps",
      displayImage: "",
      type: "Game",
      devices: ["XboxOne", "PC"],
      currentGamerscore: 1000,
      maxGamerscore: 1000,
      earnedAchievements: 37,
      totalAchievements: 37,
      progressPercentage: 100,
      isCompleted: true,
      lastTimePlayed: new Date(now - 42 * 86400 * 1000).toISOString(),
    },
    {
      titleId: "1297287135",
      name: "Halo: The Master Chief Collection",
      displayImage: "",
      type: "Game",
      devices: ["XboxOne", "XboxSeries", "PC"],
      currentGamerscore: 4210,
      maxGamerscore: 7000,
      earnedAchievements: 412,
      totalAchievements: 700,
      progressPercentage: 60,
      isCompleted: false,
      lastTimePlayed: new Date(now - 68 * 86400 * 1000).toISOString(),
    },
  ];

  const gamerscore = games.reduce((a, g) => a + g.currentGamerscore, 0);
  const totalMaxGamerscore = games.reduce((a, g) => a + g.maxGamerscore, 0);
  const totalAchievementsUnlocked = games.reduce((a, g) => a + g.earnedAchievements, 0);
  const completedGames = games.filter((g) => g.isCompleted).length;

  return {
    configured: true,
    isDemoXbox: true,
    fetchedAt: new Date(now).toISOString(),
    profile: {
      xuid: "2533274790000000",
      gamertag: state.xboxGamertag || "Davidjc4413",
      gamerpic: "",
      gamerscore,
      accountTier: "Gold",
      presenceState: "Online (Demo)",
      currentGame: "",
      profileUrl: `https://www.xbox.com/en-US/play/user/${encodeURIComponent(state.xboxGamertag || "Davidjc4413")}`,
    },
    summary: {
      gamerscore,
      totalGames: games.length,
      completedGames,
      totalAchievementsUnlocked,
      totalMaxGamerscore,
    },
    games,
  };
}

export function createDemoXboxAchievements(titleId) {
  const now = Date.now();
  const achievements = [
    {
      id: "x1",
      name: "Hall of Fame Legend",
      description: "Win every showcase event and finish the championship season in 1st place.",
      isSecret: false,
      achieved: true,
      inProgress: false,
      unlockTime: new Date(now - 4 * 86400 * 1000).toISOString(),
      gamerscore: 100,
      icon: "",
      globalPercent: 2.8,
      isRare: true,
      rarityTier: "ultra",
      requirements: [],
    },
    {
      id: "x2",
      name: "Unstoppable Streak",
      description: "Complete 10 consecutive challenges on the highest difficulty.",
      isSecret: false,
      achieved: true,
      inProgress: false,
      unlockTime: new Date(now - 14 * 86400 * 1000).toISOString(),
      gamerscore: 50,
      icon: "",
      globalPercent: 6.4,
      isRare: true,
      rarityTier: "rare",
      requirements: [],
    },
    {
      id: "x3",
      name: "Road Warrior",
      description: "Discover every landmark across the map.",
      isSecret: false,
      achieved: true,
      inProgress: false,
      unlockTime: new Date(now - 31 * 86400 * 1000).toISOString(),
      gamerscore: 30,
      icon: "",
      globalPercent: 22.1,
      isRare: false,
      rarityTier: "uncommon",
      requirements: [],
    },
    {
      id: "x4",
      name: "Collector Supreme",
      description: "Unlock 50 rare items across all campaigns.",
      isSecret: false,
      achieved: false,
      inProgress: true,
      unlockTime: "",
      gamerscore: 50,
      icon: "",
      globalPercent: 4.9,
      isRare: true,
      rarityTier: "ultra",
      requirements: [{ current: 38, target: 50 }],
    },
  ];

  const unlocked = achievements.filter((a) => a.achieved).length;
  const currentGamerscore = achievements.filter((a) => a.achieved).reduce((s, a) => s + a.gamerscore, 0);
  const maxGamerscore = achievements.reduce((s, a) => s + a.gamerscore, 0);
  return {
    configured: true,
    titleId: String(titleId),
    hasAchievements: true,
    fetchedAt: new Date(now).toISOString(),
    summary: {
      unlocked,
      total: achievements.length,
      pct: Math.round((unlocked / achievements.length) * 100),
      currentGamerscore,
      maxGamerscore,
      isCompleted: false,
      rareUnlocked: 2,
    },
    achievements,
  };
}

function formatDeviceLabel(devices) {
  if (!Array.isArray(devices) || !devices.length) return "Xbox";
  const mapped = devices.map((d) => {
    const s = String(d).toLowerCase();
    if (s.includes("scarlett") || s.includes("series")) return "Series X|S";
    if (s.includes("xboxone") || s === "durango") return "Xbox One";
    if (s.includes("xbox360")) return "Xbox 360";
    if (s.includes("win32") || s === "pc") return "PC";
    return d;
  });
  return [...new Set(mapped)].slice(0, 2).join(" Â· ");
}

function isPlayedXboxGame(game) {
  if (!game) return false;
  const devs = (game.devices || []).map((d) => String(d).toLowerCase());
  const isWin32Only = devs.length > 0 && devs.every((d) => d === "win32");
  return (
    !isWin32Only &&
    ((Number(game.currentGamerscore) || 0) > 0 || (Number(game.earnedAchievements) || 0) > 0)
  );
}

function isCatalogXboxTitle(game) {
  if (!game) return false;
  const devs = (game.devices || []).map((d) => String(d).toLowerCase());
  const isWin32Only = devs.length > 0 && devs.every((d) => d === "win32");
  return (
    !isWin32Only &&
    ((Number(game.maxGamerscore) || 0) > 0 ||
      (Number(game.earnedAchievements) || 0) > 0 ||
      (Number(game.totalAchievements) || 0) > 0)
  );
}

function matchesDeviceFilter(game, filter) {
  const devs = (game.devices || []).map((d) => String(d).toLowerCase());
  if (filter === "console-all") {
    return devs.some(
      (d) => d.includes("series") || d.includes("scarlett") || d.includes("xboxone") || d.includes("360")
    );
  }
  if (filter === "console") {
    return devs.some((d) => d.includes("series") || d.includes("scarlett") || d.includes("xboxone"));
  }
  if (filter === "pc") {
    return devs.some((d) => d === "pc") && isPlayedXboxGame(game);
  }
  if (filter === "x360") {
    return devs.some((d) => d.includes("360"));
  }
  return true;
}

function renderSetupView(container, { onEnterDemo, onRefresh }) {
  const card = document.createElement("div");
  card.className = "vault-setup-card";

  const head = document.createElement("div");
  head.className = "vault-setup-head";
  const left = document.createElement("div");
  const title = document.createElement("h2");
  title.className = "vault-setup-title";
  title.textContent = `Connect Xbox Vault (${state.xboxGamertag})`;
  const sub = document.createElement("p");
  sub.className = "vault-setup-sub";
  sub.textContent = state.xboxError
    ? `Worker notice: ${state.xboxError}`
    : "Add your free OpenXBL API Key to your Cloudflare Worker to load your live Xbox games, Gamerscore, and achievements.";
  left.append(title, sub);
  head.appendChild(left);

  const steps = document.createElement("ol");
  steps.className = "vault-setup-steps";
  steps.innerHTML = `
    <li>Go to <a href="https://xbl.io" target="_blank" rel="noopener">xbl.io</a> (OpenXBL) and sign in with your Microsoft / Xbox account (<code>${state.xboxGamertag}</code>).</li>
    <li>Copy your free-tier <strong>API Key</strong> (150 req/hr, no credit card needed).</li>
    <li>Update your Cloudflare Worker with the latest <code>worker/worker.js</code> and add secret <code>OPENXBL_API_KEY</code> under <strong>Settings &rarr; Variables and Secrets</strong>.</li>
    <li><em>Optional:</em> Run <code>sync-vault.bat</code> locally to export a static fallback snapshot to <code>data/xbox.json</code>.</li>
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

  const xblLink = document.createElement("a");
  xblLink.className = "btn btn-ghost";
  xblLink.href = "https://xbl.io";
  xblLink.target = "_blank";
  xblLink.rel = "noopener";
  xblLink.textContent = "Open xbl.io";
  xblLink.appendChild(createIcon("arrowUpRight", true));

  actions.append(demoBtn, retryBtn, xblLink);
  card.append(head, steps, actions);
  container.appendChild(card);
}

function renderTrophySpotlight(container, game, { onBack, onReloadTrophies }) {
  const titleId = String(game?.titleId || state.xboxSelectedTitleId);
  const achData = state.xboxAchievementsByTitle.get(titleId) || null;
  const gameName = game?.name || `Title ${titleId}`;

  const spotlight = document.createElement("div");
  spotlight.className = "game-spotlight";

  if (game?.displayImage) {
    const bg = document.createElement("div");
    bg.className = "game-spotlight-bg";
    bg.style.backgroundImage = `url("${game.displayImage}")`;
    spotlight.appendChild(bg);
  }

  const inner = document.createElement("div");
  inner.className = "game-spotlight-inner";

  const top = document.createElement("div");
  top.className = "spotlight-top";

  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.className = "btn btn-sm";
  backBtn.innerHTML = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg> All Xbox Games`;
  backBtn.addEventListener("click", onBack);

  const actions = document.createElement("div");
  actions.className = "spotlight-actions";
  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "btn btn-sm btn-primary";
  copyBtn.textContent = "Copy Link";
  copyBtn.addEventListener("click", async () => {
    const url = buildXboxUrl(titleId);
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied link for ${gameName}.`);
    } catch {
      showToast(url);
    }
  });
  actions.appendChild(copyBtn);
  top.append(backBtn, actions);

  const hero = document.createElement("div");
  hero.className = "game-spotlight-hero";

  if (game?.displayImage) {
    const img = document.createElement("img");
    img.className = "game-spotlight-cover is-xbox";
    img.src = game.displayImage;
    img.alt = gameName;
    img.onerror = () => { img.style.display = "none"; };
    hero.appendChild(img);
  }

  const info = document.createElement("div");
  info.className = "game-spotlight-info";
  const h2 = document.createElement("h2");
  h2.textContent = gameName;

  const meta = document.createElement("div");
  meta.className = "game-spotlight-meta";

  const curGs = achData?.summary?.currentGamerscore ?? game?.currentGamerscore ?? 0;
  const maxGs = achData?.summary?.maxGamerscore ?? game?.maxGamerscore ?? 0;
  const gsPill = document.createElement("span");
  gsPill.className = "vault-pill is-xbox";
  gsPill.textContent = maxGs ? `${curGs.toLocaleString()} / ${maxGs.toLocaleString()} G` : `${curGs.toLocaleString()} G`;
  meta.appendChild(gsPill);

  if (game?.devices?.length) {
    const devPill = document.createElement("span");
    devPill.className = "vault-pill";
    devPill.textContent = formatDeviceLabel(game.devices);
    meta.appendChild(devPill);
  }

  if (game?.lastTimePlayed) {
    const lp = document.createElement("span");
    lp.textContent = `Last played ${formatRelativeTime(game.lastTimePlayed)}`;
    meta.appendChild(lp);
  }

  info.append(h2, meta);

  const unlocked = achData?.summary?.unlocked ?? game?.earnedAchievements ?? 0;
  const total = achData?.summary?.total ?? game?.totalAchievements ?? 0;
  const pct =
    achData?.summary?.pct ??
    game?.progressPercentage ??
    (maxGs > 0 ? Math.round((curGs / maxGs) * 100) : 0);
  const isCompleted = Boolean(achData?.summary?.isCompleted ?? game?.isCompleted);

  const progWrap = document.createElement("div");
  progWrap.className = "game-spotlight-progress";
  const pHead = document.createElement("div");
  pHead.className = "game-progress-head";
  const leftTxt = document.createElement("span");
  leftTxt.textContent = total
    ? `${unlocked} / ${total} achievements unlocked${achData?.summary?.rareUnlocked ? ` Â· ${achData.summary.rareUnlocked} rare â™¦` : ""}`
    : `${unlocked} achievements unlocked`;
  const rightTxt = document.createElement("span");
  rightTxt.textContent = isCompleted ? "100% â˜… Completed" : `${pct}%`;
  pHead.append(leftTxt, rightTxt);

  const track = document.createElement("div");
  track.className = "progress-track";
  const fill = document.createElement("div");
  fill.className = `progress-fill ${isCompleted ? "is-perfect" : "is-xbox"}`;
  fill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  track.appendChild(fill);
  progWrap.append(pHead, track);
  info.appendChild(progWrap);

  hero.appendChild(info);
  inner.append(top, hero);
  spotlight.appendChild(inner);
  container.appendChild(spotlight);

  if (state.xboxAchievementsLoading && !achData) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    panel.innerHTML = `<div class="spinner"></div><p>Loading Xbox achievementsâ€¦</p>`;
    container.appendChild(panel);
    return;
  }

  if (state.xboxAchievementsError && !achData) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    const msg = document.createElement("p");
    msg.textContent = `Could not load achievements: ${state.xboxAchievementsError}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-sm";
    btn.style.marginTop = "10px";
    btn.textContent = "Retry";
    btn.addEventListener("click", () => onReloadTrophies(titleId, true));
    panel.append(msg, btn);
    container.appendChild(panel);
    return;
  }

  if (!achData || !achData.achievements?.length) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    panel.innerHTML = "<p>No individual achievements returned for this title.</p>";
    container.appendChild(panel);
    return;
  }

  // Filter & Sort Controls
  const controls = document.createElement("div");
  controls.className = "controls-bar";

  const searchField = document.createElement("div");
  searchField.className = "search-field";
  searchField.innerHTML = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "input";
  searchInput.placeholder = "Search achievementsâ€¦";
  searchInput.value = state.xboxTrophySearch;
  searchInput.addEventListener("input", (e) => {
    state.xboxTrophySearch = e.target.value;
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
    ["rare", "Rare â™¦"],
  ];
  for (const [val, lbl] of filterOpts) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `seg-btn ${state.xboxTrophyFilter === val ? "active" : ""}`;
    b.textContent = lbl;
    b.addEventListener("click", () => {
      state.xboxTrophyFilter = val;
      filterSeg.querySelectorAll("button").forEach((el) => el.classList.toggle("active", el === b));
      renderTrophyRows(listWrap, metaLine, achData.achievements);
    });
    filterSeg.appendChild(b);
  }

  const sortSel = document.createElement("select");
  sortSel.className = "select";
  sortSel.setAttribute("aria-label", "Sort Xbox achievements");
  const sortOpts = [
    ["unlocked-first", "Unlocked First"],
    ["unlock-date", "Recently Unlocked"],
    ["gamerscore", "Highest Gamerscore"],
    ["rarest", "Rarest First"],
  ];
  for (const [val, lbl] of sortOpts) {
    const o = document.createElement("option");
    o.value = val;
    o.textContent = lbl;
    o.selected = state.xboxTrophySort === val;
    sortSel.appendChild(o);
  }
  sortSel.addEventListener("change", (e) => {
    state.xboxTrophySort = e.target.value;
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
  const q = state.xboxTrophySearch.trim().toLowerCase();

  let filtered = allAchievements.filter((a) => {
    if (state.xboxTrophyFilter === "unlocked" && !a.achieved) return false;
    if (state.xboxTrophyFilter === "locked" && a.achieved) return false;
    if (state.xboxTrophyFilter === "rare" && !a.isRare) return false;
    if (q) {
      const hay = `${a.name} ${a.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    if (state.xboxTrophySort === "unlock-date") {
      const ta = a.unlockTime ? Date.parse(a.unlockTime) : 0;
      const tb = b.unlockTime ? Date.parse(b.unlockTime) : 0;
      if (tb !== ta) return tb - ta;
      return Number(b.achieved) - Number(a.achieved);
    }
    if (state.xboxTrophySort === "gamerscore") {
      if (b.gamerscore !== a.gamerscore) return b.gamerscore - a.gamerscore;
      return Number(b.achieved) - Number(a.achieved);
    }
    if (state.xboxTrophySort === "rarest") {
      const pa = a.globalPercent ?? 999;
      const pb = b.globalPercent ?? 999;
      if (pa !== pb) return pa - pb;
      return Number(b.achieved) - Number(a.achieved);
    }
    if (a.achieved !== b.achieved) return Number(b.achieved) - Number(a.achieved);
    return b.gamerscore - a.gamerscore;
  });

  metaLine.textContent = `Showing ${filtered.length} of ${allAchievements.length} achievements`;

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No Xbox achievements match your filters.</p>";
    listWrap.appendChild(empty);
    return;
  }

  for (const a of filtered) {
    const row = document.createElement("div");
    row.className = `trophy-row ${a.achieved ? "is-unlocked" : "is-locked"} is-${a.rarityTier || "common"}`;

    const iconWrap = document.createElement("div");
    iconWrap.className = "trophy-icon-wrap";
    if (a.icon) {
      const img = document.createElement("img");
      img.src = a.icon;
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

    if (a.isRare) {
      const rarePill = document.createElement("span");
      rarePill.className = "inv-pill is-warn";
      rarePill.textContent = "â™¦ Rare";
      titleRow.appendChild(rarePill);
    }
    if (a.isSecret) {
      const secPill = document.createElement("span");
      secPill.className = "inv-pill";
      secPill.textContent = "Secret";
      titleRow.appendChild(secPill);
    }

    const descEl = document.createElement("div");
    descEl.className = "trophy-desc";
    descEl.textContent = a.description || (a.achieved ? "Unlocked" : "Locked achievement");
    body.append(titleRow, descEl);

    // Partial progress bar for InProgress Xbox requirements
    if (!a.achieved && Array.isArray(a.requirements) && a.requirements.length) {
      const req = a.requirements[0];
      if (req.target > 0) {
        const pct = Math.min(100, Math.round((req.current / req.target) * 100));
        const reqWrap = document.createElement("div");
        reqWrap.className = "trophy-req-bar";
        const rh = document.createElement("div");
        rh.className = "game-progress-head";
        rh.innerHTML = `<span>Progress</span><span>${req.current} / ${req.target} (${pct}%)</span>`;
        const tr = document.createElement("div");
        tr.className = "progress-track";
        const fl = document.createElement("div");
        fl.className = "progress-fill is-xbox";
        fl.style.width = `${pct}%`;
        tr.appendChild(fl);
        reqWrap.append(rh, tr);
        body.appendChild(reqWrap);
      }
    }

    const right = document.createElement("div");
    right.className = "trophy-right";

    const gsPill = document.createElement("span");
    gsPill.className = "trophy-gs-pill";
    gsPill.textContent = `${a.gamerscore} G`;
    right.appendChild(gsPill);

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

    const statusDate = document.createElement("span");
    statusDate.className = "trophy-date";
    statusDate.textContent = a.unlockTime
      ? formatShortDate(a.unlockTime)
      : a.achieved
        ? "Unlocked"
        : a.inProgress
          ? "In Progress"
          : "Locked";
    right.appendChild(statusDate);

    row.append(iconWrap, body, right);
    listWrap.appendChild(row);
  }
}

export function renderXboxPanel({
  onSelectGame,
  onReloadTrophies,
  onRefresh,
  onEnterDemo,
  onExitDemo,
}) {
  const container = document.getElementById("xbox-container");
  if (!container) return;
  container.innerHTML = "";

  const data = state.xboxData;

  if (state.xboxLoading && !data && !state.xboxDemoMode) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    panel.innerHTML = `<div class="spinner"></div><p>Loading Xbox library for <strong>${state.xboxGamertag}</strong>â€¦</p>`;
    container.appendChild(panel);
    return;
  }

  const isUnconfigured =
    !state.xboxDemoMode && (!data || data.configured === false || !Array.isArray(data.games));

  if (isUnconfigured) {
    renderSetupView(container, { onEnterDemo, onRefresh });
    return;
  }

  if (state.xboxDemoMode) {
    const banner = document.createElement("div");
    banner.className = "notice-banner";
    const span = document.createElement("span");
    span.innerHTML = "<strong>Xbox Demo Mode:</strong> Previewing sample Xbox library &amp; achievements. Add <code>OPENXBL_API_KEY</code> in Cloudflare Worker to load your live Xbox profile.";
    const exitBtn = document.createElement("button");
    exitBtn.type = "button";
    exitBtn.className = "btn btn-sm";
    exitBtn.textContent = "Exit Demo";
    exitBtn.addEventListener("click", onExitDemo);
    banner.append(span, exitBtn);
    container.appendChild(banner);
  }

  // Game Trophy Spotlight Route (/vault/xbox/<titleId>)
  if (state.xboxSelectedTitleId) {
    const game =
      (data.games || []).find((g) => String(g.titleId) === String(state.xboxSelectedTitleId)) || null;
    renderTrophySpotlight(container, game, {
      onBack: () => onSelectGame(null),
      onReloadTrophies,
    });
    return;
  }

  const games = data.games || [];
  const genuineGames = games.filter(isPlayedXboxGame);
  const summary = data.summary || {};

  if (data.error || state.xboxError) {
    const notice = document.createElement("div");
    notice.className = "notice-banner notice-warn";
    const span = document.createElement("span");
    span.textContent = `Xbox notice: ${data.error || state.xboxError}`;
    notice.appendChild(span);
    container.appendChild(notice);
  } else if (games.length === 0) {
    const notice = document.createElement("div");
    notice.className = "notice-banner notice-warn";
    notice.innerHTML =
      `<span><strong>No Xbox games returned yet:</strong> Make sure you signed into <a href="https://xbl.io" target="_blank" rel="noopener" style="color:var(--accent)">xbl.io</a> with your Xbox account (<code>${state.xboxGamertag}</code>) and that your Xbox profile privacy allows viewing game history &amp; achievements.</span>`;
    container.appendChild(notice);
  }

  // KPI Strip (computed over genuine Xbox titles so Win32 non-Xbox apps don't skew counts/averages)
  const kpi = document.createElement("section");
  kpi.className = "kpi-strip";
  kpi.setAttribute("aria-label", "Xbox account summary");

  const kpiBase = genuineGames.length ? genuineGames : games;
  const avgPct = kpiBase.length
    ? Math.round(kpiBase.reduce((acc, g) => acc + (g.progressPercentage || 0), 0) / kpiBase.length)
    : 0;
  const completedCount = kpiBase.filter((g) => g.isCompleted).length;

  const cells = [
    [
      "Gamerscore",
      `${(summary.gamerscore || 0).toLocaleString()} G`,
      summary.totalMaxGamerscore
        ? `of ${summary.totalMaxGamerscore.toLocaleString()} G possible`
        : "Total earned",
    ],
    [
      "Xbox Games",
      kpiBase.length.toLocaleString(),
      `Avg completion ${avgPct}%`,
    ],
    [
      "Achievements",
      (summary.totalAchievementsUnlocked || 0).toLocaleString(),
      "Unlocked across library",
    ],
    [
      "100% Completed",
      String(completedCount),
      kpiBase.length ? `${Math.round((completedCount / kpiBase.length) * 100)}% of titles` : "â€”",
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
  searchInput.placeholder = "Search Xbox gamesâ€¦";
  searchInput.value = state.xboxSearch;
  searchInput.addEventListener("input", (e) => {
    state.xboxSearch = e.target.value;
    renderLibrary(libraryWrap, resultsMeta, games, onSelectGame);
  });
  searchField.appendChild(searchInput);

  const right = document.createElement("div");
  right.className = "controls-right";

  const filterSel = document.createElement("select");
  filterSel.className = "select";
  filterSel.setAttribute("aria-label", "Filter Xbox games");
  const filterOpts = [
    ["xbox-games", "Xbox Games (with Trophies)"],
    ["console-all", "Xbox Console Only"],
    ["console", "Xbox Series / One"],
    ["x360", "Xbox 360"],
    ["pc", "Xbox PC / Game Pass"],
    ["completed", "100% Completed"],
    ["inprogress", "In Progress"],
    ["xbox-catalog", "Xbox Catalog (incl. 0 G)"],
    ["all", "All Activity (incl. Win32)"],
  ];
  for (const [val, lbl] of filterOpts) {
    const o = document.createElement("option");
    o.value = val;
    o.textContent = lbl;
    o.selected = state.xboxFilter === val;
    filterSel.appendChild(o);
  }
  filterSel.addEventListener("change", (e) => {
    state.xboxFilter = e.target.value;
    renderLibrary(libraryWrap, resultsMeta, games, onSelectGame);
  });

  const sortSel = document.createElement("select");
  sortSel.className = "select";
  sortSel.setAttribute("aria-label", "Sort Xbox games");
  const sortOpts = [
    ["recent-desc", "Recently Played"],
    ["gs-desc", "Highest Gamerscore"],
    ["completion-desc", "Completion %"],
    ["name-asc", "Name (Aâ€“Z)"],
  ];
  for (const [val, lbl] of sortOpts) {
    const o = document.createElement("option");
    o.value = val;
    o.textContent = lbl;
    o.selected = state.xboxSort === val;
    sortSel.appendChild(o);
  }
  sortSel.addEventListener("change", (e) => {
    state.xboxSort = e.target.value;
    renderLibrary(libraryWrap, resultsMeta, games, onSelectGame);
  });

  const viewSeg = document.createElement("div");
  viewSeg.className = "segmented";
  const btnGrid = document.createElement("button");
  btnGrid.type = "button";
  btnGrid.className = `seg-btn ${state.xboxViewMode === "grid" ? "active" : ""}`;
  btnGrid.textContent = "Grid";
  const btnList = document.createElement("button");
  btnList.type = "button";
  btnList.className = `seg-btn ${state.xboxViewMode === "list" ? "active" : ""}`;
  btnList.textContent = "List";
  btnGrid.addEventListener("click", () => {
    state.xboxViewMode = "grid";
    btnGrid.classList.add("active");
    btnList.classList.remove("active");
    renderLibrary(libraryWrap, resultsMeta, games, onSelectGame);
  });
  btnList.addEventListener("click", () => {
    state.xboxViewMode = "list";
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
  const q = state.xboxSearch.trim().toLowerCase();

  let filtered = allGames.filter((g) => {
    if (q && !g.name.toLowerCase().includes(q)) return false;
    if (state.xboxFilter === "xbox-games" && !isPlayedXboxGame(g)) return false;
    if (state.xboxFilter === "xbox-catalog" && !isCatalogXboxTitle(g)) return false;
    if (state.xboxFilter === "completed" && (!isPlayedXboxGame(g) || !g.isCompleted)) return false;
    if (
      state.xboxFilter === "inprogress" &&
      (!isPlayedXboxGame(g) || g.isCompleted || g.currentGamerscore === 0)
    ) {
      return false;
    }
    if (
      ["console-all", "console", "pc", "x360"].includes(state.xboxFilter) &&
      (!isPlayedXboxGame(g) || !matchesDeviceFilter(g, state.xboxFilter))
    ) {
      return false;
    }
    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    if (state.xboxSort === "gs-desc") {
      if (b.currentGamerscore !== a.currentGamerscore) return b.currentGamerscore - a.currentGamerscore;
      return b.progressPercentage - a.progressPercentage;
    }
    if (state.xboxSort === "completion-desc") {
      if (b.progressPercentage !== a.progressPercentage) return b.progressPercentage - a.progressPercentage;
      return b.currentGamerscore - a.currentGamerscore;
    }
    if (state.xboxSort === "name-asc") {
      return a.name.localeCompare(b.name);
    }
    const ta = a.lastTimePlayed ? Date.parse(a.lastTimePlayed) : 0;
    const tb = b.lastTimePlayed ? Date.parse(b.lastTimePlayed) : 0;
    if (tb !== ta) return tb - ta;
    return b.currentGamerscore - a.currentGamerscore;
  });

  const playedCount = allGames.filter(isPlayedXboxGame).length;
  const catalogCount = allGames.filter(isCatalogXboxTitle).length;
  const denom =
    state.xboxFilter === "all"
      ? allGames.length
      : state.xboxFilter === "xbox-catalog"
        ? catalogCount
        : playedCount || allGames.length;
  resultsMeta.textContent = `Showing ${filtered.length} of ${denom} Xbox titles Â· Click any game to view achievements`;

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No Xbox games match your current filters.</p>";
    libraryWrap.appendChild(empty);
    return;
  }

  if (state.xboxViewMode === "list") {
    const list = document.createElement("div");
    list.className = "games-list";
    for (const g of filtered) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "game-list-row";
      row.addEventListener("click", () => onSelectGame(g.titleId));

      if (g.displayImage) {
        const img = document.createElement("img");
        img.className = "game-list-thumb";
        img.src = g.displayImage;
        img.alt = g.name;
        img.loading = "lazy";
        row.appendChild(img);
      } else {
        const fb = document.createElement("div");
        fb.className = "game-list-thumb";
        fb.style.display = "grid";
        fb.style.placeItems = "center";
        fb.style.fontSize = "11px";
        fb.style.color = "var(--xbox)";
        fb.textContent = "XBOX";
        row.appendChild(fb);
      }

      const info = document.createElement("div");
      info.style.minWidth = "0";
      const t = document.createElement("div");
      t.className = "game-list-title";
      t.textContent = g.name;
      const sub = document.createElement("div");
      sub.className = "game-list-sub";
      sub.textContent = `${formatDeviceLabel(g.devices)}${g.lastTimePlayed ? ` Â· ${formatRelativeTime(g.lastTimePlayed)}` : ""}`;
      info.append(t, sub);

      const gs = document.createElement("div");
      gs.className = "mono game-list-col-hide";
      gs.style.fontSize = "12.5px";
      gs.textContent = g.maxGamerscore
        ? `${g.currentGamerscore.toLocaleString()} / ${g.maxGamerscore.toLocaleString()} G`
        : `${g.currentGamerscore.toLocaleString()} G`;

      const prog = document.createElement("div");
      const ph = document.createElement("div");
      ph.className = "game-progress-head";
      const achText = g.totalAchievements
        ? `${g.earnedAchievements}/${g.totalAchievements}`
        : `${g.earnedAchievements} ach`;
      ph.innerHTML = `<span>${achText}</span><span>${g.isCompleted ? "100% â˜…" : `${g.progressPercentage}%`}</span>`;
      const tr = document.createElement("div");
      tr.className = "progress-track";
      const fl = document.createElement("div");
      fl.className = `progress-fill ${g.isCompleted ? "is-perfect" : "is-xbox"}`;
      fl.style.width = `${g.progressPercentage}%`;
      tr.appendChild(fl);
      prog.append(ph, tr);

      row.append(info, gs, prog);
      list.appendChild(row);
    }
    libraryWrap.appendChild(list);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "games-grid";
  for (const g of filtered) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "game-card is-xbox";
    card.addEventListener("click", () => onSelectGame(g.titleId));

    const media = document.createElement("div");
    media.className = "game-card-media";
    if (g.displayImage) {
      const img = document.createElement("img");
      img.src = g.displayImage;
      img.alt = g.name;
      img.loading = "lazy";
      img.onerror = () => {
        media.innerHTML = `<div class="game-card-media-fallback"></div>`;
        media.firstChild.textContent = g.name;
      };
      media.appendChild(img);
    } else {
      const fb = document.createElement("div");
      fb.className = "game-card-media-fallback";
      fb.textContent = g.name;
      media.appendChild(fb);
    }

    const devBadge = document.createElement("span");
    devBadge.className = "game-badge-platform";
    devBadge.textContent = formatDeviceLabel(g.devices);

    const gsBadge = document.createElement("span");
    gsBadge.className = `game-badge-top ${g.isCompleted ? "is-perfect" : ""}`;
    gsBadge.textContent = g.isCompleted
      ? "100% â˜…"
      : `${g.currentGamerscore.toLocaleString()} G`;
    media.append(devBadge, gsBadge);

    const body = document.createElement("div");
    body.className = "game-card-body";

    const title = document.createElement("div");
    title.className = "game-card-title";
    title.textContent = g.name;

    const meta = document.createElement("div");
    meta.className = "game-card-meta";
    const leftM = document.createElement("span");
    leftM.className = "mono";
    leftM.textContent = g.maxGamerscore
      ? `${g.currentGamerscore.toLocaleString()} / ${g.maxGamerscore.toLocaleString()} G`
      : `${g.currentGamerscore.toLocaleString()} G`;
    const rightM = document.createElement("span");
    rightM.textContent = g.lastTimePlayed ? formatRelativeTime(g.lastTimePlayed) : "Xbox";
    meta.append(leftM, rightM);

    const progWrap = document.createElement("div");
    progWrap.className = "game-progress-wrap";
    const ph = document.createElement("div");
    ph.className = "game-progress-head";
    const pl = document.createElement("span");
    pl.textContent = g.totalAchievements
      ? `${g.earnedAchievements} / ${g.totalAchievements} trophies`
      : `${g.earnedAchievements} trophies`;
    const pr = document.createElement("span");
    pr.textContent = `${g.progressPercentage}%`;
    ph.append(pl, pr);
    const tr = document.createElement("div");
    tr.className = "progress-track";
    const fl = document.createElement("div");
    fl.className = `progress-fill ${g.isCompleted ? "is-perfect" : "is-xbox"}`;
    fl.style.width = `${g.progressPercentage}%`;
    tr.appendChild(fl);
    progWrap.append(ph, tr);

    body.append(title, meta, progWrap);
    card.append(media, body);
    grid.appendChild(card);
  }
  libraryWrap.appendChild(grid);
}
