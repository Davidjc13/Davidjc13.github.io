import { CDRAGON_RANK_CREST_BASE, getSpotifyProfileInfo, state } from "../state.js?v=15";
import {
  formatAccountAgeCompact,
  formatPlaytimeHours,
  formatRelativeTime,
  formatTierLabel,
  formatTrackMs,
  getProfileIconUrl,
  isGenuineXboxGame,
  safeExternalUrl,
} from "../utils.js?v=15";

function formatRankSummary(rankObj) {
  if (!rankObj || !rankObj.tier) {
    return { tierText: "Unranked", subText: "No ranked games", crestUrl: "" };
  }
  const tierLower = rankObj.tier.toLowerCase();
  const tierNice = formatTierLabel(rankObj.tier);
  const highTier = ["master", "grandmaster", "challenger"].includes(tierLower);
  const divStr = !highTier && rankObj.division ? ` ${rankObj.division}` : "";
  const wins = Number(rankObj.wins) || 0;
  const losses = Number(rankObj.losses) || 0;
  const total = wins + losses;
  const wr = total > 0 ? Math.round((wins / total) * 100) : 0;

  return {
    tierText: `${tierNice}${divStr} Â· ${rankObj.lp} LP`,
    subText: total > 0 ? `${wins}W ${losses}L Â· ${wr}% WR` : "Placements",
    crestUrl: `${CDRAGON_RANK_CREST_BASE}/${tierLower}.svg`,
  };
}

function applyCrest(imgEl, url) {
  if (!imgEl) return;
  if (!url) {
    imgEl.classList.add("hidden");
    return;
  }
  imgEl.src = url;
  imgEl.classList.remove("hidden");
  imgEl.onerror = () => imgEl.classList.add("hidden");
}

export function getSpotifyLiveProgressMs(sp) {
  if (!sp || !sp.track || !sp.isLiveNow) return 0;
  const base = Number(sp.progressMs) || 0;
  const dur = Number(sp.track.durationMs) || 0;
  if (!sp.isPlaying) return Math.min(dur || base, base);
  const elapsed = Math.max(0, Date.now() - (state.spotifyFetchedAtMs || Date.now()));
  return dur > 0 ? Math.min(dur, base + elapsed) : base + elapsed;
}

export function updateSpotifyProgressVisuals(onTrackEnded) {
  const sp = state.spotifyNow;
  const progBar = document.getElementById("sp-compact-progress");
  const progFill = document.getElementById("sp-compact-progress-fill");
  const timeEl = document.getElementById("sp-compact-time");

  if (!sp || !sp.track || !sp.isLiveNow || !(sp.track.durationMs > 0)) {
    progBar?.classList.add("hidden");
    if (timeEl) timeEl.classList.add("hidden");
    return;
  }

  const dur = Number(sp.track.durationMs);
  const cur = getSpotifyLiveProgressMs(sp);
  const pct = Math.min(100, Math.max(0, (cur / dur) * 100));

  progBar?.classList.remove("hidden");
  if (progFill) progFill.style.width = `${pct.toFixed(2)}%`;
  if (timeEl) {
    timeEl.textContent = `${formatTrackMs(cur)} / ${formatTrackMs(dur)}`;
    timeEl.classList.remove("hidden");
  }

  // Sync hero progress bar in Spotify tab when active
  const heroElapsed = document.getElementById("spotify-hero-elapsed");
  const heroFill = document.getElementById("spotify-hero-progress-fill");
  const heroDur = document.getElementById("spotify-hero-duration");
  if (heroElapsed && heroFill && heroDur) {
    heroElapsed.textContent = formatTrackMs(cur);
    heroDur.textContent = formatTrackMs(dur);
    heroFill.style.width = `${pct.toFixed(2)}%`;
  }

  if (sp.isPlaying && !state.spotifyDemoMode && cur >= dur && !state.spotifyAutoRefreshPending) {
    state.spotifyAutoRefreshPending = true;
    setTimeout(() => {
      state.spotifyAutoRefreshPending = false;
      if (!document.hidden && onTrackEnded) onTrackEnded();
    }, 1600);
  }
}

