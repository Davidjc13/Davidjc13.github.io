import { DDRAGON_BASE, LOCAL_API_STORAGE_KEY, QUEUE_LABELS, state } from "../state.js?v=15";
import { LIVE_ROLE_META, orderTeamByPosition } from "../roles.js?v=15";
import { buildChampionUrl } from "../router.js?v=15";
import {
  createIcon,
  formatClock,
  formatRelativeTime,
  formatTierLabel,
  getChampIconUrl,
  getProfileIconUrl,
  showToast,
} from "../utils.js?v=15";

export function createDemoLiveGame() {
  const myName = state.userData?.summoner || "david#papÃ¡";
  return {
    inGame: true,
    isDemoLive: true,
    checkedAt: new Date().toISOString(),
    summoner: myName,
    mapId: 11,
    queueId: 420,
    gameMode: "CLASSIC",
    positionsOrdered: true,
    gameStartTime: Date.now() - 14 * 60 * 1000 - 22 * 1000,
    gameLength: 862,
    bannedChampions: [
      { championId: 238, teamId: 100 },
      { championId: 157, teamId: 100 },
      { championId: 114, teamId: 100 },
      { championId: 222, teamId: 200 },
      { championId: 103, teamId: 200 },
      { championId: 64, teamId: 200 },
    ],
    participants: [
      { riotId: "TopLaner#EUW", isSelf: false, teamId: 100, position: "TOP", championId: 266, spell1Id: 4, spell2Id: 12, rank: { tier: "GOLD", division: "I", lp: 42, wins: 88, losses: 80 } },
      { riotId: "Jungler#EUW", isSelf: false, teamId: 100, position: "JUNGLE", championId: 254, spell1Id: 4, spell2Id: 11, rank: { tier: "PLATINUM", division: "IV", lp: 18, wins: 102, losses: 95 } },
      { riotId: "MidDiff#EUW", isSelf: false, teamId: 100, position: "MIDDLE", championId: 103, spell1Id: 4, spell2Id: 14, rank: { tier: "GOLD", division: "II", lp: 65, wins: 61, losses: 59 } },
      { riotId: myName, isSelf: true, teamId: 100, position: "BOTTOM", championId: 222, spell1Id: 4, spell2Id: 21, rank: state.userData?.ranked?.solo || { tier: "GOLD", division: "II", lp: 89, wins: 173, losses: 176 } },
      { riotId: "ThreshMain#EUW", isSelf: false, teamId: 100, position: "UTILITY", championId: 412, spell1Id: 4, spell2Id: 14, rank: { tier: "GOLD", division: "III", lp: 12, wins: 74, losses: 71 } },
      { riotId: "RivalTop#EUW", isSelf: false, teamId: 200, position: "TOP", championId: 122, spell1Id: 4, spell2Id: 6, rank: { tier: "GOLD", division: "II", lp: 55, wins: 90, losses: 86 } },
      { riotId: "RivalJgl#EUW", isSelf: false, teamId: 200, position: "JUNGLE", championId: 64, spell1Id: 4, spell2Id: 11, rank: { tier: "GOLD", division: "I", lp: 77, wins: 115, losses: 108 } },
      { riotId: "RivalMid#EUW", isSelf: false, teamId: 200, position: "MIDDLE", championId: 99, spell1Id: 4, spell2Id: 21, rank: { tier: "GOLD", division: "II", lp: 31, wins: 54, losses: 52 } },
      { riotId: "RivalAdc#EUW", isSelf: false, teamId: 200, position: "BOTTOM", championId: 67, spell1Id: 4, spell2Id: 7, rank: { tier: "GOLD", division: "I", lp: 10, wins: 82, losses: 79 } },
      { riotId: "RivalSup#EUW", isSelf: false, teamId: 200, position: "UTILITY", championId: 89, spell1Id: 4, spell2Id: 14, rank: { tier: "GOLD", division: "III", lp: 84, wins: 66, losses: 68 } },
    ],
  };
}

