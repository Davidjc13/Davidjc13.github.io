import { getChampionMastery, getOwnedChromasForSkin, state } from "../state.js?v=15";
import { buildChampionUrl } from "../router.js?v=15";
import {
  attachFiddleFallback,
  createIcon,
  formatMasteryPoints,
  getChampIconUrl,
  getLoadingImgUrl,
  getSplashImgUrl,
} from "../utils.js?v=15";

function enrichSkin(champ, skin, ownedSet) {
  const meta = state.rarityMap.get(skin.id) || {
    rarityKey: "standard",
    rarityLabel: "Standard",
    isLegacy: false,
  };
  return {
    ...skin,
    champKey: champ.key,
    champId: champ.id,
    champName: champ.name,
    owned: ownedSet.has(skin.id),
    rarityKey: meta.rarityKey,
    rarityLabel: meta.rarityLabel,
    isLegacy: meta.isLegacy,
  };
}

function createSkinCard(skin, flatIndex, showChampLabel) {
  const card = document.createElement("article");
  card.className = `skin-card${skin.owned ? "" : " unowned"}`;
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `${skin.name} (${skin.champName})`);

  const img = document.createElement("img");
  img.loading = "lazy";
  img.alt = skin.name;
  img.src = getLoadingImgUrl(skin.champId, skin.num);
  attachFiddleFallback(img, "loading", skin.champId, skin.num);
  card.appendChild(img);

  const topBadges = document.createElement("div");
  topBadges.className = "skin-badges-top";

  const leftTag = document.createElement("span");
  if (!skin.owned) {
    leftTag.className = "skin-tag";
    leftTag.textContent = "Unowned";
    topBadges.appendChild(leftTag);
  } else if (skin.isLegacy) {
    leftTag.className = "skin-tag";
    leftTag.textContent = "Legacy";
    topBadges.appendChild(leftTag);
  } else {
    topBadges.appendChild(document.createElement("span"));
  }

  if (skin.rarityKey !== "standard") {
    const rTag = document.createElement("span");
    rTag.className = "skin-tag";
    const dot = document.createElement("span");
    dot.className = `rarity-dot rarity-${skin.rarityKey}`;
    rTag.append(dot, document.createTextNode(skin.rarityLabel));
    topBadges.appendChild(rTag);
  }
  card.appendChild(topBadges);

  const caption = document.createElement("div");
  caption.className = "skin-caption";
  if (showChampLabel) {
    const champLbl = document.createElement("div");
    champLbl.className = "skin-champ-label";
    champLbl.textContent = skin.champName;
    caption.appendChild(champLbl);
  }
  const nameEl = document.createElement("div");
  nameEl.className = "skin-name";
  nameEl.textContent = skin.name;
  caption.appendChild(nameEl);

  const ownedChromas = getOwnedChromasForSkin(skin.id);
  if (ownedChromas.length > 0) {
    const chromaRow = document.createElement("div");
    chromaRow.className = "skin-chroma-row";
    const dots = document.createElement("span");
    dots.className = "chroma-swatches";
    for (const ch of ownedChromas.slice(0, 4)) {
      const meta = state.chromasById.get(Number(ch.id));
      const hex = (meta?.colors?.[0] || ch.colors?.[0] || "#c9a86a");
      if (/^#[0-9a-fA-F]{3,8}$/.test(String(hex))) {
        const dot = document.createElement("span");
        dot.className = "chroma-swatch";
        dot.style.backgroundColor = hex;
        dots.appendChild(dot);
      }
    }
    const lbl = document.createElement("span");
    lbl.className = "skin-chroma-count";
    lbl.textContent = `${ownedChromas.length} chroma${ownedChromas.length === 1 ? "" : "s"}`;
    chromaRow.append(dots, lbl);
    caption.appendChild(chromaRow);
  }
  card.appendChild(caption);

  const open = () => openModal(flatIndex);
  card.addEventListener("click", open);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  });

  return card;
}