export function syncSpotifyTicker(onTrackEnded) {
  if (state.spotifyTickTimer) {
    clearInterval(state.spotifyTickTimer);
    state.spotifyTickTimer = null;
  }
  const sp = state.spotifyNow;
  if (sp && sp.isPlaying && sp.isLiveNow && sp.track && sp.track.durationMs > 0) {
    state.spotifyTickTimer = setInterval(() => updateSpotifyProgressVisuals(onTrackEnded), 1000);
  }
}

export function renderLiveIndicators() {
  const inGame = Boolean(state.liveGame?.inGame);
  const tabLiveDot = document.getElementById("tab-live-dot");
  const vaultLolDot = document.getElementById("vault-lol-dot");
  const refreshBtn = document.getElementById("refresh-live-btn");
  const livePill = document.getElementById("live-status-pill");

  tabLiveDot?.classList.toggle("hidden", !inGame);
  vaultLolDot?.classList.toggle("hidden", !inGame);
  refreshBtn?.classList.toggle("hidden", !state.liveApiUrl && !state.discordUserId);

  if (livePill) {
    if (inGame) {
      livePill.innerHTML = `<span class="status-dot is-live"></span>In Game`;
      livePill.classList.remove("hidden");
    } else {
      livePill.classList.add("hidden");
    }
  }
}

