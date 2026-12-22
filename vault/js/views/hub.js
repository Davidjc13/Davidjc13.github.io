import { state } from "../state.js?v=15";
import {
  createIcon,
  formatPlaytimeHours,
  formatRelativeTime,
  formatTierLabel,
  getProfileIconUrl,
  isGenuineXboxGame,
} from "../utils.js?v=15";

function getLoLSkinCount() {
  const ownedSet = new Set((state.userData?.skinIds || []).map(Number));
  if (!state.championsById.size) return ownedSet.size;
  let count = 0;
  for (const champ of state.championsById.values()) {
    count += champ.skins.filter((s) => ownedSet.has(s.id)).length;
  }
  return count;
}

function getLoLRankLabel() {
  const solo = state.userData?.ranked?.solo;
  const flex = state.userData?.ranked?.flex;
  const r = solo?.tier ? solo : flex?.tier ? flex : null;
  if (!r) return "Unranked";
  const tier = formatTierLabel(r.tier);
  const high = ["master", "grandmaster", "challenger"].includes(r.tier.toLowerCase());
  return `${tier}${!high && r.division ? ` ${r.division}` : ""} Â· ${r.lp} LP`;
}

function makeKpiCell(label, value, sub, onClick = null) {
  const cell = document.createElement("div");
  cell.className = onClick ? "kpi-cell kpi-cell-clickable" : "kpi-cell";
  if (onClick) {
    cell.setAttribute("role", "button");
    cell.tabIndex = 0;
    cell.addEventListener("click", onClick);
    cell.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onClick();
      }
    });
  }

  const l = document.createElement("div");
  l.className = "kpi-label";
  l.textContent = label;

  const vRow = document.createElement("div");
  vRow.className = "kpi-value-row";
  const v = document.createElement("span");
  v.className = "kpi-value mono";
  v.textContent = value;
  vRow.appendChild(v);

  const s = document.createElement("div");
  s.className = "kpi-sub tabular";
  s.textContent = sub;

  cell.append(l, vRow, s);
  return cell;
}

function makeStatBox(label, value) {
  const box = document.createElement("div");
  box.className = "hub-stat";
  const l = document.createElement("div");
  l.className = "hub-stat-label";
  l.textContent = label;
  const v = document.createElement("div");
  v.className = "hub-stat-val mono";
  v.textContent = value;
  box.append(l, v);
  return box;
}

function makeVaultCard({
  cls,
  title,
  handle,
  avatarUrl,
  fallbackSvg,
  emblemCls,
  statusPillText,
  statusPillCls,
  stats,
  footerLeft,
  onOpen,
}) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = `hub-card ${cls}`;
  card.addEventListener("click", onOpen);

  const top = document.createElement("div");
  top.className = "hub-card-top";

  const brand = document.createElement("div");
  brand.className = "hub-card-brand";

  if (avatarUrl) {
    const img = document.createElement("img");
    img.className = "hub-card-avatar";
    img.src = avatarUrl;
    img.alt = title;
    img.onerror = () => {
      img.style.display = "none";
    };
    brand.appendChild(img);
  } else {
    const emb = document.createElement("div");
    emb.className = `vault-emblem ${emblemCls || ""}`;
    emb.innerHTML = fallbackSvg;
    brand.appendChild(emb);
  }

  const textWrap = document.createElement("div");
  textWrap.style.minWidth = "0";
  const nameEl = document.createElement("div");
  nameEl.className = "hub-card-name";
  nameEl.textContent = title;
  const handleEl = document.createElement("div");
  handleEl.className = "hub-card-handle";
  handleEl.textContent = handle;
  textWrap.append(nameEl, handleEl);
  brand.appendChild(textWrap);

  top.appendChild(brand);

  if (statusPillText) {
    const pill = document.createElement("span");
    pill.className = `vault-pill ${statusPillCls || ""}`;
    pill.textContent = statusPillText;
    top.appendChild(pill);
  }

  const statsGrid = document.createElement("div");
  statsGrid.className = "hub-card-stats";
  for (const [label, value] of stats) {
    statsGrid.appendChild(makeStatBox(label, value));
  }

  const footer = document.createElement("div");
  footer.className = "hub-card-footer";
  const fLeft = document.createElement("span");
  fLeft.textContent = footerLeft;
  const fCta = document.createElement("span");
  fCta.className = "hub-card-cta";
  fCta.textContent = "Open vault";
  fCta.appendChild(createIcon("arrowUpRight", true));
  footer.append(fLeft, fCta);

  card.append(top, statsGrid, footer);
  return card;
}

