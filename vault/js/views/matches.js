import { QUEUE_LABELS, state } from "../state.js?v=15";
import { buildChampionUrl } from "../router.js?v=15";
import {
  formatDuration,
  formatRelativeTime,
  getChampIconUrl,
  getItemImgUrl,
  getProfileIconUrl,
} from "../utils.js?v=15";

export function renderMatches(onSelectChampion) {
  const allMatches = Array.isArray(state.userData?.matches) ? state.userData.matches : [];
  const filtered = allMatches.filter((m) => {
    if (state.matchFilter === "ranked") return m.queueId === 420 || m.queueId === 440;
    if (state.matchFilter === "wins") return Boolean(m.win);
    return true;
  });

  const listEl = document.getElementById("matches-list");
  const emptyEl = document.getElementById("matches-empty");
  const summaryEl = document.getElementById("matches-summary-line");

  listEl.innerHTML = "";
  listEl.classList.toggle("hidden", filtered.length === 0);
  emptyEl.classList.toggle("hidden", filtered.length > 0);
  if (filtered.length === 0) return;

  const wins = filtered.filter((m) => m.win).length;
  const wr = Math.round((wins / filtered.length) * 100);
  const liveTag = state.isLiveHydrated ? " Â· Live Riot API" : "";
  summaryEl.textContent = `${wins}W ${filtered.length - wins}L (${wr}% WR) across ${filtered.length} game${filtered.length === 1 ? "" : "s"}${liveTag}`;

  const frag = document.createDocumentFragment();
  for (const m of filtered) {
    const champ = state.championsById.get(Number(m.championId));
    const row = document.createElement("article");
    row.className = `match-row ${m.win ? "win" : "loss"}`;

    // Column 1: Queue, outcome, time
    const colMeta = document.createElement("div");
    const queue = document.createElement("div");
    queue.className = "match-queue";
    queue.textContent = QUEUE_LABELS[m.queueId] || m.gameMode || "Match";

    const outcome = document.createElement("div");
    outcome.className = "match-outcome";
    const oLabel = document.createElement("span");
    oLabel.className = "match-outcome-label";
    oLabel.textContent = m.win ? "Victory" : "Defeat";
    const oDur = document.createElement("span");
    oDur.className = "match-duration";
    oDur.textContent = formatDuration(m.duration);
    outcome.append(oLabel, oDur);

    const time = document.createElement("div");
    time.className = "match-time";
    time.textContent = formatRelativeTime(m.playedAt);
    colMeta.append(queue, outcome, time);

    // Column 2: Champion link
    const colChamp = document.createElement("a");
    colChamp.className = "match-champ";
    if (champ) {
      colChamp.href = buildChampionUrl(champ);
      colChamp.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        if (onSelectChampion) onSelectChampion(champ, "push");
      });
    }
    const cImg = document.createElement("img");
    cImg.loading = "lazy";
    cImg.alt = champ ? champ.name : "Champion";
    cImg.src = champ ? getChampIconUrl(champ.id) : getProfileIconUrl(29);

    const cInfo = document.createElement("div");
    const cName = document.createElement("div");
    cName.className = "match-champ-name";
    cName.textContent = champ ? champ.name : `Champion #${m.championId}`;
    const cSub = document.createElement("div");
    cSub.className = "match-champ-sub";
    cSub.textContent = champ ? "View skins" : "";
    cInfo.append(cName, cSub);
    colChamp.append(cImg, cInfo);

    // Column 3: KDA & CS/m
    const colStats = document.createElement("div");
    const kda = document.createElement("div");
    kda.className = "match-kda";
    kda.innerHTML = `${m.kills} / <span class="deaths">${m.deaths}</span> / ${m.assists}`;

    const ratio = m.deaths === 0 ? "Perfect" : `${((m.kills + m.assists) / m.deaths).toFixed(2)}:1`;
    const mins = Math.max(1, (Number(m.duration) || 60) / 60);
    const csMin = ((Number(m.cs) || 0) / mins).toFixed(1);
    const kdaSub = document.createElement("div");
    kdaSub.className = "match-kda-sub";
    kdaSub.textContent = `${ratio} Â· ${m.cs || 0} CS (${csMin}/m)`;
    colStats.append(kda, kdaSub);

    // Column 4: Items
    const colItems = document.createElement("div");
    colItems.className = "match-items";
    const items = Array.isArray(m.items) ? m.items.slice(0, 6) : [];
    for (let i = 0; i < 6; i++) {
      const itemId = Number(items[i]) || 0;
      const slot = document.createElement("div");
      slot.className = "item-slot";
      if (itemId > 0) {
        const img = document.createElement("img");
        img.loading = "lazy";
        img.alt = "";
        img.src = getItemImgUrl(itemId);
        img.onerror = () => img.remove();
        slot.appendChild(img);
      }
      colItems.appendChild(slot);
    }

    row.append(colMeta, colChamp, colStats, colItems);
    frag.appendChild(row);
  }

  listEl.appendChild(frag);
}