export function renderVaultIdentityAndNav() {
  const v = state.activeVault || "hub";
  document.getElementById("identity-hub")?.classList.toggle("hidden", v !== "hub" && v !== "spotify");
  document.getElementById("identity-lol")?.classList.toggle("hidden", v !== "lol");
  document.getElementById("identity-steam")?.classList.toggle("hidden", v !== "steam");
  document.getElementById("identity-xbox")?.classList.toggle("hidden", v !== "xbox");

  // Update Hub subtitle with live counts
  const hubSub = document.getElementById("hub-header-sub");
  if (hubSub) {
    const bits = [];
    const steamGames = state.steamData?.configured ? state.steamData.games?.length || 0 : 0;
    const xboxGames = state.xboxData?.configured ? (state.xboxData.games || []).filter(isGenuineXboxGame).length : 0;
    const xboxGs = state.xboxData?.configured ? state.xboxData.summary?.gamerscore || 0 : 0;
    if (steamGames) bits.push(`${steamGames} Steam games`);
    if (xboxGames) bits.push(`${xboxGs.toLocaleString()} G Xbox`);
    hubSub.textContent = bits.length ? bits.join(" Â· ") : "Games, skins & trophies across platforms";
  }

  // Update Steam compact header
  const steamReady = Boolean(state.steamData?.configured && Array.isArray(state.steamData.games));
  const steamProfile = steamReady ? state.steamData.profile : null;
  const steamAvatar = document.getElementById("steam-header-avatar");
  const steamFallback = document.getElementById("steam-header-fallback");
  const steamLevel = document.getElementById("steam-header-level");
  const steamName = document.getElementById("steam-header-name");
  const steamStatus = document.getElementById("steam-header-status");
  const steamMeta = document.getElementById("steam-header-meta");
  const steamLink = document.getElementById("steam-header-link");

  if (steamName) {
    steamName.textContent = steamProfile?.personaName || state.steamVanity || "sassygauss";
  }
  if (steamProfile?.avatar && steamAvatar) {
    steamAvatar.src = steamProfile.avatar;
    steamAvatar.classList.remove("hidden");
    steamFallback?.classList.add("hidden");
    steamAvatar.onerror = () => {
      steamAvatar.classList.add("hidden");
      steamFallback?.classList.remove("hidden");
    };
  } else {
    steamAvatar?.classList.add("hidden");
    steamFallback?.classList.remove("hidden");
  }
  if (steamLevel) {
    if (steamProfile?.level) {
      steamLevel.textContent = `Lv${steamProfile.level}`;
      steamLevel.classList.remove("hidden");
    } else {
      steamLevel.classList.add("hidden");
    }
  }
  if (steamStatus) {
    if (steamProfile?.currentGame) {
      steamStatus.textContent = `Playing ${steamProfile.currentGame}`;
      steamStatus.className = "vault-pill is-live";
    } else if (state.steamDemoMode) {
      steamStatus.textContent = "Demo";
      steamStatus.className = "vault-pill";
    } else if (steamProfile?.statusLabel && steamProfile.statusLabel !== "Offline") {
      steamStatus.textContent = steamProfile.statusLabel;
      steamStatus.className = "vault-pill is-live";
    } else {
      steamStatus.classList.add("hidden");
    }
  }
  if (steamMeta) {
    steamMeta.textContent = steamReady
      ? `${state.steamData.games.length} games Â· ${formatPlaytimeHours(state.steamData.summary?.totalPlaytimeMinutes || 0)} played`
      : "Steam library & achievements";
  }
  if (steamLink) {
    const safeUrl = safeExternalUrl(steamProfile?.profileUrl || state.steamProfileUrl);
    if (safeUrl) steamLink.href = safeUrl;
    steamLink.textContent = `steamcommunity.com/id/${state.steamVanity || "sassygauss"}`;
  }

  // Update Xbox compact header
  const xboxReady = Boolean(state.xboxData?.configured && Array.isArray(state.xboxData.games));
  const xboxProfile = xboxReady ? state.xboxData.profile : null;
  const xboxAvatar = document.getElementById("xbox-header-avatar");
  const xboxFallback = document.getElementById("xbox-header-fallback");
  const xboxName = document.getElementById("xbox-header-name");
  const xboxGs = document.getElementById("xbox-header-gs");
  const xboxStatus = document.getElementById("xbox-header-status");
  const xboxMeta = document.getElementById("xbox-header-meta");

  if (xboxName) {
    xboxName.textContent = xboxProfile?.gamertag || state.xboxGamertag || "Davidjc4413";
  }
  if (xboxProfile?.gamerpic && xboxAvatar) {
    xboxAvatar.src = xboxProfile.gamerpic;
    xboxAvatar.classList.remove("hidden");
    xboxFallback?.classList.add("hidden");
    xboxAvatar.onerror = () => {
      xboxAvatar.classList.add("hidden");
      xboxFallback?.classList.remove("hidden");
    };
  } else {
    xboxAvatar?.classList.add("hidden");
    xboxFallback?.classList.remove("hidden");
  }
  if (xboxGs) {
    xboxGs.textContent = xboxReady
      ? `${(state.xboxData.summary?.gamerscore || 0).toLocaleString()} G`
      : "Xbox";
  }
  if (xboxStatus) {
    if (xboxProfile?.currentGame) {
      xboxStatus.textContent = `Playing ${xboxProfile.currentGame}`;
      xboxStatus.className = "vault-pill is-live";
    } else if (state.xboxDemoMode) {
      xboxStatus.textContent = "Demo";
      xboxStatus.className = "vault-pill";
    } else if (xboxProfile?.presenceState && xboxProfile.presenceState.toLowerCase() === "online") {
      xboxStatus.textContent = "Online";
      xboxStatus.className = "vault-pill is-live";
    } else {
      xboxStatus.classList.add("hidden");
    }
  }
  const genuineXboxCount = xboxReady
    ? state.xboxData.games.filter(isGenuineXboxGame).length
    : 0;
  if (xboxMeta) {
    xboxMeta.textContent = xboxReady
      ? `${genuineXboxCount} games Â· ${(state.xboxData.summary?.totalAchievementsUnlocked || 0).toLocaleString()} achievements`
      : "Xbox games & achievements";
  }

  // Update primary nav tab counts
  const steamCountEl = document.getElementById("vault-steam-count");
  if (steamCountEl) {
    if (steamReady) {
      steamCountEl.textContent = String(state.steamData.games.length);
      steamCountEl.classList.remove("hidden");
    } else {
      steamCountEl.classList.add("hidden");
    }
  }

  const xboxCountEl = document.getElementById("vault-xbox-count");
  if (xboxCountEl) {
    if (xboxReady) {
      xboxCountEl.textContent = String(genuineXboxCount);
      xboxCountEl.classList.remove("hidden");
    } else {
      xboxCountEl.classList.add("hidden");
    }
  }
}