const STEAM_SVG = `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.98 2a10 10 0 0 0-9.66 7.45l5.37 2.22a2.78 2.78 0 0 1 1.57-.48c.08 0 .16 0 .24.01l2.39-3.46v-.05a3.7 3.7 0 1 1 3.7 3.7h-.09l-3.41 2.43c0 .08.01.15.01.23a2.79 2.79 0 0 1-5.53.55l-3.84-1.59A10 10 0 1 0 11.98 2zm-3.2 13.7-1.2-.5a2.1 2.1 0 0 0 3.88.14 2.1 2.1 0 0 0-1.15-2.74l-1.24-.51a1.54 1.54 0 1 1-.29 3.61zm6.81-5.55a2.47 2.47 0 1 0-2.47-2.47 2.47 2.47 0 0 0 2.47 2.47zm0-4.01a1.54 1.54 0 1 1-1.54 1.54 1.54 1.54 0 0 1 1.54-1.54z"/></svg>`;

const XBOX_SVG = `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm5.67 3.81A8.47 8.47 0 0 1 20.5 12a8.38 8.38 0 0 1-1.45 4.74c-.3-2.55-2.16-5.22-4.63-7.66 1.25-1.36 2.4-2.42 3.25-3.27zM12 3.5a8.42 8.42 0 0 1 4.1 1.07c-.87.64-2.18 1.72-4.1 3.36-1.92-1.64-3.23-2.72-4.1-3.36A8.42 8.42 0 0 1 12 3.5zM6.33 5.81c.85.85 2 1.91 3.25 3.27-2.47 2.44-4.33 5.11-4.63 7.66A8.38 8.38 0 0 1 3.5 12a8.47 8.47 0 0 1 2.83-6.19zM12 20.5a8.44 8.44 0 0 1-5.65-2.17c.5-2.15 2.44-4.76 5.65-7.41 3.21 2.65 5.15 5.26 5.65 7.41A8.44 8.44 0 0 1 12 20.5z"/></svg>`;

const SPOTIFY_SVG = `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12S6.2 22.5 12 22.5 22.5 17.8 22.5 12 17.8 1.5 12 1.5zm4.81 15.14a.75.75 0 0 1-1.03.25c-2.83-1.73-6.39-2.12-10.58-1.16a.75.75 0 1 1-.33-1.46c4.59-1.05 8.53-.6 11.69 1.34a.75.75 0 0 1 .25 1.03zm1.47-3.27a.94.94 0 0 1-1.29.31c-3.24-1.99-8.18-2.57-12.01-1.41a.94.94 0 0 1-.54-1.8c4.37-1.33 9.81-.68 13.53 1.61a.94.94 0 0 1 .31 1.29zm.13-3.4c-3.88-2.3-10.29-2.51-14-1.39a1.12 1.12 0 1 1-.65-2.15c4.26-1.29 11.33-1.04 15.79 1.61a1.12 1.12 0 0 1-1.14 1.93z"/></svg>`;