function renderChampionSpotlight(champ, ownedSet) {
  const spotlight = document.getElementById("champ-spotlight");
  const controls = document.getElementById("skins-controls");
  const resultsInfo = document.getElementById("results-info");
  const content = document.getElementById("content");
  const emptyState = document.getElementById("empty-state");
  const emptyMsg = document.getElementById("empty-state-msg");

  spotlight.classList.remove("hidden");
  controls.classList.add("hidden");

  document.getElementById("spotlight-bg").style.backgroundImage = `url("${getSplashImgUrl(champ.id, 0)}")`;
  const sIcon = document.getElementById("spotlight-icon");
  sIcon.src = getChampIconUrl(champ.id);
  sIcon.alt = champ.name;
  document.getElementById("spotlight-name").textContent = champ.name;
  document.getElementById("spotlight-title").textContent = champ.title;

  const allSkins = champ.skins.map((s) => enrichSkin(champ, s, ownedSet));
  const ownedSkins = allSkins.filter((s) => s.owned);
  const displaySkins = state.showUnownedInSpotlight ? allSkins : ownedSkins;

  const badges = document.getElementById("spotlight-badges");
  badges.innerHTML = "";
  const ownedSpan = document.createElement("span");
  ownedSpan.textContent = `${ownedSkins.length} / ${allSkins.length} skins owned`;
  badges.appendChild(ownedSpan);

  const mastery = getChampionMastery(champ.key);
  if (mastery && mastery.points > 0) {
    const sep = document.createElement("span");
    sep.textContent = "Â·";
    const mSpan = document.createElement("span");
    mSpan.textContent = `Mastery ${mastery.level} (${formatMasteryPoints(mastery.points)} pts)`;
    badges.append(sep, mSpan);
  }

  state.renderedSkinsFlat = displaySkins;
  resultsInfo.textContent = state.showUnownedInSpotlight
    ? `${displaySkins.length} total skins (${ownedSkins.length} owned)`
    : `${ownedSkins.length} owned skin${ownedSkins.length === 1 ? "" : "s"}`;

  content.innerHTML = "";
  if (displaySkins.length === 0) {
    emptyMsg.textContent = `No owned skins for ${champ.name}. Enable "Show unowned" above to browse all ${allSkins.length} skins.`;
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  const grid = document.createElement("div");
  grid.className = "skins-grid";
  displaySkins.forEach((skin, idx) => grid.appendChild(createSkinCard(skin, idx, false)));
  content.appendChild(grid);
}

export function renderSkins(onSelectChampion) {
  if (!state.userData || state.championsById.size === 0) return;
  const ownedSet = new Set((state.userData.skinIds || []).map(Number));

  if (state.activeChamp) {
    renderChampionSpotlight(state.activeChamp, ownedSet);
    return;
  }

  document.getElementById("champ-spotlight").classList.add("hidden");
  document.getElementById("skins-controls").classList.remove("hidden");

  const query = state.search.trim().toLowerCase();
  const rarity = state.rarityFilter;
  const filteredGroups = [];

  for (const champ of state.championsById.values()) {
    const champMatches = query && champ.name.toLowerCase().includes(query);
    const ownedSkins = [];
    for (const s of champ.skins) {
      if (!ownedSet.has(s.id)) continue;
      const enriched = enrichSkin(champ, s, ownedSet);
      if (rarity !== "all" && enriched.rarityKey !== rarity) continue;
      if (query && !champMatches && !enriched.name.toLowerCase().includes(query)) continue;
      ownedSkins.push(enriched);
    }

    if (ownedSkins.length > 0) {
      const mastery = getChampionMastery(champ.key);
      filteredGroups.push({
        champ,
        ownedSkins,
        totalChampSkins: champ.skins.length,
        mastery,
        masteryPoints: mastery ? mastery.points : 0,
      });
    }
  }

  filteredGroups.sort((a, b) => {
    if (state.sortBy === "count-desc") {
      return b.ownedSkins.length - a.ownedSkins.length || a.champ.name.localeCompare(b.champ.name);
    }
    if (state.sortBy === "count-asc") {
      return a.ownedSkins.length - b.ownedSkins.length || a.champ.name.localeCompare(b.champ.name);
    }
    if (state.sortBy === "mastery-desc") {
      return b.masteryPoints - a.masteryPoints || b.ownedSkins.length - a.ownedSkins.length;
    }
    return a.champ.name.localeCompare(b.champ.name);
  });

  const flatSkins = [];
  for (const g of filteredGroups) {
    for (const s of g.ownedSkins) flatSkins.push(s);
  }
  state.renderedSkinsFlat = flatSkins;

  document.getElementById("results-info").textContent =
    `${flatSkins.length} skin${flatSkins.length === 1 ? "" : "s"} across ${filteredGroups.length} champion${filteredGroups.length === 1 ? "" : "s"}`;

  const content = document.getElementById("content");
  const emptyState = document.getElementById("empty-state");
  content.innerHTML = "";
  document.getElementById("empty-state-msg").textContent = "No skins match your current filters.";
  emptyState.classList.toggle("hidden", flatSkins.length > 0);
  if (flatSkins.length === 0) return;

  const frag = document.createDocumentFragment();

  if (state.viewMode === "gallery") {
    const grid = document.createElement("div");
    grid.className = "skins-grid";
    flatSkins.forEach((skin, idx) => grid.appendChild(createSkinCard(skin, idx, true)));
    frag.appendChild(grid);
  } else {
    let runningIdx = 0;
    for (const g of filteredGroups) {
      const section = document.createElement("section");
      section.className = "champ-group";

      const head = document.createElement("div");
      head.className = "champ-group-head";

      const link = document.createElement("a");
      link.className = "champ-link";
      link.href = buildChampionUrl(g.champ);
      link.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        if (onSelectChampion) onSelectChampion(g.champ, "push");
      });

      const icon = document.createElement("img");
      icon.className = "champ-icon";
      icon.loading = "lazy";
      icon.alt = g.champ.name;
      icon.src = getChampIconUrl(g.champ.id);
      link.appendChild(icon);

      const textWrap = document.createElement("div");
      const h2 = document.createElement("h2");
      h2.className = "champ-name";
      h2.append(document.createTextNode(g.champ.name), createIcon("arrowUpRight", true));
      const sub = document.createElement("div");
      sub.className = "champ-title";
      sub.textContent = g.champ.title;
      textWrap.append(h2, sub);
      link.appendChild(textWrap);

      const meta = document.createElement("div");
      meta.className = "champ-meta";
      if (g.mastery && g.mastery.points > 0) {
        const mEl = document.createElement("span");
        mEl.className = "champ-mastery";
        mEl.textContent = `M${g.mastery.level} Â· ${formatMasteryPoints(g.mastery.points)}`;
        meta.appendChild(mEl);
      }
      const cnt = document.createElement("span");
      cnt.textContent = `${g.ownedSkins.length}/${g.totalChampSkins}`;
      meta.appendChild(cnt);

      head.append(link, meta);
      section.appendChild(head);

      const grid = document.createElement("div");
      grid.className = "skins-grid";
      for (const skin of g.ownedSkins) {
        grid.appendChild(createSkinCard(skin, runningIdx++, false));
      }
      section.appendChild(grid);
      frag.appendChild(section);
    }
  }

  content.appendChild(frag);
}