export function renderHeaderAndKpi() {
  const data = state.userData;
  if (!data) return;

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

  // Compact LoL Header Banner
  const iconEl = document.getElementById("summoner-icon");
  iconEl.src = getProfileIconUrl(data.profileIconId);
  iconEl.onerror = () => {
    iconEl.src = getProfileIconUrl(29);
  };

  document.getElementById("summoner-name").textContent = data.summoner || "Summoner";

  const levelEl = document.getElementById("summoner-level");
  if (data.summonerLevel) {
    levelEl.textContent = String(data.summonerLevel);
    levelEl.classList.remove("hidden");
  } else {
    levelEl.classList.add("hidden");
  }

  const regionEl = document.getElementById("region-badge");
  if (data.region) {
    regionEl.textContent = data.region;
    regionEl.classList.remove("hidden");
  } else {
    regionEl.classList.add("hidden");
  }

  const solo = formatRankSummary(data.ranked?.solo);
  const flex = formatRankSummary(data.ranked?.flex);
  const primaryRank = data.ranked?.solo?.tier ? solo : flex;

  document.getElementById("banner-rank-text").textContent = primaryRank.tierText;
  applyCrest(document.getElementById("banner-rank-crest"), primaryRank.crestUrl);

  const ageStr = formatAccountAgeCompact(data.accountCreatedAt);
  const ageEl = document.getElementById("account-age");
  const ageSep = document.getElementById("banner-age-sep");
  if (ageStr) {
    ageEl.textContent = ageStr;
    ageEl.classList.remove("hidden");
    ageSep.classList.remove("hidden");
  } else {
    ageEl.classList.add("hidden");
    ageSep.classList.add("hidden");
  }

  // Tools menu sync metadata
  const syncMeta = document.getElementById("sync-meta");
  if (state.isLiveHydrated && data.liveFetchedAt) {
    syncMeta.textContent = `Live Riot data Â· ${formatRelativeTime(data.liveFetchedAt)}`;
  } else if (data.syncedAt) {
    syncMeta.textContent = `Skins synced ${formatRelativeTime(data.syncedAt)}`;
  } else if (state.fromShareLink) {
    syncMeta.textContent = "Loaded from share link";
  } else {
    syncMeta.textContent = "Local snapshot";
  }

  renderLiveIndicators();

  // KPI Strip (show on Skins & Matches, hide on Champion Spotlight / Live / Spotify)
  const kpiStrip = document.getElementById("kpi-strip");
  const showKpi =
    (state.activeTab === "skins" && !state.activeChamp) || state.activeTab === "matches";
  kpiStrip?.classList.toggle("hidden", !showKpi);

  document.getElementById("rank-solo-tier").textContent = solo.tierText;
  document.getElementById("rank-solo-sub").textContent = solo.subText;
  applyCrest(document.getElementById("rank-solo-icon"), solo.crestUrl);

  document.getElementById("rank-flex-tier").textContent = flex.tierText;
  document.getElementById("rank-flex-sub").textContent = flex.subText;
  applyCrest(document.getElementById("rank-flex-icon"), flex.crestUrl);

  document.getElementById("stat-skins").textContent = `${matchedSkins.toLocaleString()} skins`;
  const pct =
    state.totalCatalogSkins > 0
      ? ((matchedSkins / state.totalCatalogSkins) * 100).toFixed(1)
      : "0.0";
  document.getElementById("stat-collection-sub").textContent = `${champsWithSkins}/${state.championsById.size} champs Â· ${pct}%`;

  document.getElementById("tab-skins-count").textContent = matchedSkins.toLocaleString();

  const vaultLolCount = document.getElementById("vault-lol-count");
  if (vaultLolCount) {
    vaultLolCount.textContent = matchedSkins.toLocaleString();
    vaultLolCount.classList.toggle("hidden", matchedSkins === 0);
  }

  renderVaultIdentityAndNav();

  const invCountEl = document.getElementById("tab-inventory-count");
  if (invCountEl) {
    const inv = state.inventoryData;
    if (inv) {
      const invTotal =
        (inv.chromas?.length || 0) +
        (inv.wardSkins?.length || 0) +
        (inv.summonerIcons?.length || 0) +
        (inv.emotes?.length || 0) +
        (inv.eternals?.length || 0) +
        (inv.loot?.length || 0);
      invCountEl.textContent = invTotal.toLocaleString();
      invCountEl.classList.remove("hidden");
    } else {
      invCountEl.classList.add("hidden");
    }
  }

  const matches = Array.isArray(data.matches) ? data.matches : [];
  document.getElementById("tab-matches-count").textContent = String(matches.length);

  const formSummary = document.getElementById("form-summary");
  const formPills = document.getElementById("form-pills");
  formPills.innerHTML = "";

  if (matches.length > 0) {
    const wins = matches.filter((m) => m.win).length;
    const losses = matches.length - wins;
    const wr = Math.round((wins / matches.length) * 100);
    formSummary.textContent = `${wins}W ${losses}L Â· ${wr}%`;
    for (const m of matches.slice(0, 10)) {
      const dot = document.createElement("span");
      dot.className = `form-dot ${m.win ? "win" : "loss"}`;
      dot.textContent = m.win ? "W" : "L";
      formPills.appendChild(dot);
    }
  } else {
    formSummary.textContent = "No recent matches";
  }

  document.getElementById("footer-patch").textContent = state.patch ? `Patch ${state.patch}.` : "";
  document.getElementById("demo-banner").classList.toggle("hidden", !data.isDemo || state.fromShareLink);
  document.getElementById("shared-banner").classList.toggle("hidden", !state.fromShareLink);
}