export function renderHubPanel({ onOpenVault, onSelectSteamGame, onSelectXboxGame }) {
  const container = document.getElementById("hub-container");
  if (!container) return;
  container.innerHTML = "";

  const lolSkins = getLoLSkinCount();
  const lolName = state.userData?.summoner || "david#papÃ¡";
  const lolRank = getLoLRankLabel();
  const lolMatches = Array.isArray(state.userData?.matches) ? state.userData.matches : [];
  const lolWins = lolMatches.filter((m) => m.win).length;

  const steamReady = Boolean(state.steamData?.configured && Array.isArray(state.steamData.games));
  const steamGames = steamReady ? state.steamData.games : [];
  const steamPlaytime = steamReady ? state.steamData.summary?.totalPlaytimeMinutes || 0 : 0;
  const steamProfile = steamReady ? state.steamData.profile : null;

  const xboxReady = Boolean(state.xboxData?.configured && Array.isArray(state.xboxData.games));
  const xboxGames = xboxReady
    ? state.xboxData.games.filter((g) => {
        const devs = (g.devices || []).map((d) => String(d).toLowerCase());
        const isWin32Only = devs.length > 0 && devs.every((d) => d === "win32");
        return !isWin32Only && ((Number(g.currentGamerscore) || 0) > 0 || (Number(g.earnedAchievements) || 0) > 0);
      })
    : [];
  const xboxGs = xboxReady ? state.xboxData.summary?.gamerscore || 0 : 0;
  const xboxTrophies = xboxReady ? state.xboxData.summary?.totalAchievementsUnlocked || 0 : 0;
  const xboxProfile = xboxReady ? state.xboxData.profile : null;

  // Header Intro
  const hero = document.createElement("div");
  hero.className = "hub-hero";
  const heroLeft = document.createElement("div");
  const title = document.createElement("h2");
  title.className = "hub-title";
  title.textContent = "Personal Game Vault";
  const sub = document.createElement("p");
  sub.className = "hub-subtitle";
  sub.textContent = "Unified archive of League of Legends cosmetics, Steam & Xbox achievements, and live Spotify Wrapped.";
  heroLeft.append(title, sub);
  hero.appendChild(heroLeft);
  container.appendChild(hero);

  // Cross-Vault KPI Strip
  const kpi = document.createElement("section");
  kpi.className = "kpi-strip";
  kpi.setAttribute("aria-label", "Vault summary");

  const totalLibraryGames = (steamReady ? steamGames.length : 0) + (xboxReady ? xboxGames.length : 0);
  const gamesSub =
    steamReady && xboxReady
      ? `${steamGames.length} Steam Â· ${xboxGames.length} Xbox`
      : steamReady
        ? `${steamGames.length} Steam Â· Xbox pending`
        : xboxReady
          ? `Steam pending Â· ${xboxGames.length} Xbox`
          : "Connect Steam & Xbox API keys";

  kpi.append(
    makeKpiCell(
      "Game Libraries",
      steamReady || xboxReady ? `${totalLibraryGames.toLocaleString()} games` : "Setup needed",
      gamesSub,
      () => onOpenVault(steamReady ? "steam" : "xbox")
    ),
    makeKpiCell(
      "Xbox Gamerscore",
      xboxReady ? `${xboxGs.toLocaleString()} G` : "â€”",
      xboxReady
        ? `${xboxTrophies.toLocaleString()} achievements Â· ${state.xboxData.summary?.completedGames || 0} completed`
        : `Gamertag: ${state.xboxGamertag}`,
      () => onOpenVault("xbox")
    ),
    makeKpiCell(
      "Steam Playtime",
      steamReady ? formatPlaytimeHours(steamPlaytime) : "â€”",
      steamReady
        ? `${state.steamData.summary?.playedGames || 0} played Â· ${formatPlaytimeHours(state.steamData.summary?.recent2WeeksMinutes || 0)} last 2w`
        : `Profile: ${state.steamVanity}`,
      () => onOpenVault("steam")
    ),
    makeKpiCell(
      "LoL Collection",
      `${lolSkins.toLocaleString()} skins`,
      lolMatches.length ? `${lolRank} Â· ${lolWins}W ${lolMatches.length - lolWins}L recent` : lolRank,
      () => onOpenVault("lol")
    )
  );
  container.appendChild(kpi);

  // Three Platform Vault Cards
  const grid = document.createElement("section");
  grid.className = "hub-grid";
  grid.setAttribute("aria-label", "Vault platforms");

  // 1. League of Legends Card
  const inv = state.inventoryData;
  const lolChromas = inv?.chromas?.length || 0;
  grid.appendChild(
    makeVaultCard({
      cls: "is-lol",
      title: "League of Legends",
      handle: lolName,
      avatarUrl: getProfileIconUrl(state.userData?.profileIconId),
      statusPillText: state.liveGame?.inGame ? "In Game" : state.userData?.region || "EUW",
      statusPillCls: state.liveGame?.inGame ? "is-live" : "",
      stats: [
        ["Skins Owned", lolSkins.toLocaleString()],
        ["Rank", lolRank],
        ["Chromas", lolChromas ? lolChromas.toLocaleString() : "â€”"],
        ["Recent Form", lolMatches.length ? `${lolWins}W ${lolMatches.length - lolWins}L` : "â€”"],
      ],
      footerLeft: state.userData?.syncedAt
        ? `Synced ${formatRelativeTime(state.userData.syncedAt)}`
        : "Skins, Inventory, Matches & Live",
      onOpen: () => onOpenVault("lol"),
    })
  );

  // 2. Steam Card
  const steamStatusText = steamReady
    ? steamProfile?.currentGame
      ? `Playing ${steamProfile.currentGame}`
      : steamProfile?.level
        ? `Lv ${steamProfile.level}`
        : state.steamDemoMode
          ? "Demo"
          : "Live"
    : state.steamLoading
      ? "Loadingâ€¦"
      : "Setup";

  grid.appendChild(
    makeVaultCard({
      cls: "is-steam",
      title: "Steam",
      handle: steamProfile?.personaName ? `${steamProfile.personaName} (${state.steamVanity})` : state.steamVanity,
      avatarUrl: steamProfile?.avatar || "",
      fallbackSvg: STEAM_SVG,
      emblemCls: "is-steam",
      statusPillText: steamStatusText,
      statusPillCls: steamProfile?.currentGame ? "is-live" : "is-steam",
      stats: [
        ["Owned Games", steamReady ? steamGames.length.toLocaleString() : "â€”"],
        ["Total Playtime", steamReady ? formatPlaytimeHours(steamPlaytime) : "â€”"],
        [
          "Last 2 Weeks",
          steamReady ? formatPlaytimeHours(state.steamData.summary?.recent2WeeksMinutes || 0) : "â€”",
        ],
        [
          "Top Game",
          steamReady && steamGames[0] ? steamGames[0].name : "Games & Trophies",
        ],
      ],
      footerLeft: steamReady
        ? state.steamDemoMode
          ? "Viewing demo preview"
          : `Updated ${formatRelativeTime(state.steamData.fetchedAt)}`
        : "Add STEAM_API_KEY or preview demo",
      onOpen: () => onOpenVault("steam"),
    })
  );

  // 3. Xbox Card
  const xboxStatusText = xboxReady
    ? xboxProfile?.currentGame
      ? `Playing ${xboxProfile.currentGame}`
      : state.xboxDemoMode
        ? "Demo"
        : `${xboxGs.toLocaleString()} G`
    : state.xboxLoading
      ? "Loadingâ€¦"
      : "Setup";

  grid.appendChild(
    makeVaultCard({
      cls: "is-xbox",
      title: "Xbox",
      handle: xboxProfile?.gamertag || state.xboxGamertag,
      avatarUrl: xboxProfile?.gamerpic || "",
      fallbackSvg: XBOX_SVG,
      emblemCls: "is-xbox",
      statusPillText: xboxStatusText,
      statusPillCls: xboxProfile?.currentGame ? "is-live" : "is-xbox",
      stats: [
        ["Gamerscore", xboxReady ? `${xboxGs.toLocaleString()} G` : "â€”"],
        ["Games Played", xboxReady ? xboxGames.length.toLocaleString() : "â€”"],
        ["Achievements", xboxReady ? xboxTrophies.toLocaleString() : "â€”"],
        [
          "100% Completed",
          xboxReady ? String(state.xboxData.summary?.completedGames || 0) : "â€”",
        ],
      ],
      footerLeft: xboxReady
        ? state.xboxDemoMode
          ? "Viewing demo preview"
          : `Updated ${formatRelativeTime(state.xboxData.fetchedAt)}`
        : "Add OPENXBL_API_KEY or preview demo",
      onOpen: () => onOpenVault("xbox"),
    })
  );

  // 4. Spotify Wrapped Card
  const spData = state.spotifyDetails || state.spotifyNow;
  const spReady = Boolean(spData?.configured);
  const spTrack = spData?.track || null;
  const spProfile = spData?.profile || null;
  const spTopArtist = state.spotifyDetails?.topArtists?.[0]?.name || "";
  const spTopSong = state.spotifyDetails?.topTracks?.[0]?.name || "";
  const spStatusText = spReady
    ? spData.isPlaying
      ? "Listening"
      : state.spotifyDemoMode
        ? "Demo"
        : "Wrapped"
    : state.spotifyLoading
      ? "Loadingâ€¦"
      : "Setup";

  grid.appendChild(
    makeVaultCard({
      cls: "is-spotify",
      title: "Spotify Wrapped",
      handle: spProfile?.displayName || "Today Â· Week Â· Month Â· 6M Â· All Time",
      avatarUrl: spTrack?.albumArtSmall || spTrack?.albumArt || spProfile?.image || "",
      fallbackSvg: SPOTIFY_SVG,
      emblemCls: "is-spotify",
      statusPillText: spStatusText,
      statusPillCls: spData?.isPlaying ? "is-live" : "is-spotify",
      stats: [
        [
          spData?.isPlaying ? "Now Playing" : "Last Played",
          spReady && spTrack ? spTrack.name : "â€”",
        ],
        [
          "Artist",
          spReady && spTrack?.artists?.length ? spTrack.artists[0] : spTopArtist || "â€”",
        ],
        [
          "Top Artist",
          spTopArtist || (spReady ? "Open Wrapped" : "â€”"),
        ],
        [
          spTopSong ? "Top Song" : "Wrapped Periods",
          spTopSong || "Today Â· 1W Â· 1M Â· 6M Â· All",
        ],
      ],
      footerLeft: spReady
        ? state.spotifyDemoMode
          ? "Viewing demo preview"
          : spData.isPlaying
            ? "Live on Spotify"
            : spData.playedAt
              ? `Last played ${formatRelativeTime(spData.playedAt)}`
              : "Today, Week, Month, 6M & All Time"
        : "Connect Spotify to unlock Wrapped",
      onOpen: () => onOpenVault("spotify"),
    })
  );

  container.appendChild(grid);

  // Cross-Platform Recently Played Strip (shown when Steam or Xbox has data)
  const recentItems = [];
  if (steamReady) {
    const steamRecent = (state.steamData.recentGames?.length ? state.steamData.recentGames : steamGames).slice(0, 4);
    for (const g of steamRecent) {
      recentItems.push({
        platform: "Steam",
        appid: g.appid,
        cls: "is-steam",
        title: g.name,
        image: g.headerUrl,
        badge: g.playtime2Weeks
          ? `${formatPlaytimeHours(g.playtime2Weeks)} (2w)`
          : formatPlaytimeHours(g.playtimeForever),
        metaLeft: formatPlaytimeHours(g.playtimeForever) + " total",
        metaRight: g.achievementSummary
          ? `${g.achievementSummary.unlocked}/${g.achievementSummary.total} trophies`
          : "View trophies",
        pct: g.achievementSummary ? g.achievementSummary.pct : null,
        onClick: () => onSelectSteamGame(g.appid),
      });
    }
  }
  if (xboxReady) {
    for (const g of xboxGames.slice(0, 4)) {
      recentItems.push({
        platform: "Xbox",
        cls: "is-xbox",
        title: g.name,
        image: g.displayImage,
        badge: `${g.currentGamerscore}/${g.maxGamerscore} G`,
        metaLeft: g.lastTimePlayed ? formatRelativeTime(g.lastTimePlayed) : g.devices[0] || "Xbox",
        metaRight: `${g.earnedAchievements} trophies Â· ${g.progressPercentage}%`,
        pct: g.progressPercentage,
        onClick: () => onSelectXboxGame(g.titleId),
      });
    }
  }

  if (recentItems.length) {
    const recentSec = document.createElement("section");
    recentSec.className = "hub-recent-section";

    const head = document.createElement("div");
    head.className = "vault-section-head";
    const hTitle = document.createElement("h3");
    hTitle.className = "vault-section-title";
    hTitle.textContent = "Recent Games & Trophy Progress";
    const hMeta = document.createElement("span");
    hMeta.className = "vault-section-meta";
    hMeta.textContent = "Click any title to inspect achievements";
    head.append(hTitle, hMeta);
    recentSec.appendChild(head);

    const rGrid = document.createElement("div");
    rGrid.className = "hub-recent-grid";
    for (const item of recentItems.slice(0, 8)) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `game-card ${item.cls}`;
      card.addEventListener("click", item.onClick);

      const media = document.createElement("div");
      media.className = "game-card-media";
      if (item.image) {
        const img = document.createElement("img");
        img.src = item.image;
        img.alt = item.title;
        img.loading = "lazy";
        img.onerror = () => {
          if (item.platform === "Steam" && item.appid && !img.dataset.coverProxyTried && state.liveApiUrl) {
            img.dataset.coverProxyTried = "1";
            img.src = `${state.liveApiUrl}/api/steam/cover?appid=${encodeURIComponent(item.appid)}`;
          } else {
            media.innerHTML = `<div class="game-card-media-fallback"></div>`;
            media.firstChild.textContent = item.title;
          }
        };
        media.appendChild(img);
      } else {
        const fb = document.createElement("div");
        fb.className = "game-card-media-fallback";
        fb.textContent = item.title;
        media.appendChild(fb);
      }

      const pTag = document.createElement("span");
      pTag.className = "game-badge-platform";
      pTag.textContent = item.platform;
      const bTag = document.createElement("span");
      bTag.className = `game-badge-top ${item.pct === 100 ? "is-perfect" : ""}`;
      bTag.textContent = item.badge;
      media.append(pTag, bTag);

      const body = document.createElement("div");
      body.className = "game-card-body";
      const tEl = document.createElement("div");
      tEl.className = "game-card-title";
      tEl.textContent = item.title;
      const mEl = document.createElement("div");
      mEl.className = "game-card-meta";
      const ml = document.createElement("span");
      ml.textContent = item.metaLeft;
      const mr = document.createElement("span");
      mr.className = "mono";
      mr.textContent = item.metaRight;
      mEl.append(ml, mr);
      body.append(tEl, mEl);

      if (item.pct !== null) {
        const track = document.createElement("div");
        track.className = "progress-track";
        const fill = document.createElement("div");
        fill.className = `progress-fill ${item.pct === 100 ? "is-perfect" : item.cls}`;
        fill.style.width = `${item.pct}%`;
        track.appendChild(fill);
        body.appendChild(track);
      }

      card.append(media, body);
      rGrid.appendChild(card);
    }

    recentSec.appendChild(rGrid);
    container.appendChild(recentSec);
  }
}
