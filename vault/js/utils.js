import { CDRAGON_GAME_DATA_BASE, DDRAGON_BASE, state } from "./state.js?v=15";

let toastTimer = null;

export function showToast(message) {
  const toastEl = document.getElementById("toast");
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2600);
}

export function safeExternalUrl(url) {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
}

export function normalizeSlug(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function canonicalChampSlug(champ) {
  return champ.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['â€™.]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeRarity(rawRarity) {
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

export function formatAccountAgeCompact(isoStr) {
  if (!isoStr) return "";
  const created = new Date(isoStr);
  if (Number.isNaN(created.getTime())) return "";
  const now = new Date();
  let years = now.getFullYear() - created.getFullYear();
  const mDiff = now.getMonth() - created.getMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < created.getDate())) years--;
  const yrStr = created.getFullYear();
  return years >= 1 ? `Since ${yrStr} (${years}y)` : `Since ${yrStr}`;
}

export function formatRelativeTime(isoStr) {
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

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${String(rem).padStart(2, "0")}s`;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function formatTrackMs(ms) {
  const totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const m = Math.floor(totalSec / 60);
  const rem = totalSec % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

export function formatMasteryPoints(pts) {
  if (pts >= 1000000) return `${(pts / 1000000).toFixed(2)}M`;
  if (pts >= 1000) return `${(pts / 1000).toFixed(1)}k`;
  return String(pts);
}

export function formatTierLabel(tier) {
  if (!tier) return "";
  return tier.charAt(0).toUpperCase() + tier.slice(1).toLowerCase();
}

export function formatPlaytimeHours(minutes) {
  const mins = Math.max(0, Number(minutes) || 0);
  if (mins === 0) return "0h";
  if (mins < 60) return `${Math.round(mins)}m`;
  const hrs = mins / 60;
  if (hrs >= 100) return `${Math.round(hrs).toLocaleString()}h`;
  return `${hrs.toFixed(1)}h`;
}

export function formatShortDate(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function isGenuineXboxGame(game) {
  if (!game) return false;
  const devs = (game.devices || []).map((d) => String(d).toLowerCase());
  const isWin32Only = devs.length > 0 && devs.every((d) => d === "win32");
  const hasEarnedProgress =
    (Number(game.currentGamerscore) || 0) > 0 ||
    (Number(game.earnedAchievements) || 0) > 0;
  return !isWin32Only && hasEarnedProgress;
}

export function isXboxCatalogTitle(game) {
  if (!game) return false;
  const devs = (game.devices || []).map((d) => String(d).toLowerCase());
  const isWin32Only = devs.length > 0 && devs.every((d) => d === "win32");
  const hasAchSupport =
    (Number(game.maxGamerscore) || 0) > 0 ||
    (Number(game.earnedAchievements) || 0) > 0 ||
    (Number(game.totalAchievements) || 0) > 0;
  return !isWin32Only && hasAchSupport;
}

export function getLoadingImgUrl(champId, skinNum) {
  return `${DDRAGON_BASE}/cdn/img/champion/loading/${champId}_${skinNum}.jpg`;
}

export function getSplashImgUrl(champId, skinNum) {
  return `${DDRAGON_BASE}/cdn/img/champion/splash/${champId}_${skinNum}.jpg`;
}

export function getChampIconUrl(champId) {
  return `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/champion/${champId}.png`;
}

export function getItemImgUrl(itemId) {
  return `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/item/${itemId}.png`;
}

export function getProfileIconUrl(iconId) {
  return `${DDRAGON_BASE}/cdn/${state.patch || "15.1.1"}/img/profileicon/${iconId || 29}.png`;
}

export function getCDragonAssetUrl(rawPath) {
  if (!rawPath || typeof rawPath !== "string") return "";
  const trimmed = rawPath.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const prefix = "/lol-game-data/assets/";
  if (trimmed.toLowerCase().startsWith(prefix)) {
    return `${CDRAGON_GAME_DATA_BASE}/${trimmed.slice(prefix.length).toLowerCase()}`;
  }
  return "";
}

export function attachFiddleFallback(imgEl, kind, champId, skinNum) {
  imgEl.onerror = () => {
    if (champId === "Fiddlesticks" && !imgEl.dataset.fallbackTried) {
      imgEl.dataset.fallbackTried = "1";
      imgEl.src = `${DDRAGON_BASE}/cdn/img/champion/${kind}/FiddleSticks_${skinNum}.jpg`;
    }
  };
}

// Compact Share Link Codec (#s=...)
export function encodeShareHash(data) {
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
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeShareHash(hashStr) {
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

export function getShareHashFromUrl() {
  const hash = window.location.hash || "";
  if (!hash.startsWith("#s=")) return null;
  return decodeShareHash(hash.slice(3));
}

// Minimal crisp inline SVG icons (Lucide-style 1.75px stroke)
const SVG_PATHS = {
  arrowUpRight: `<path d="M7 17 17 7"/><path d="M7 7h10v10"/>`,
  refresh: `<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>`,
  user: `<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>`,
};

export function createIcon(name, small = true) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", small ? "icon icon-sm" : "icon");
  svg.innerHTML = SVG_PATHS[name] || "";
  return svg;
}