// Lightbox Modal
export function openModal(index) {
  if (index < 0 || index >= state.renderedSkinsFlat.length) return;
  state.modalIndex = index;
  const skin = state.renderedSkinsFlat[index];

  const img = document.getElementById("modal-img");
  img.dataset.fallbackTried = "";
  img.src = getSplashImgUrl(skin.champId, skin.num);
  img.alt = skin.name;
  attachFiddleFallback(img, "splash", skin.champId, skin.num);

  document.getElementById("modal-champ").textContent = skin.champName;
  document.getElementById("modal-title").textContent = skin.name;

  const badges = document.getElementById("modal-badges");
  badges.innerHTML = "";

  const rTag = document.createElement("span");
  rTag.className = "skin-tag";
  const dot = document.createElement("span");
  dot.className = `rarity-dot rarity-${skin.rarityKey}`;
  rTag.append(dot, document.createTextNode(skin.rarityLabel));
  badges.appendChild(rTag);

  if (!skin.owned) {
    const tag = document.createElement("span");
    tag.className = "skin-tag";
    tag.textContent = "Unowned";
    badges.appendChild(tag);
  } else if (skin.isLegacy) {
    const tag = document.createElement("span");
    tag.className = "skin-tag";
    tag.textContent = "Legacy";
    badges.appendChild(tag);
  }

  const ownedChromas = getOwnedChromasForSkin(skin.id);
  if (ownedChromas.length > 0) {
    const cTag = document.createElement("span");
    cTag.className = "skin-tag";
    const dots = document.createElement("span");
    dots.className = "chroma-swatches";
    for (const ch of ownedChromas.slice(0, 5)) {
      const meta = state.chromasById.get(Number(ch.id));
      const hex = (meta?.colors?.[0] || ch.colors?.[0] || "#c9a86a");
      if (/^#[0-9a-fA-F]{3,8}$/.test(String(hex))) {
        const dot = document.createElement("span");
        dot.className = "chroma-swatch";
        dot.style.backgroundColor = hex;
        dots.appendChild(dot);
      }
    }
    cTag.append(dots, document.createTextNode(`${ownedChromas.length} Chroma${ownedChromas.length === 1 ? "" : "s"}`));
    badges.appendChild(cTag);
  }

  document.getElementById("modal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

export function closeModal() {
  document.getElementById("modal").classList.add("hidden");
  document.body.style.overflow = "";
  state.modalIndex = -1;
}

export function stepModal(delta) {
  if (state.modalIndex < 0 || state.renderedSkinsFlat.length === 0) return;
  const len = state.renderedSkinsFlat.length;
  openModal((state.modalIndex + delta + len) % len);
}
