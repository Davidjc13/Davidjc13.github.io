# Cloudflare Worker — Game Vault API Proxy (Riot, Steam, Xbox & Spotify)

This Cloudflare Worker keeps all API keys and tokens secret while serving live data for your **Game Vault** (`https://davidjc13.github.io/vault/`):

- **League of Legends (`/vault/lol`):** Ranked ELO, Match History, Mastery, and Live Active Game
- **Steam (`/vault/steam`):** Profile (`sassygauss`), Steam Level, Owned Games, Recently Played, and Per-Game Achievements with Global Rarity
- **Xbox (`/vault/xbox`):** Profile (`Davidjc4413`), Gamerscore (`G`), Presence, Title Library, and Per-Game Achievements with Rarity & Progression
- **Spotify (`/vault/spotify`):** Live Now Playing, Top Artists, Top Tracks, and Recently Played

---

## Deploying / Updating the Worker

### Option A — GitHub Auto-Deploy (Cloudflare Workers Builds)
Connect `Davidjc13/Davidjc13.github.io` (`main` branch) under **Settings → Build** with:
- **Root directory:** `/worker`
- **Deploy command:** `npx wrangler deploy`
- **Build watch paths (Include):** `worker/**`

### Option B — Manual Dashboard Edit
1. Open [dash.cloudflare.com](https://dash.cloudflare.com/) → **Workers & Pages** → select your worker (`lolskin-track`).
2. Click **Edit Code**, replace all code with the contents of `worker/worker.js`, and click **Deploy**.
3. Add the Secrets below under **Settings → Variables and Secrets**.

---

## Part 1 — Riot API Setup (Free)

1. Go to [developer.riotgames.com](https://developer.riotgames.com/) and copy your Personal API Key.
2. Add Cloudflare Worker Secret:
   - `RIOT_API_KEY`
3. Optional plain-text variables (defaults are already set in `worker.js`):
   - `RIOT_GAME_NAME` (`david`), `RIOT_TAG_LINE` (`papá`), `RIOT_PLATFORM` (`euw1`), `RIOT_REGION` (`europe`)

---

## Part 2 — Steam Vault Setup (`sassygauss`, Free)

1. Sign in to Steam and go to [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey).
2. Enter any domain (e.g. `davidjc13.github.io`), accept the terms, and register.
3. Make sure your Steam **Privacy Settings** have **My profile: Public** and **Game details: Public** (required by Steam for owned games & achievements).
4. Add Cloudflare Worker Secret:
   - `STEAM_API_KEY`
5. *(Optional)* Plain-text variables:
   - `STEAM_VANITY` (defaults to `sassygauss`)
   - `STEAM_ID` (optional 64-bit Steam ID override)

**Endpoints:**
- `GET /api/steam/profile`
- `GET /api/steam/achievements?appid=<appid>`

---

## Part 3 — Xbox Vault Setup (`Davidjc4413`, Free)

1. Go to [xbl.io](https://xbl.io) (OpenXBL) and sign in with your Microsoft / Xbox account (`Davidjc4413`).
2. Copy your free-tier **API Key** (150 requests/hour, no credit card required).
3. Add Cloudflare Worker Secret:
   - `OPENXBL_API_KEY`
4. *(Optional)* Plain-text variables:
   - `XBOX_GAMERTAG` (defaults to `Davidjc4413`)
   - `XBOX_XUID` (optional numeric XUID override)

> **Caching:** All OpenXBL responses are cached on Cloudflare's edge (10–30 minutes for profile/library/achievements, 2 minutes for presence) so normal browsing uses only a few requests per hour.

**Endpoints:**
- `GET /api/xbox/profile`
- `GET /api/xbox/achievements?titleId=<titleId>`

---

## Part 4 — Spotify Tracker Setup (Free)

1. Create an app at [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) with Redirect URI:
   `https://lolskin-track.david-jimenezcastro61.workers.dev/api/spotify/callback`
2. Add Cloudflare Worker Secrets:
   - `SPOTIFY_CLIENT_ID`
   - `SPOTIFY_CLIENT_SECRET`
3. Visit `<your-worker-url>/api/spotify/login`, authorize, and copy the refresh token into Secret:
   - `SPOTIFY_REFRESH_TOKEN`
