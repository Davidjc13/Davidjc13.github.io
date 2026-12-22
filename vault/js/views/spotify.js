import { DDRAGON_BASE, getSpotifyProfileInfo, state } from "../state.js?v=14";
import { getSpotifyLiveProgressMs } from "./header.js?v=14";
import {
  createIcon,
  formatRelativeTime,
  formatTrackMs,
  getProfileIconUrl,
  safeExternalUrl,
} from "../utils.js?v=14";

export function createDemoSpotifyData() {
  const now = Date.now();
  const patch = state.patch || "15.1.1";
  const demoTrack = {
    id: "demo-1",
    type: "track",
    name: "Legends Never Die",
    artists: ["Against The Current", "League of Legends"],
    album: "Worlds 2017",
    albumArt: `${DDRAGON_BASE}/cdn/img/champion/splash/Ahri_15.jpg`,
    albumArtSmall: `${DDRAGON_BASE}/cdn/${patch}/img/champion/Ahri.png`,
    durationMs: 235000,
    url: "https://open.spotify.com/",
    playCount: 4,
  };
  return {
    configured: true,
    isDemoSpotify: true,
    fetchedAt: new Date(now).toISOString(),
    range: state.spotifyRange,
    profile: { id: "demo", displayName: "David", url: "https://open.spotify.com/", image: "" },
    isPlaying: true,
    isLiveNow: true,
    progressMs: 92000,
    playedAt: "",
    track: demoTrack,
    topArtists: [
      { id: "a1", name: "Daft Punk", image: `${DDRAGON_BASE}/cdn/${patch}/img/champion/Ekko.png`, genres: ["french house", "electronic"], playCount: 8, url: "https://open.spotify.com/" },
      { id: "a2", name: "Linkin Park", image: `${DDRAGON_BASE}/cdn/${patch}/img/champion/Vi.png`, genres: ["alternative rock"], playCount: 6, url: "https://open.spotify.com/" },
      { id: "a3", name: "Arctic Monkeys", image: `${DDRAGON_BASE}/cdn/${patch}/img/champion/Ezreal.png`, genres: ["indie rock"], playCount: 5, url: "https://open.spotify.com/" },
      { id: "a4", name: "The Weeknd", image: `${DDRAGON_BASE}/cdn/${patch}/img/champion/Yasuo.png`, genres: ["synth-pop"], playCount: 4, url: "https://open.spotify.com/" },
    ],
    topTracks: [
      demoTrack,
      { id: "t2", name: "POP/STARS", artists: ["K/DA", "Madison Beer"], album: "POP/STARS", albumArtSmall: `${DDRAGON_BASE}/cdn/${patch}/img/champion/Akali.png`, durationMs: 191000, playCount: 3, url: "https://open.spotify.com/" },
      { id: "t3", name: "Enemy (with JID)", artists: ["Imagine Dragons", "JID"], album: "Arcane", albumArtSmall: `${DDRAGON_BASE}/cdn/${patch}/img/champion/Jinx.png`, durationMs: 173000, playCount: 2, url: "https://open.spotify.com/" },
    ],
    recentTracks: [
      { ...demoTrack, playedAt: new Date(now - 5 * 60 * 1000).toISOString() },
      { id: "r2", name: "POP/STARS", artists: ["K/DA", "Madison Beer"], album: "POP/STARS", albumArtSmall: `${DDRAGON_BASE}/cdn/${patch}/img/champion/Akali.png`, durationMs: 191000, playedAt: new Date(now - 18 * 60 * 1000).toISOString(), url: "https://open.spotify.com/" },
      { id: "r3", name: "Enemy (with JID)", artists: ["Imagine Dragons", "JID"], album: "Arcane", albumArtSmall: `${DDRAGON_BASE}/cdn/${patch}/img/champion/Jinx.png`, durationMs: 173000, playedAt: new Date(now - 42 * 60 * 1000).toISOString(), url: "https://open.spotify.com/" },
    ],
  };
}

