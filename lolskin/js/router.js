import { APP_BASE, state } from "./state.js?v=8";
import { canonicalChampSlug } from "./utils.js?v=8";

const VALID_TABS = new Set(["inventory", "live", "matches", "spotify"]);

export function getRouteFromLocation() {
  const params = new URLSearchParams(window.location.search);
  const qView = (params.get("view") || "").toLowerCase();
  if (VALID_TABS.has(qView)) {
    return { tab: qView, champSlug: null };
  }

  const qChamp = params.get("champ") || params.get("champion");
  if (qChamp) {
    const lower = qChamp.toLowerCase();
    if (VALID_TABS.has(lower)) return { tab: lower, champSlug: null };
    return { tab: "skins", champSlug: qChamp };
  }

  const hash = window.location.hash || "";
  if (hash === "#inventory") return { tab: "inventory", champSlug: null };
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
      if (VALID_TABS.has(lower)) return { tab: lower, champSlug: null };
      return { tab: "skins", champSlug: decoded };
    }
  }

  return { tab: "skins", champSlug: null };
}

export function buildChampionUrl(champ) {
  const slug = canonicalChampSlug(champ);
  if (window.location.protocol === "file:") {
    return `${APP_BASE.href}index.html#champ=${encodeURIComponent(slug)}`;
  }
  return new URL(slug, APP_BASE).href;
}

export function buildViewUrl(view) {
  if (window.location.protocol === "file:") {
    return view === "skins" ? `${APP_BASE.href}index.html` : `${APP_BASE.href}index.html#${view}`;
  }
  if (view === "skins") return APP_BASE.href;
  return new URL(view, APP_BASE).href;
}

export function pushOrReplaceUrl(targetUrl, mode) {
  if (window.location.protocol === "file:" || mode === "none") return;
  if (mode === "push" && window.location.href !== targetUrl) {
    history.pushState({}, "", targetUrl);
  } else if (mode === "replace" && window.location.href !== targetUrl) {
    history.replaceState({}, "", targetUrl);
  }
}

export function updateDocumentTitle() {
  const name = state.userData?.summoner || "LoL";
  if (state.activeChamp) {
    document.title = `${state.activeChamp.name} Skins — ${name}`;
  } else if (state.activeTab === "inventory") {
    document.title = `Inventory — ${name}`;
  } else if (state.activeTab === "live") {
    document.title = state.liveGame?.inGame ? `Live Match — ${name}` : `Live — ${name}`;
  } else if (state.activeTab === "matches") {
    document.title = `Matches — ${name}`;
  } else if (state.activeTab === "spotify") {
    const sp = state.spotifyNow;
    document.title = sp?.isPlaying && sp.track ? `${sp.track.name} — ${name}` : `Spotify — ${name}`;
  } else {
    document.title = `${name} — LoL & Spotify`;
  }
}