export function renderCompactSpotify(onTrackEnded) {
  const sp = state.spotifyNow;
  const playing = Boolean(sp && sp.configured && sp.isPlaying && sp.track);

  const box = document.getElementById("spotify-compact");
  const artEl = document.getElementById("sp-compact-art");
  const logoEl = document.getElementById("sp-compact-logo");
  const dotEl = document.getElementById("sp-compact-dot");
  const labelEl = document.getElementById("sp-compact-label");
  const trackEl = document.getElementById("sp-compact-track");
  const artistEl = document.getElementById("sp-compact-artist");
  const profileEl = document.getElementById("sp-compact-profile");
  const tabDot = document.getElementById("tab-spotify-dot");

  box?.classList.toggle("is-playing", playing);
  dotEl?.classList.toggle("hidden", !playing);
  tabDot?.classList.toggle("hidden", !playing);

  const profile = getSpotifyProfileInfo();
  if (profile && profileEl) {
    profileEl.href = profile.url;
    profileEl.title = profile.displayName
      ? `${profile.displayName}'s Spotify Profile`
      : "Open Spotify Profile";
    profileEl.classList.remove("hidden");
  } else {
    profileEl?.classList.add("hidden");
  }

  const showLogo = () => {
    artEl?.classList.add("hidden");
    logoEl?.classList.remove("hidden");
  };

  if (!state.liveApiUrl && !state.spotifyDemoMode) {
    showLogo();
    labelEl.textContent = "Spotify";
    trackEl.textContent = "Connect Worker for live listening";
    trackEl.setAttribute("href", "#");
    artistEl.textContent = "Open Spotify tab to set up";
    updateSpotifyProgressVisuals(onTrackEnded);
    syncSpotifyTicker(onTrackEnded);
    return;
  }

  if (!sp && !state.spotifyError) {
    showLogo();
    labelEl.textContent = "Spotify";
    trackEl.textContent = "Checking Spotifyâ€¦";
    trackEl.setAttribute("href", "#");
    artistEl.textContent = "Connecting to live tracker";
    updateSpotifyProgressVisuals(onTrackEnded);
    syncSpotifyTicker(onTrackEnded);
    return;
  }

  if (sp && sp.configured === false) {
    showLogo();
    labelEl.textContent = "Spotify Â· Setup";
    trackEl.textContent = sp.clientReady ? "Finish Spotify authorization" : "Connect Spotify account";
    trackEl.setAttribute("href", "#");
    artistEl.textContent = "Click to configure live listening";
    updateSpotifyProgressVisuals(onTrackEnded);
    syncSpotifyTicker(onTrackEnded);
    return;
  }

  if (state.spotifyError && (!sp || !sp.track)) {
    showLogo();
    labelEl.textContent = "Spotify";
    trackEl.textContent = "Status unavailable";
    trackEl.setAttribute("href", "#");
    artistEl.textContent = state.spotifyError;
    updateSpotifyProgressVisuals(onTrackEnded);
    syncSpotifyTicker(onTrackEnded);
    return;
  }

  const track = sp?.track;
  if (track) {
    const artUrl = track.albumArtSmall || track.albumArt;
    if (artUrl && artEl) {
      artEl.src = artUrl;
      artEl.alt = track.album || track.name;
      artEl.classList.remove("hidden");
      logoEl?.classList.add("hidden");
    } else {
      showLogo();
    }

    if (sp.isPlaying) {
      labelEl.textContent = sp.isDemoSpotify ? "Listening Â· Demo" : "Listening now";
    } else if (sp.isLiveNow) {
      labelEl.textContent = "Paused";
    } else {
      const ago = sp.playedAt ? ` Â· ${formatRelativeTime(sp.playedAt)}` : "";
      labelEl.textContent = `Last played${ago}`;
    }

    trackEl.textContent = track.name || "Unknown Track";
    const safeUrl = safeExternalUrl(track.url);
    if (safeUrl) {
      trackEl.href = safeUrl;
      trackEl.target = "_blank";
    } else {
      trackEl.setAttribute("href", "#");
    }

    const artists = Array.isArray(track.artists) ? track.artists.join(", ") : "";
    artistEl.textContent = track.album ? `${artists} Â· ${track.album}` : artists;

    updateSpotifyProgressVisuals(onTrackEnded);
    syncSpotifyTicker(onTrackEnded);
    return;
  }

  showLogo();
  labelEl.textContent = "Spotify";
  trackEl.textContent = "Not listening right now";
  trackEl.setAttribute("href", "#");
  artistEl.textContent = "Recent activity appears here";
  updateSpotifyProgressVisuals(onTrackEnded);
  syncSpotifyTicker(onTrackEnded);
}