function buildTrackRow(track, idxLabel, rightLabel) {
  const safeUrl = safeExternalUrl(track.url);
  const row = document.createElement(safeUrl ? "a" : "div");
  row.className = "track-row";
  if (safeUrl) {
    row.href = safeUrl;
    row.target = "_blank";
    row.rel = "noopener";
  }

  const idx = document.createElement("span");
  idx.className = "track-idx";
  idx.textContent = idxLabel;

  const img = document.createElement("img");
  img.className = "track-cover";
  img.loading = "lazy";
  img.alt = track.album || track.name || "Track";
  img.src = track.albumArtSmall || track.albumArt || getProfileIconUrl(29);

  const meta = document.createElement("div");
  meta.className = "track-meta";
  const nameEl = document.createElement("div");
  nameEl.className = "track-name";
  nameEl.textContent = track.name || "Unknown Track";
  const artEl = document.createElement("div");
  artEl.className = "track-artist";
  const artists = Array.isArray(track.artists) ? track.artists.join(", ") : "";
  artEl.textContent = track.album ? `${artists} · ${track.album}` : artists;
  meta.append(nameEl, artEl);

  const right = document.createElement("span");
  right.className = "track-right";
  right.textContent = rightLabel;

  row.append(idx, img, meta, right);
  return row;
}

