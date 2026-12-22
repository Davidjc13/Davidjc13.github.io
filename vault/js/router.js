import { APP_BASE, state } from "./state.js?v=15";
import { canonicalChampSlug } from "./utils.js?v=15";

const LOL_SUBTABS = new Set(["inventory", "live", "matches"]);

export function getRouteFromLocation() {
  const params = new URLSearchParams(window.location.search);
  const qVault = (params.get("vault") || "").toLowerCase();
  const qView = (params.get("view") || "").toLowerCase();
  const qChamp = params.get("champ") || params.get("champion");
  const qGame = params.get("game");

  // 1. Query parameters (from 404.html SPA redirect or explicit links)
  if (qVault === "hub") {
    return { vault: "hub", tab: "skins", champSlug: null, gameId: null };
  }
  if (qVault === "spotify") {
    return { vault: "spotify", tab: "skins", champSlug: null, gameId: null };
  }
  if (qVault === "steam") {
    return { vault: "steam", tab: "skins", champSlug: null, gameId: qGame ? String(qGame) : null };
  }
  if (qVault === "xbox") {
    return { vault: "xbox", tab: "skins", champSlug: null, gameId: qGame ? String(qGame) : null };
  }
  if (qVault === "lol") {
    if (qView === "spotify") return { vault: "spotify", tab: "skins", champSlug: null, gameId: null };
    if (LOL_SUBTABS.has(qView)) return { vault: "lol", tab: qView, champSlug: null, gameId: null };
    if (qChamp) return { vault: "lol", tab: "skins", champSlug: qChamp, gameId: null };
    return { vault: "lol", tab: "skins", champSlug: null, gameId: null };
  }

  // Legacy query params without ?vault=
  if (qView === "spotify") return { vault: "spotify", tab: "skins", champSlug: null, gameId: null };
  if (LOL_SUBTABS.has(qView)) return { vault: "lol", tab: qView, champSlug: null, gameId: null };
  if (qChamp) {
    const lower = qChamp.toLowerCase();
    if (lower === "spotify") return { vault: "spotify", tab: "skins", champSlug: null, gameId: null };
    if (LOL_SUBTABS.has(lower)) return { vault: "lol", tab: lower, champSlug: null, gameId: null };
    return { vault: "lol", tab: "skins", champSlug: qChamp, gameId: null };
  }

  // 2. Hash routing (used on file:// protocol and share links)
  const hash = window.location.hash || "";
  if (hash.startsWith("#s=")) {
    return { vault: "lol", tab: "skins", champSlug: null, gameId: null };
  }
  if (hash && hash !== "#") {
    const cleanHash = hash.replace(/^#\/?/, "");
    if (cleanHash === "spotify") return { vault: "spotify", tab: "skins", champSlug: null, gameId: null };
    if (LOL_SUBTABS.has(cleanHash)) return { vault: "lol", tab: cleanHash, champSlug: null, gameId: null };
    if (cleanHash.startsWith("champ=")) {
      return { vault: "lol", tab: "skins", champSlug: decodeURIComponent(cleanHash.slice(6)), gameId: null };
    }
    const hParts = cleanHash.split("/").filter(Boolean).map((p) => {
      try { return decodeURIComponent(p); } catch { return p; }
    });
    const h0 = (hParts[0] || "").toLowerCase();
    const h1 = hParts[1] || "";
    if (h0 === "lol") {
      if (!h1) return { vault: "lol", tab: "skins", champSlug: null, gameId: null };
      const h1l = h1.toLowerCase();
      if (h1l === "spotify") return { vault: "spotify", tab: "skins", champSlug: null, gameId: null };
      if (LOL_SUBTABS.has(h1l)) return { vault: "lol", tab: h1l, champSlug: null, gameId: null };
      return { vault: "lol", tab: "skins", champSlug: h1, gameId: null };
    }
    if (h0 === "steam") {
      return { vault: "steam", tab: "skins", champSlug: null, gameId: h1 || null };
    }
    if (h0 === "xbox") {
      return { vault: "xbox", tab: "skins", champSlug: null, gameId: h1 || null };
    }
    if (h0 === "spotify") {
      return { vault: "spotify", tab: "skins", champSlug: null, gameId: null };
    }
  }

  // 3. Clean path routing relative to APP_BASE (/vault/...)
  const basePath = APP_BASE.pathname.replace(/\/+$/, "");
  const currPath = window.location.pathname.replace(/\/+$/, "");
  if (currPath.toLowerCase().startsWith(basePath.toLowerCase() + "/")) {
    const rest = currPath.slice(basePath.length + 1);
    if (rest && rest.toLowerCase() !== "index.html") {
      const parts = rest.split("/").filter(Boolean).map((p) => {
        try { return decodeURIComponent(p); } catch { return p; }
      });
      const p0 = (parts[0] || "").toLowerCase();
      const p1 = parts[1] || "";

      if (p0 === "lol") {
        if (!p1) return { vault: "lol", tab: "skins", champSlug: null, gameId: null };
        const p1l = p1.toLowerCase();
        if (p1l === "spotify") return { vault: "spotify", tab: "skins", champSlug: null, gameId: null };
        if (LOL_SUBTABS.has(p1l)) return { vault: "lol", tab: p1l, champSlug: null, gameId: null };
        return { vault: "lol", tab: "skins", champSlug: p1, gameId: null };
      }
      if (p0 === "steam") {
        return { vault: "steam", tab: "skins", champSlug: null, gameId: p1 || null };
      }
      if (p0 === "xbox") {
        return { vault: "xbox", tab: "skins", champSlug: null, gameId: p1 || null };
      }
      if (p0 === "spotify") {
        return { vault: "spotify", tab: "skins", champSlug: null, gameId: null };
      }
      if (LOL_SUBTABS.has(p0)) {
        return { vault: "lol", tab: p0, champSlug: null, gameId: null };
      }
    }
  }

  return { vault: "hub", tab: "skins", champSlug: null, gameId: null };
}

export function buildHubUrl() {
  if (window.location.protocol === "file:") {
    return `${APP_BASE.href}index.html`;
  }
  return APP_BASE.href;
}

export function buildChampionUrl(champ) {
  const slug = canonicalChampSlug(champ);
  if (window.location.protocol === "file:") {
    return `${APP_BASE.href}index.html#lol/${encodeURIComponent(slug)}`;
  }
  return new URL(`lol/${encodeURIComponent(slug)}`, APP_BASE).href;
}

export function buildViewUrl(view) {
  if (view === "spotify") return buildSpotifyUrl();
  if (window.location.protocol === "file:") {
    return view === "skins"
      ? `${APP_BASE.href}index.html#lol`
      : `${APP_BASE.href}index.html#lol/${encodeURIComponent(view)}`;
  }
  if (view === "skins") return new URL("lol", APP_BASE).href;
  return new URL(`lol/${encodeURIComponent(view)}`, APP_BASE).href;
}

export function buildSteamUrl(appid = null) {
  if (window.location.protocol === "file:") {
    return appid
      ? `${APP_BASE.href}index.html#steam/${encodeURIComponent(appid)}`
      : `${APP_BASE.href}index.html#steam`;
  }
  return appid
    ? new URL(`steam/${encodeURIComponent(appid)}`, APP_BASE).href
    : new URL("steam", APP_BASE).href;
}

export function buildXboxUrl(titleId = null) {
  if (window.location.protocol === "file:") {
    return titleId
      ? `${APP_BASE.href}index.html#xbox/${encodeURIComponent(titleId)}`
      : `${APP_BASE.href}index.html#xbox`;
  }
  return titleId
    ? new URL(`xbox/${encodeURIComponent(titleId)}`, APP_BASE).href
    : new URL("xbox", APP_BASE).href;
}

export function buildSpotifyUrl() {
  if (window.location.protocol === "file:") {
    return `${APP_BASE.href}index.html#spotify`;
  }
  return new URL("spotify", APP_BASE).href;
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
  if (state.activeVault === "hub") {
    document.title = "David's Game Vault";
    return;
  }

  if (state.activeVault === "steam") {
    const profileName = state.steamData?.profile?.personaName || state.steamVanity || "Steam";
    if (state.steamSelectedAppId) {
      const game = (state.steamData?.games || []).find(
        (g) => String(g.appid) === String(state.steamSelectedAppId)
      );
      const cached = state.steamAchievementsByApp.get(String(state.steamSelectedAppId));
      const gameName = game?.name || cached?.gameName || `App ${state.steamSelectedAppId}`;
      document.title = `${gameName} Trophies â€” ${profileName} (Steam)`;
      return;
    }
    document.title = `Steam Vault â€” ${profileName}`;
    return;
  }

  if (state.activeVault === "xbox") {
    const gamertag = state.xboxData?.profile?.gamertag || state.xboxGamertag || "Xbox";
    if (state.xboxSelectedTitleId) {
      const game = (state.xboxData?.games || []).find(
        (g) => String(g.titleId) === String(state.xboxSelectedTitleId)
      );
      const gameName = game?.name || `Title ${state.xboxSelectedTitleId}`;
      document.title = `${gameName} Achievements â€” ${gamertag} (Xbox)`;
      return;
    }
    document.title = `Xbox Vault â€” ${gamertag}`;
    return;
  }

  if (state.activeVault === "spotify") {
    const sp = state.spotifyNow;
    document.title =
      sp?.isPlaying && sp.track ? `${sp.track.name} â€” Spotify Vault` : "Spotify â€” Game Vault";
    return;
  }

  // LoL Vault
  const name = state.userData?.summoner || "LoL";
  if (state.activeChamp) {
    document.title = `${state.activeChamp.name} Skins â€” ${name}`;
  } else if (state.activeTab === "inventory") {
    document.title = `Inventory â€” ${name}`;
  } else if (state.activeTab === "live") {
    document.title = state.liveGame?.inGame ? `Live Match â€” ${name}` : `Live â€” ${name}`;
  } else if (state.activeTab === "matches") {
    document.title = `Matches â€” ${name}`;
  } else {
    document.title = `${name} â€” LoL Vault`;
  }
}