const DISCORD_STATUS_META = {
  online: { label: "Online", cls: "is-online" },
  idle: { label: "Idle", cls: "is-idle" },
  dnd: { label: "Do Not Disturb", cls: "is-dnd" },
  offline: { label: "Offline", cls: "is-offline" },
};

function getDiscordAvatarUrl(user, forcePng = false) {
  if (!user?.id) return "";
  if (user.avatar) {
    const animated = user.avatar.startsWith("a_");
    const ext = animated ? "gif" : forcePng ? "png" : "webp";
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=128`;
  }
  let idx = 0;
  try {
    if (!user.discriminator || user.discriminator === "0") {
      idx = Number((BigInt(user.id) >> 22n) % 6n);
    } else {
      idx = Number(user.discriminator) % 5;
    }
  } catch {
    idx = 0;
  }
  return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;
}

function getDiscordActivityText(presence) {
  const activities = Array.isArray(presence?.activities) ? presence.activities : [];
  // Prefer active non-Spotify game/stream/watching activity (Spotify has its own adjacent widget)
  const mainAct = activities.find((a) => a && a.type !== 2 && a.type !== 4 && a.name);
  if (mainAct) {
    switch (mainAct.type) {
      case 0:
        return `Playing ${mainAct.name}`;
      case 1:
        return `Streaming ${mainAct.details || mainAct.name}`;
      case 3:
        return `Watching ${mainAct.name}`;
      case 5:
        return `Competing in ${mainAct.name}`;
      default:
        return mainAct.name;
    }
  }

  // Otherwise show custom status if present
  const custom = activities.find((a) => a && a.type === 4);
  if (custom) {
    const emoji = custom.emoji && !custom.emoji.id && custom.emoji.name ? `${custom.emoji.name} ` : "";
    const text = (custom.state || "").trim();
    if (text || emoji) return `${emoji}${text}`.trim();
  }

  return "";
}

export function getDiscordHandle() {
  const liveUser = state.discordPresence?.discord_user;
  return (liveUser?.username || state.discordUsername || "").trim();
}

export function renderCompactDiscord() {
  const box = document.getElementById("discord-compact");
  if (!box) return;

  const userId = state.discordUserId;
  const fallbackUsername = state.discordUsername;

  if (!userId && !fallbackUsername) {
    box.classList.add("hidden");
    return;
  }
  box.classList.remove("hidden");

  const avatarEl = document.getElementById("dc-avatar");
  const decoEl = document.getElementById("dc-decoration");
  const fallbackEl = document.getElementById("dc-logo-fallback");
  const dotEl = document.getElementById("dc-status-dot");
  const statusLabelEl = document.getElementById("dc-status-label");
  const nameEl = document.getElementById("dc-name");
  const activityEl = document.getElementById("dc-activity");
  const copyBtn = document.getElementById("dc-copy-btn");

  const showFallbackLogo = () => {
    avatarEl?.classList.add("hidden");
    decoEl?.classList.add("hidden");
    fallbackEl?.classList.remove("hidden");
  };

  box.classList.remove("is-online", "is-idle", "is-dnd", "is-offline");
  dotEl?.classList.remove("is-online", "is-idle", "is-dnd", "is-offline");

  const presence = state.discordPresence;
  const user = presence?.discord_user;
  const handle = getDiscordHandle();

  if (copyBtn) {
    copyBtn.classList.toggle("hidden", !handle);
    if (handle) {
      copyBtn.title = `Copy @${handle}`;
      copyBtn.setAttribute("aria-label", `Copy Discord username ${handle}`);
    }
  }

  if (presence && user) {
    const statusKey = DISCORD_STATUS_META[presence.discord_status]
      ? presence.discord_status
      : "offline";
    const meta = DISCORD_STATUS_META[statusKey];

    box.classList.add(meta.cls);
    dotEl?.classList.add(meta.cls);
    dotEl?.classList.remove("hidden");
    if (dotEl) dotEl.title = meta.label;

    if (statusLabelEl) {
      statusLabelEl.textContent = meta.label;
      statusLabelEl.classList.remove("hidden");
    }

    const avatarUrl = getDiscordAvatarUrl(user, false);
    if (avatarUrl && avatarEl) {
      if (avatarEl.dataset.dcSrc !== avatarUrl) {
        avatarEl.dataset.dcSrc = avatarUrl;
        avatarEl.dataset.pngTried = "";
        avatarEl.src = avatarUrl;
      }
      avatarEl.alt = `${user.global_name || user.username || "Discord"} avatar`;
      avatarEl.onerror = () => {
        if (!avatarEl.dataset.pngTried && user.avatar && !user.avatar.startsWith("a_")) {
          avatarEl.dataset.pngTried = "1";
          avatarEl.src = getDiscordAvatarUrl(user, true);
        } else {
          showFallbackLogo();
        }
      };
      avatarEl.classList.remove("hidden");
      fallbackEl?.classList.add("hidden");
    } else {
      showFallbackLogo();
    }

    const decoAsset = user.avatar_decoration_data?.asset;
    if (decoAsset && decoEl) {
      const decoUrl = `https://cdn.discordapp.com/avatar-decoration-presets/${decoAsset}.png?size=64&passthrough=true`;
      if (decoEl.dataset.dcDeco !== decoUrl) {
        decoEl.dataset.dcDeco = decoUrl;
        decoEl.src = decoUrl;
      }
      decoEl.onerror = () => decoEl.classList.add("hidden");
      decoEl.classList.remove("hidden");
    } else {
      decoEl?.classList.add("hidden");
    }

    const displayName = user.global_name || user.display_name || user.username || fallbackUsername;
    const profileUrl = `https://discord.com/users/${encodeURIComponent(user.id || userId)}`;
    nameEl.textContent = displayName;
    nameEl.href = profileUrl;
    nameEl.target = "_blank";
    nameEl.title = handle ? `Open @${handle} on Discord` : "Open Discord Profile";

    const actText = getDiscordActivityText(presence);
    activityEl.textContent = actText || (handle ? `@${handle}` : meta.label);
    activityEl.title = activityEl.textContent;
    return;
  }

  // Fallback when User ID is not yet set, still connecting, or not monitored by Lanyard yet
  showFallbackLogo();
  dotEl?.classList.add("hidden");
  statusLabelEl?.classList.add("hidden");

  if (userId) {
    nameEl.textContent = handle ? `@${handle}` : "Discord Profile";
    nameEl.href = `https://discord.com/users/${encodeURIComponent(userId)}`;
    nameEl.target = "_blank";
    nameEl.title = state.discordNotMonitored
      ? "Join discord.gg/lanyard to enable live avatar & status"
      : "Open Discord Profile";

    if (state.discordNotMonitored) {
      activityEl.textContent = "Open Discord profile";
      activityEl.title = "Join discord.gg/lanyard once to activate live avatar & status";
    } else if (state.discordError) {
      activityEl.textContent = "Open Discord profile";
      activityEl.title = state.discordError;
    } else {
      activityEl.textContent = "Connecting live statusâ€¦";
      activityEl.title = "";
    }
    return;
  }

  // Static handle mode (username configured, numeric User ID pending)
  nameEl.textContent = `@${handle}`;
  nameEl.setAttribute("href", "#");
  nameEl.removeAttribute("target");
  nameEl.title = `Copy @${handle} (add discordUserId in config.js for live avatar & status)`;
  activityEl.textContent = "Click to copy handle";
  activityEl.title = "Add discordUserId in config.js and join discord.gg/lanyard for live avatar & status";
}