export function renderSpotifyPanel({ onFetchDetails, onEnterDemo, onExitDemo }) {
  const container = document.getElementById("spotify-container");
  container.innerHTML = "";

  const details = state.spotifyDetails;
  const now = state.spotifyNow;

  if (state.spotifyLoading && !details && !state.spotifyDemoMode) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    panel.innerHTML = `<div class="spinner"></div><p>Loading Spotify activity…</p>`;
    container.appendChild(panel);
    return;
  }

  const isUnconfigured =
    !state.spotifyDemoMode &&
    (!state.liveApiUrl ||
      (details && details.configured === false) ||
      (!details && now && now.configured === false));

  if (isUnconfigured) {
    const clientReady = Boolean(details?.clientReady || now?.clientReady);
    const workerBase =
      safeExternalUrl(state.liveApiUrl) || "https://lolskin-track.david-jimenezcastro61.workers.dev";
    const callbackUri = `${workerBase}/api/spotify/callback`;
    const loginUrl = `${workerBase}/api/spotify/login`;

    const panel = document.createElement("div");
    panel.className = "state-panel";
    panel.innerHTML = `
      <h2>Connect Spotify</h2>
      <p>Display what you're listening to in the header banner along with your <strong>This Week</strong> and <strong>Last 4 Weeks</strong> listening stats.</p>
      <div class="setup-card">
        <strong>Setup:</strong>
        <ol>
          <li>Deploy the latest <code>worker/worker.js</code> to your Cloudflare Worker.</li>
          <li>Create an app at <strong>developer.spotify.com/dashboard</strong> with Redirect URI:<br/><code id="sp-setup-cb"></code></li>
          <li>Add secrets <code>SPOTIFY_CLIENT_ID</code> &amp; <code>SPOTIFY_CLIENT_SECRET</code> in Cloudflare.</li>
          <li>Open <code id="sp-setup-login"></code>, authorize, and save <code>SPOTIFY_REFRESH_TOKEN</code>.</li>
        </ol>
      </div>
      <div class="actions-center">
        <a id="sp-setup-cta" class="btn btn-spotify" target="_blank" rel="noopener"></a>
        <button id="preview-spotify-btn" class="btn" type="button">Preview Demo</button>
        <button id="retry-spotify-btn" class="btn btn-ghost" type="button">Check Again</button>
      </div>
    `;
    panel.querySelector("#sp-setup-cb").textContent = callbackUri;
    panel.querySelector("#sp-setup-login").textContent = loginUrl;
    const cta = panel.querySelector("#sp-setup-cta");
    if (clientReady) {
      cta.href = loginUrl;
      cta.textContent = "Authorize Spotify";
    } else {
      cta.href = "https://developer.spotify.com/dashboard";
      cta.textContent = "Spotify Dashboard";
    }
    panel.querySelector("#preview-spotify-btn").addEventListener("click", onEnterDemo);
    panel.querySelector("#retry-spotify-btn").addEventListener("click", () =>
      onFetchDetails(state.spotifyRange, true)
    );
    container.appendChild(panel);
    return;
  }

  if (state.spotifyError && !details) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    const h2 = document.createElement("h2");
    h2.textContent = "Could not load Spotify data";
    const p = document.createElement("p");
    p.textContent = state.spotifyError;
    const actions = document.createElement("div");
    actions.className = "actions-center";
    const btn = document.createElement("button");
    btn.className = "btn btn-primary";
    btn.type = "button";
    btn.textContent = "Try Again";
    btn.addEventListener("click", () => onFetchDetails(state.spotifyRange, true));
    actions.appendChild(btn);
    panel.append(h2, p, actions);
    container.appendChild(panel);
    return;
  }

  const data = details || now;
  if (!data) return;

  // 1. Editorial Now Playing Hero
  const hero = document.createElement("div");
  hero.className = "spotify-hero";

  const track = data.track;
  if (track && (track.albumArt || track.albumArtSmall)) {
    const wash = document.createElement("div");
    wash.className = "spotify-hero-wash";
    wash.style.backgroundImage = `url("${track.albumArt || track.albumArtSmall}")`;
    hero.appendChild(wash);
  }

  const inner = document.createElement("div");
  inner.className = "spotify-hero-inner";

  const cover = document.createElement("img");
  cover.className = "spotify-hero-cover";
  cover.alt = track ? track.album || track.name : "Spotify";
  cover.src = (track && (track.albumArt || track.albumArtSmall)) || getProfileIconUrl(29);

  const body = document.createElement("div");
  body.className = "spotify-hero-body";

  const statusEl = document.createElement("div");
  statusEl.className = `spotify-hero-status${data.isPlaying ? " is-playing" : ""}`;
  if (data.isPlaying) {
    const dot = document.createElement("span");
    dot.className = "status-dot is-spotify";
    statusEl.append(dot, document.createTextNode(state.spotifyDemoMode ? "Listening · Demo" : "Listening now"));
  } else if (data.isLiveNow) {
    statusEl.textContent = "Paused on Spotify";
  } else if (track) {
    const ago = data.playedAt ? ` · ${formatRelativeTime(data.playedAt)}` : "";
    statusEl.textContent = `Last played${ago}`;
  } else {
    statusEl.textContent = "Spotify";
  }

  const titleEl = document.createElement("h2");
  titleEl.className = "spotify-hero-title";
  titleEl.textContent = track ? track.name : "Not listening right now";

  const subEl = document.createElement("div");
  subEl.className = "spotify-hero-sub";
  if (track) {
    const artists = Array.isArray(track.artists) ? track.artists.join(", ") : "";
    subEl.textContent = track.album ? `${artists} · ${track.album}` : artists;
  } else {
    subEl.textContent = "Start playback on Spotify to display live status.";
  }

  body.append(statusEl, titleEl, subEl);

  if (track && data.isLiveNow && track.durationMs > 0) {
    const prog = document.createElement("div");
    prog.className = "spotify-progress-inline";
    const cur = getSpotifyLiveProgressMs(data);
    const dur = Number(track.durationMs);
    const pct = Math.min(100, Math.max(0, (cur / dur) * 100));

    const elap = document.createElement("span");
    elap.id = "spotify-hero-elapsed";
    elap.className = "spotify-time-mono";
    elap.textContent = formatTrackMs(cur);

    const bar = document.createElement("div");
    bar.className = "spotify-progress-bar";
    const fill = document.createElement("div");
    fill.id = "spotify-hero-progress-fill";
    fill.style.width = `${pct.toFixed(2)}%`;
    bar.appendChild(fill);

    const durEl = document.createElement("span");
    durEl.id = "spotify-hero-duration";
    durEl.className = "spotify-time-mono";
    durEl.textContent = formatTrackMs(dur);

    prog.append(elap, bar, durEl);
    body.appendChild(prog);
  }

  const actions = document.createElement("div");
  actions.className = "spotify-hero-actions";

  const safeTrackUrl = track ? safeExternalUrl(track.url) : "";
  if (safeTrackUrl) {
    const openTrack = document.createElement("a");
    openTrack.className = "btn btn-sm btn-spotify";
    openTrack.href = safeTrackUrl;
    openTrack.target = "_blank";
    openTrack.rel = "noopener";
    openTrack.append(document.createTextNode("Open Track"), createIcon("arrowUpRight", true));
    actions.appendChild(openTrack);
  }

  const profile = getSpotifyProfileInfo();
  if (profile) {
    const profLink = document.createElement("a");
    profLink.className = "btn btn-sm";
    profLink.href = profile.url;
    profLink.target = "_blank";
    profLink.rel = "noopener";
    profLink.append(
      createIcon("user", true),
      document.createTextNode(profile.displayName ? `${profile.displayName}'s Profile` : "Spotify Profile"),
      createIcon("arrowUpRight", true)
    );
    actions.appendChild(profLink);
  }

  if (state.spotifyDemoMode) {
    const exitBtn = document.createElement("button");
    exitBtn.className = "btn btn-sm btn-ghost";
    exitBtn.type = "button";
    exitBtn.textContent = "Exit Demo";
    exitBtn.addEventListener("click", onExitDemo);
    actions.appendChild(exitBtn);
  } else {
    const refBtn = document.createElement("button");
    refBtn.className = "btn btn-sm btn-ghost";
    refBtn.type = "button";
    refBtn.disabled = state.spotifyLoading;
    refBtn.append(
      createIcon("refresh", true),
      document.createTextNode(state.spotifyLoading ? "Refreshing…" : "Refresh")
    );
    refBtn.addEventListener("click", () => onFetchDetails(state.spotifyRange, true));
    actions.appendChild(refBtn);
  }

  body.appendChild(actions);
  inner.append(cover, body);
  hero.appendChild(inner);
  container.appendChild(hero);

  // 2. Top Artists + Range Switcher (This Week & Last 4 Weeks only)
  const rangeLabels = {
    this_week: "This Week",
    short_term: "Last 4 Weeks",
  };

  const sectionBar = document.createElement("div");
  sectionBar.className = "section-bar";

  const headText = document.createElement("div");
  const title = document.createElement("h3");
  title.className = "section-title";
  title.textContent = "Top Artists";
  const subtitle = document.createElement("p");
  subtitle.className = "section-subtitle";
  subtitle.textContent =
    state.spotifyRange === "this_week"
      ? "Most played over the last 7 days"
      : "Most listened over the last 4 weeks";
  headText.append(title, subtitle);

  const seg = document.createElement("div");
  seg.className = "segmented";
  seg.setAttribute("role", "group");
  seg.setAttribute("aria-label", "Spotify time range");

  for (const [key, label] of Object.entries(rangeLabels)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `seg-btn${state.spotifyRange === key ? " active" : ""}`;
    btn.textContent = label;
    btn.addEventListener("click", () => {
      if (state.spotifyRange === key) return;
      state.spotifyRange = key;
      if (state.spotifyDemoMode) {
        renderSpotifyPanel({ onFetchDetails, onEnterDemo, onExitDemo });
      } else {
        onFetchDetails(key, false);
      }
    });
    seg.appendChild(btn);
  }

  sectionBar.append(headText, seg);
  container.appendChild(sectionBar);

  // Last 7 days filter + graceful fallback if Worker hasn't been redeployed yet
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
      if (tMap.has(tid)) tMap.get(tid).playCount += 1;
      else tMap.set(tid, { ...t, playCount: 1 });

      for (const aName of Array.isArray(t.artists) ? t.artists : []) {
        const key = aName.toLowerCase();
        if (aMap.has(key)) aMap.get(key).playCount += 1;
        else {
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
    const grid = document.createElement("div");
    grid.className = "spotify-artists-grid";

    topArtists.forEach((artist, i) => {
      const safeUrl = safeExternalUrl(artist.url);
      const card = document.createElement(safeUrl ? "a" : "div");
      card.className = "artist-card";
      if (safeUrl) {
        card.href = safeUrl;
        card.target = "_blank";
        card.rel = "noopener";
      }

      const rank = document.createElement("span");
      rank.className = "artist-rank";
      rank.textContent = String(i + 1).padStart(2, "0");

      const avatar = document.createElement("img");
      avatar.className = "artist-avatar";
      avatar.loading = "lazy";
      avatar.alt = artist.name;
      avatar.src = artist.image || getProfileIconUrl(29);

      const meta = document.createElement("div");
      meta.className = "artist-meta";
      const nameEl = document.createElement("div");
      nameEl.className = "artist-name";
      nameEl.textContent = artist.name;
      const subEl = document.createElement("div");
      subEl.className = "artist-sub";
      if (state.spotifyRange === "this_week" && artist.playCount) {
        subEl.textContent = `${artist.playCount} play${artist.playCount === 1 ? "" : "s"}`;
      } else {
        subEl.textContent =
          Array.isArray(artist.genres) && artist.genres.length ? artist.genres[0] : "Artist";
      }
      meta.append(nameEl, subEl);

      card.append(rank, avatar, meta);
      grid.appendChild(card);
    });
    container.appendChild(grid);
  } else {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.textContent = "No top artist data available for this period yet.";
    container.appendChild(empty);
  }

  // 3. Top Tracks + Recently Played
  const twoCol = document.createElement("div");
  twoCol.className = "spotify-two-col";

  const topPanel = document.createElement("div");
  topPanel.className = "spotify-list-panel";
  const topHead = document.createElement("div");
  topHead.className = "spotify-list-head";
  const topH3 = document.createElement("h3");
  topH3.textContent = "Top Tracks";
  const topSpan = document.createElement("span");
  topSpan.textContent = rangeLabels[state.spotifyRange] || "";
  topHead.append(topH3, topSpan);
  topPanel.appendChild(topHead);

  if (topTracks.length > 0) {
    topTracks.forEach((t, idx) => {
      const rightLbl =
        state.spotifyRange === "this_week" && t.playCount
          ? `${t.playCount}x`
          : formatTrackMs(t.durationMs);
      topPanel.appendChild(buildTrackRow(t, String(idx + 1), rightLbl));
    });
  } else {
    const emptyP = document.createElement("div");
    emptyP.className = "tools-meta";
    emptyP.style.padding = "16px 14px";
    emptyP.textContent = "No top tracks for this range yet.";
    topPanel.appendChild(emptyP);
  }

  const recentPanel = document.createElement("div");
  recentPanel.className = "spotify-list-panel";
  const recHead = document.createElement("div");
  recHead.className = "spotify-list-head";
  const recH3 = document.createElement("h3");
  recH3.textContent = "Recently Played";
  const recSpan = document.createElement("span");
  recSpan.textContent = recentTracks.length ? `Last 7 days · ${recentTracks.length}` : "";
  recHead.append(recH3, recSpan);
  recentPanel.appendChild(recHead);

  if (recentTracks.length > 0) {
    recentTracks.forEach((t, idx) => {
      recentPanel.appendChild(
        buildTrackRow(
          t,
          String(idx + 1),
          t.playedAt ? formatRelativeTime(t.playedAt) : formatTrackMs(t.durationMs)
        )
      );
    });
  } else {
    const emptyP = document.createElement("div");
    emptyP.className = "tools-meta";
    emptyP.style.padding = "16px 14px";
    emptyP.textContent = "No recent plays in the last 7 days.";
    recentPanel.appendChild(emptyP);
  }

  twoCol.append(topPanel, recentPanel);
  container.appendChild(twoCol);
}