export function renderLivePanel({ onSelectChampion, onSwitchTab, onRefreshLive, onConnectWorker }) {
  if (state.liveClockTimer) {
    clearInterval(state.liveClockTimer);
    state.liveClockTimer = null;
  }

  const container = document.getElementById("live-container");
  container.innerHTML = "";

  // Case 1: Active live match
  if (state.liveGame && state.liveGame.inGame) {
    const g = state.liveGame;
    const bar = document.createElement("div");
    bar.className = "live-topbar";

    const left = document.createElement("div");
    left.className = "live-topbar-left";

    const chip = document.createElement("span");
    chip.className = "live-chip";
    chip.innerHTML = `<span class="status-dot is-live"></span>`;
    chip.append(document.createTextNode(g.isDemoLive ? "Demo Match" : "Live"));

    const qTitle = document.createElement("span");
    qTitle.className = "live-queue-label";
    qTitle.textContent = QUEUE_LABELS[g.queueId] || g.gameMode || "Active Match";

    const clockEl = document.createElement("span");
    clockEl.className = "live-clock";

    const updateClock = () => {
      const elapsed =
        g.gameStartTime > 0
          ? Math.max(0, Math.floor((Date.now() - g.gameStartTime) / 1000))
          : g.gameLength || 0;
      clockEl.textContent = formatClock(elapsed);
    };
    updateClock();
    state.liveClockTimer = setInterval(updateClock, 1000);

    left.append(chip, qTitle, clockEl);

    const right = document.createElement("div");
    right.className = "spotlight-actions";
    if (g.isDemoLive) {
      const exitBtn = document.createElement("button");
      exitBtn.className = "btn btn-sm";
      exitBtn.type = "button";
      exitBtn.textContent = "Exit Preview";
      exitBtn.addEventListener("click", () => {
        state.liveGame = null;
        renderLivePanel({ onSelectChampion, onSwitchTab, onRefreshLive, onConnectWorker });
      });
      right.appendChild(exitBtn);
    } else {
      const refBtn = document.createElement("button");
      refBtn.className = "btn btn-sm";
      refBtn.type = "button";
      refBtn.append(createIcon("refresh", true), document.createTextNode("Refresh"));
      refBtn.addEventListener("click", () => onRefreshLive(true));
      right.appendChild(refBtn);
    }

    bar.append(left, right);
    container.appendChild(bar);

    const teamsGrid = document.createElement("div");
    teamsGrid.className = "live-teams-grid";

    const bluePlayers = orderTeamByPosition(
      (g.participants || []).filter((p) => p.teamId === 100),
      g
    );
    const redPlayers = orderTeamByPosition(
      (g.participants || []).filter((p) => p.teamId !== 100),
      g
    );
    const blueBans = (g.bannedChampions || []).filter((b) => b.teamId === 100 && b.championId > 0);
    const redBans = (g.bannedChampions || []).filter((b) => b.teamId !== 100 && b.championId > 0);

    const buildTeamCard = (label, cls, players, bans) => {
      const card = document.createElement("div");
      card.className = `team-card ${cls}`;

      const head = document.createElement("div");
      head.className = "team-head";
      const title = document.createElement("span");
      title.textContent = label;
      head.appendChild(title);

      if (bans.length > 0) {
        const bansWrap = document.createElement("div");
        bansWrap.className = "team-bans";
        const bLbl = document.createElement("span");
        bLbl.textContent = "Bans";
        bansWrap.appendChild(bLbl);
        for (const b of bans) {
          const c = state.championsById.get(b.championId);
          if (!c) continue;
          const img = document.createElement("img");
          img.className = "ban-icon";
          img.src = getChampIconUrl(c.id);
          img.alt = c.name;
          img.title = `Banned: ${c.name}`;
          bansWrap.appendChild(img);
        }
        head.appendChild(bansWrap);
      }
      card.appendChild(head);

      for (const p of players) {
        const champ = state.championsById.get(Number(p.championId));
        const roleMeta = p.position ? LIVE_ROLE_META[p.position] : null;
        const row = document.createElement("div");
        row.className = `live-row${p.isSelf ? " is-self" : ""}${roleMeta ? " has-role" : ""}`;

        if (roleMeta) {
          const rTag = document.createElement("span");
          rTag.className = `role-tag ${roleMeta.cls}`;
          rTag.textContent = roleMeta.short;
          rTag.title = roleMeta.label;
          row.appendChild(rTag);
        }

        const cLink = document.createElement("a");
        cLink.className = "live-champ-link";
        if (champ) {
          cLink.href = buildChampionUrl(champ);
          cLink.title = `View ${champ.name} skins`;
          cLink.addEventListener("click", (e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            onSelectChampion(champ, "push");
          });
        }
        const cImg = document.createElement("img");
        cImg.src = champ ? getChampIconUrl(champ.id) : getProfileIconUrl(29);
        cImg.alt = champ ? champ.name : "Champion";
        cLink.appendChild(cImg);

        const spells = document.createElement("div");
        spells.className = "live-spells";
        for (const sid of [p.spell1Id, p.spell2Id]) {
          const sKey = state.summonerSpellsById.get(Number(sid));
          if (sKey) {
            const sImg = document.createElement("img");
            sImg.src = `${DDRAGON_BASE}/cdn/${state.patch}/img/spell/${sKey}.png`;
            sImg.alt = sKey;
            spells.appendChild(sImg);
          }
        }

        const info = document.createElement("div");
        info.style.minWidth = "0";
        const nameEl = document.createElement("div");
        nameEl.className = "live-player-name";
        nameEl.textContent = p.riotId || "Summoner";
        if (p.isSelf) {
          const you = document.createElement("span");
          you.className = "you-pill";
          you.textContent = "YOU";
          nameEl.appendChild(you);
        }
        const champSub = document.createElement("div");
        champSub.className = "live-player-champ";
        champSub.textContent = champ ? champ.name : `Champion #${p.championId}`;
        info.append(nameEl, champSub);

        const rankWrap = document.createElement("div");
        rankWrap.className = "live-rank";
        if (p.rank && p.rank.tier) {
          const t = formatTierLabel(p.rank.tier);
          const div = p.rank.division ? ` ${p.rank.division}` : "";
          const total = (p.rank.wins || 0) + (p.rank.losses || 0);
          const wr = total > 0 ? Math.round((p.rank.wins / total) * 100) : 0;
          rankWrap.textContent = `${t}${div}`;
          const sub = document.createElement("div");
          sub.className = "live-rank-sub";
          sub.textContent = `${p.rank.lp} LP Â· ${wr}%`;
          rankWrap.appendChild(sub);
        } else {
          const sub = document.createElement("span");
          sub.className = "live-rank-sub";
          sub.textContent = "Unranked";
          rankWrap.appendChild(sub);
        }

        row.append(cLink, spells, info, rankWrap);
        card.appendChild(row);
      }

      return card;
    };

    teamsGrid.append(
      buildTeamCard("Blue Team", "blue", bluePlayers, blueBans),
      buildTeamCard("Red Team", "red", redPlayers, redBans)
    );
    container.appendChild(teamsGrid);
    return;
  }

  // Case 2: Worker not configured
  if (!state.liveApiUrl) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    panel.innerHTML = `
      <h2>Connect Live API</h2>
      <p>Connect your Cloudflare Worker proxy (<code>worker/worker.js</code>) for real-time ELO, Match History, and live match tracking.</p>
      <div class="setup-card">
        <strong>Setup:</strong>
        <ol>
          <li>Grab a Riot API key at <strong>developer.riotgames.com</strong>.</li>
          <li>Deploy <code>worker/worker.js</code> on Cloudflare Workers with secret <code>RIOT_API_KEY</code>.</li>
          <li>Paste your Worker URL below or into <code>config.js</code>.</li>
        </ol>
        <div class="setup-row">
          <input id="worker-url-input" class="input" type="url" placeholder="https://lolskin-track.your-name.workers.dev" />
          <button id="worker-url-save" class="btn btn-primary" type="button">Connect</button>
        </div>
      </div>
      <div class="actions-center">
        <button id="preview-live-btn" class="btn" type="button">Preview Demo Match</button>
        <button id="live-to-matches-btn" class="btn btn-ghost" type="button">View Match History</button>
      </div>
    `;
    container.appendChild(panel);

    panel.querySelector("#worker-url-save").addEventListener("click", async () => {
      const val = (panel.querySelector("#worker-url-input").value || "").trim().replace(/\/+$/, "");
      if (!val.startsWith("http")) {
        showToast("Enter a valid https:// Worker URL.");
        return;
      }
      state.liveApiUrl = val;
      try {
        localStorage.setItem(LOCAL_API_STORAGE_KEY, val);
      } catch {}
      showToast("Connecting to Workerâ€¦");
      await onConnectWorker();
    });

    panel.querySelector("#preview-live-btn").addEventListener("click", () => {
      state.liveGame = createDemoLiveGame();
      renderLivePanel({ onSelectChampion, onSwitchTab, onRefreshLive, onConnectWorker });
    });

    panel.querySelector("#live-to-matches-btn").addEventListener("click", () => {
      onSwitchTab("matches", "push");
    });
    return;
  }

  // Case 3: Loading
  if (state.liveGameLoading && !state.liveGame) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    panel.innerHTML = `<div class="spinner"></div><p>Checking live game statusâ€¦</p>`;
    container.appendChild(panel);
    return;
  }

  // Case 4: Idle / not in game
  const panel = document.createElement("div");
  panel.className = "state-panel";
  const summ = state.userData?.summoner || "Summoner";
  const checked = state.liveGame?.checkedAt
    ? ` Last checked ${formatRelativeTime(state.liveGame.checkedAt)} Â· auto-refreshes every 30s.`
    : "";

  const h2 = document.createElement("h2");
  h2.textContent = state.liveGameError
    ? "Could not check live game"
    : `${summ} is not in a game`;
  const p = document.createElement("p");
  p.textContent = state.liveGameError
    ? state.liveGameError
    : `When a match starts, both teams, lane matchups, ranks, summoner spells, and bans will appear here.${checked}`;

  const actions = document.createElement("div");
  actions.className = "actions-center";

  const checkBtn = document.createElement("button");
  checkBtn.className = "btn btn-primary";
  checkBtn.type = "button";
  checkBtn.append(createIcon("refresh", true), document.createTextNode("Check Again"));
  checkBtn.addEventListener("click", () => onRefreshLive(true));

  const previewBtn = document.createElement("button");
  previewBtn.className = "btn";
  previewBtn.type = "button";
  previewBtn.textContent = "Preview Match Layout";
  previewBtn.addEventListener("click", () => {
    state.liveGame = createDemoLiveGame();
    renderLivePanel({ onSelectChampion, onSwitchTab, onRefreshLive, onConnectWorker });
  });

  const matchesBtn = document.createElement("button");
  matchesBtn.className = "btn btn-ghost";
  matchesBtn.type = "button";
  matchesBtn.textContent = "Match History";
  matchesBtn.addEventListener("click", () => onSwitchTab("matches", "push"));

  actions.append(checkBtn, previewBtn, matchesBtn);
  panel.append(h2, p, actions);
  container.appendChild(panel);
}
