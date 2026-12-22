export const DDRAGON_BASE = "https://ddragon.leagueoflegends.com";
export const CDRAGON_GAME_DATA_BASE =
  "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default";
export const CDRAGON_SKINS_URL = `${CDRAGON_GAME_DATA_BASE}/v1/skins.json`;
export const CDRAGON_WARD_SKINS_URL = `${CDRAGON_GAME_DATA_BASE}/v1/ward-skins.json`;
export const CDRAGON_ICONS_URL = `${CDRAGON_GAME_DATA_BASE}/v1/summoner-icons.json`;
export const CDRAGON_EMOTES_URL = `${CDRAGON_GAME_DATA_BASE}/v1/summoner-emotes.json`;
export const CDRAGON_RANK_CREST_BASE =
  "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests";
export const LANYARD_API_BASE = "https://api.lanyard.rest/v1/users";
export const LANYARD_WS_URL = "wss://api.lanyard.rest/socket";

export const LOCAL_API_STORAGE_KEY = "lolskin_live_api_url";

export const APP_BASE = new URL("../", import.meta.url);

export const QUEUE_LABELS = {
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

export const state = {
  // Top-level Vault routing ("hub" | "lol" | "steam" | "xbox" | "spotify")
  activeVault: "hub",

  // LoL catalog & account data
  patch: "",
  championsById: new Map(),
  championBySlug: new Map(),
  summonerSpellsById: new Map(),
  totalCatalogSkins: 0,
  rarityMap: new Map(),
  chromasById: new Map(),
  chromasBySkinId: new Map(),
  wardSkinsCatalog: new Map(),
  iconsCatalog: new Map(),
  emotesCatalog: new Map(),
  inventoryCatalogsLoading: false,
  inventoryCatalogsLoaded: false,

  userData: null,
  inventoryData: null,
  fromShareLink: false,
  liveApiUrl: "",
  isLiveHydrated: false,

  liveGame: null,
  liveGameLoading: false,
  liveGameError: "",
  liveClockTimer: null,
  livePollTimer: null,

  // Spotify live state
  spotifyNow: null,
  spotifyDetails: null,
  spotifyDetailsByRange: new Map(),
  spotifyRange: "this_week",
  spotifyLoading: false,
  spotifyError: "",
  spotifyFetchedAtMs: 0,
  spotifyPollTimer: null,
  spotifyTickTimer: null,
  spotifyAutoRefreshPending: false,
  spotifyDemoMode: false,

  // Discord live state
  discordUserId: "",
  discordUsername: "",
  discordPresence: null,
  discordError: "",
  discordNotMonitored: false,
  discordPollTimer: null,
  discordWs: null,
  discordWsHeartbeat: null,

  // Steam Vault state
  steamVanity: "sassygauss",
  steamProfileUrl: "https://steamcommunity.com/id/sassygauss/",
  steamData: null,
  steamLocalSnapshot: null,
  steamLoading: false,
  steamError: "",
  steamDemoMode: false,
  steamSelectedAppId: null,
  steamAchievementsByApp: new Map(),
  steamAchievementsLoading: false,
  steamAchievementsError: "",
  steamSearch: "",
  steamFilter: "all",
  steamSort: "playtime-desc",
  steamViewMode: "grid",
  steamTrophySearch: "",
  steamTrophyFilter: "all",
  steamTrophySort: "unlocked-first",

  // Xbox Vault state
  xboxGamertag: "Davidjc4413",
  xboxData: null,
  xboxLocalSnapshot: null,
  xboxLoading: false,
  xboxError: "",
  xboxDemoMode: false,
  xboxSelectedTitleId: null,
  xboxAchievementsByTitle: new Map(),
  xboxAchievementsLoading: false,
  xboxAchievementsError: "",
  xboxSearch: "",
  xboxFilter: "xbox-games",
  xboxSort: "recent-desc",
  xboxViewMode: "grid",
  xboxTrophySearch: "",
  xboxTrophyFilter: "all",
  xboxTrophySort: "unlocked-first",

  // LoL view state
  activeTab: "skins",
  activeChamp: null,
  showUnownedInSpotlight: false,
  viewMode: "grouped",
  search: "",
  rarityFilter: "all",
  sortBy: "count-desc",
  matchFilter: "all",

  inventorySubTab: "loot",
  inventorySearch: "",
  inventoryLootFilter: "all",
  inventoryChampsFilter: "owned",
  inventoryIconsLimit: 60,

  renderedSkinsFlat: [],
  modalIndex: -1,
};

export function resolveLiveApiUrl() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("api");
  if (fromQuery) {
    const cleaned = fromQuery.trim().replace(/\/+$/, "");
    try {
      localStorage.setItem(LOCAL_API_STORAGE_KEY, cleaned);
    } catch {}
    return cleaned;
  }
  const cfg = window.VAULT_CONFIG || window.LOL_CONFIG || {};
  const fromConfig = (cfg.liveApiUrl || "").trim().replace(/\/+$/, "");
  if (fromConfig) return fromConfig;
  try {
    const fromStorage = (localStorage.getItem(LOCAL_API_STORAGE_KEY) || "").trim().replace(/\/+$/, "");
    if (fromStorage) return fromStorage;
  } catch {}
  return "";
}

export function resolveDiscordConfig() {
  const params = new URLSearchParams(window.location.search);
  const cfg = window.VAULT_CONFIG || window.LOL_CONFIG || {};
  const rawId = (params.get("discord") || cfg.discordUserId || "").trim();
  const userId = /^\d{15,22}$/.test(rawId) ? rawId : "";
  const rawName = (cfg.discordUsername || "").trim().replace(/^@+/, "");
  return { userId, username: rawName };
}

export function resolveVaultConfig() {
  const cfg = window.VAULT_CONFIG || window.LOL_CONFIG || {};
  const steamVanity = String(cfg.steamVanity || "sassygauss").trim();
  const steamProfileUrl = String(
    cfg.steamProfileUrl || `https://steamcommunity.com/id/${encodeURIComponent(steamVanity)}/`
  ).trim();
  const xboxGamertag = String(cfg.xboxGamertag || "Davidjc4413").trim();
  return { steamVanity, steamProfileUrl, xboxGamertag };
}

export function getChampionMastery(champKey) {
  const raw = state.userData?.mastery?.[String(champKey)];
  if (!Array.isArray(raw) || raw.length < 2) return null;
  return { level: Number(raw[0]) || 0, points: Number(raw[1]) || 0 };
}

export function getOwnedChromasForSkin(skinId) {
  const list = state.inventoryData?.chromas;
  if (!Array.isArray(list) || !list.length) return [];
  const target = Number(skinId);
  return list.filter((c) => Number(c.skinId) === target);
}

export function getSpotifyProfileInfo() {
  const cfg = window.VAULT_CONFIG || window.LOL_CONFIG || {};
  const p = state.spotifyDetails?.profile || state.spotifyNow?.profile || null;
  const rawUrl = p?.url || cfg.spotifyProfileUrl || "";
  const url = typeof rawUrl === "string" && /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : "";
  if (!url) return null;
  return {
    url,
    displayName: p?.displayName || "",
    image: p?.image || "",
  };
}
