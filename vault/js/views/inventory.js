import { getChampionMastery, state } from "../state.js?v=15";
import {
  formatMasteryPoints,
  formatRelativeTime,
  getCDragonAssetUrl,
  getChampIconUrl,
  getLoadingImgUrl,
  getProfileIconUrl,
} from "../utils.js?v=15";

const SUB_TABS = [
  { id: "loot", label: "Hextech Loot" },
  { id: "chromas", label: "Chromas" },
  { id: "champions", label: "Champions" },
  { id: "wards", label: "Ward Skins" },
  { id: "icons", label: "Icons" },
  { id: "emotes", label: "Emotes" },
  { id: "eternals", label: "Eternals" },
];

const LOOT_RARITY_MAP = {
  ULTIMATE: { key: "ultimate", label: "Ultimate" },
  MYTHIC: { key: "mythic", label: "Mythic" },
  LEGENDARY: { key: "legendary", label: "Legendary" },
  EPIC: { key: "epic", label: "Epic" },
  EXALTED: { key: "exalted", label: "Exalted" },
};

function fmtNum(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "â€”";
  return Number(val).toLocaleString();
}

function getSubTabCount(inv, tabId) {
  switch (tabId) {
    case "loot":
      return inv.summary?.lootTotalUnits ?? (inv.loot || []).reduce((acc, i) => acc + (Number(i.count) || 0), 0);
    case "chromas":
      return (inv.chromas || []).length;
    case "champions":
      return (inv.champions || []).length;
    case "wards":
      return (inv.wardSkins || []).length;
    case "icons":
      return (inv.summonerIcons || []).length;
    case "emotes":
      return (inv.emotes || []).length;
    case "eternals":
      return (inv.eternals || []).length;
    default:
      return 0;
  }
}

function createSwatchesEl(colors) {
  const wrap = document.createElement("span");
  wrap.className = "chroma-swatches";
  const safeColors = (Array.isArray(colors) ? colors : []).filter((c) => /^#[0-9a-fA-F]{3,8}$/.test(String(c)));
  if (!safeColors.length) return wrap;
  for (const hex of safeColors.slice(0, 3)) {
    const dot = document.createElement("span");
    dot.className = "chroma-swatch";
    dot.style.backgroundColor = hex;
    wrap.appendChild(dot);
  }
  return wrap;
}

function normalizeLootGroup(item) {
  const cat = String(item.category || "").toUpperCase();
  const type = String(item.type || "").toUpperCase();
  if (cat === "SKIN" || type.includes("SKIN")) return "skin";
  if (cat === "CHAMPION" || type.includes("CHAMPION")) return "champion";
  if (cat === "CHEST" || type.includes("CHEST") || type.includes("KEY") || type.includes("MATERIAL")) return "chest";
  if (cat === "ETERNALS" || type.includes("STATSTONE") || type.includes("ETERNAL")) return "eternals";
  if (cat === "WARD_SKIN" || cat === "EMOTE" || cat === "SUMMONER_ICON") return "cosmetic";
  return "other";
}

function formatLootTypeLabel(item) {
  const t = String(item.type || item.category || "ITEM")
    .replace(/_/g, " ")
    .toLowerCase();
  return t.replace(/\b\w/g, (m) => m.toUpperCase());
}

function renderLootList(container, inv, query) {
  const filter = state.inventoryLootFilter || "all";
  const items = (inv.loot || []).filter((item) => {
    if (filter !== "all" && normalizeLootGroup(item) !== filter) return false;
    if (query) {
      const hay = `${item.name || ""} ${item.type || ""} ${item.category || ""} ${item.lootId || ""}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const meta = document.createElement("div");
  meta.className = "results-meta";
  const totalUnits = items.reduce((s, i) => s + (Number(i.count) || 0), 0);
  meta.textContent = `${items.length} loot stack${items.length === 1 ? "" : "s"} (${totalUnits.toLocaleString()} total units)`;
  container.appendChild(meta);

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No Hextech Loot items match your current filter.</p>";
    container.appendChild(empty);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "inv-loot-grid";

  for (const item of items) {
    const card = document.createElement("article");
    card.className = "inv-loot-card";

    const thumbWrap = document.createElement("div");
    thumbWrap.className = "inv-loot-thumb";
    const imgUrl = getCDragonAssetUrl(item.tilePath);
    if (imgUrl) {
      const img = document.createElement("img");
      img.loading = "lazy";
      img.alt = item.name || item.lootId || "Loot item";
      img.src = imgUrl;
      img.onerror = () => {
        img.remove();
        thumbWrap.classList.add("is-placeholder");
      };
      thumbWrap.appendChild(img);
    } else {
      thumbWrap.classList.add("is-placeholder");
    }

    if (Number(item.count) > 1) {
      const qty = document.createElement("span");
      qty.className = "inv-qty-badge mono";
      qty.textContent = `Ã—${item.count}`;
      thumbWrap.appendChild(qty);
    }

    const body = document.createElement("div");
    body.className = "inv-loot-body";

    const topRow = document.createElement("div");
    topRow.className = "inv-loot-top";
    const nameEl = document.createElement("div");
    nameEl.className = "inv-loot-name";
    nameEl.textContent = item.name || item.lootId;
    nameEl.title = item.name || item.lootId;
    topRow.appendChild(nameEl);

    const rarityInfo = LOOT_RARITY_MAP[String(item.rarity || "").toUpperCase()];
    if (rarityInfo) {
      const dot = document.createElement("span");
      dot.className = `rarity-dot rarity-${rarityInfo.key}`;
      dot.title = rarityInfo.label;
      topRow.appendChild(dot);
    }
    body.appendChild(topRow);

    const subRow = document.createElement("div");
    subRow.className = "inv-loot-meta";
    subRow.textContent = formatLootTypeLabel(item);
    if (String(item.itemStatus || "").toUpperCase() === "OWNED") {
      const ownedPill = document.createElement("span");
      ownedPill.className = "inv-pill is-owned";
      ownedPill.textContent = "Owned";
      subRow.appendChild(ownedPill);
    }
    body.appendChild(subRow);

    const dis = Number(item.disenchantValue) || 0;
    const upg = Number(item.upgradeEssenceValue) || 0;
    if (dis > 0 || upg > 0) {
      const foot = document.createElement("div");
      foot.className = "inv-loot-values mono";
      const bits = [];
      if (dis > 0) bits.push(`Disenchant ${dis.toLocaleString()}`);
      if (upg > 0) bits.push(`Upgrade ${upg.toLocaleString()}`);
      foot.textContent = bits.join(" Â· ");
      body.appendChild(foot);
    }

    card.append(thumbWrap, body);
    grid.appendChild(card);
  }

  container.appendChild(grid);
}

function renderChromasList(container, inv, query, onSelectChampion) {
  const chromas = (inv.chromas || []).map((ch) => {
    const cid = Number(ch.id);
    const sid = Number(ch.skinId);
    const champKey = Number(ch.championId) || Math.floor(sid / 1000);
    const champ = state.championsById.get(champKey);
    const parentSkin = champ?.skins?.find((s) => s.id === sid) || null;
    const cdragon = state.chromasById.get(cid) || null;
    return {
      id: cid,
      skinId: sid,
      champ,
      champName: champ?.name || `Champion #${champKey}`,
      skinName: parentSkin?.name || `Skin #${sid}`,
      skinNum: parentSkin?.num ?? sid % 1000,
      name: cdragon?.name || `Chroma #${cid}`,
      colors: cdragon?.colors?.length ? cdragon.colors : ch.colors || [],
      chromaPath: cdragon?.chromaPath || "",
    };
  });

  const filtered = chromas.filter((c) => {
    if (!query) return true;
    const hay = `${c.name} ${c.skinName} ${c.champName}`.toLowerCase();
    return hay.includes(query);
  });

  const meta = document.createElement("div");
  meta.className = "results-meta";
  meta.textContent = `${filtered.length} owned chroma${filtered.length === 1 ? "" : "s"}`;
  container.appendChild(meta);

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No chromas match your search.</p>";
    container.appendChild(empty);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "inv-cosmetics-grid";

  for (const ch of filtered) {
    const card = document.createElement("article");
    card.className = "inv-cosmetic-card";

    const imgWrap = document.createElement("div");
    imgWrap.className = "inv-cosmetic-media is-chroma";
    const img = document.createElement("img");
    img.loading = "lazy";
    img.alt = ch.name;
    const chromaImg = getCDragonAssetUrl(ch.chromaPath);
    if (chromaImg) {
      img.src = chromaImg;
      img.onerror = () => {
        if (ch.champ) img.src = getLoadingImgUrl(ch.champ.id, ch.skinNum);
      };
    } else if (ch.champ) {
      img.src = getLoadingImgUrl(ch.champ.id, ch.skinNum);
    }
    imgWrap.appendChild(img);

    const swatches = createSwatchesEl(ch.colors);
    if (swatches.childElementCount > 0) {
      swatches.classList.add("is-overlay");
      imgWrap.appendChild(swatches);
    }

    const body = document.createElement("div");
    body.className = "inv-cosmetic-body";

    const title = document.createElement("div");
    title.className = "inv-cosmetic-name";
    title.textContent = ch.name;
    title.title = ch.name;

    const sub = document.createElement("div");
    sub.className = "inv-cosmetic-sub";
    if (ch.champ && onSelectChampion) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inv-inline-link";
      btn.textContent = `${ch.champName} Â· ${ch.skinName}`;
      btn.addEventListener("click", () => onSelectChampion(ch.champ, "push"));
      sub.appendChild(btn);
    } else {
      sub.textContent = `${ch.champName} Â· ${ch.skinName}`;
    }

    body.append(title, sub);
    card.append(imgWrap, body);
    grid.appendChild(card);
  }

  container.appendChild(grid);
}

function renderChampionsList(container, inv, query, onSelectChampion) {
  const ownedChampSet = new Set((inv.champions || []).map(Number));
  const ownedSkinSet = new Set((inv.skins || state.userData?.skinIds || []).map(Number));
  const filter = state.inventoryChampsFilter || "owned";

  const champs = [...state.championsById.values()]
    .map((champ) => {
      const owned = ownedChampSet.has(champ.key);
      const mastery = getChampionMastery(champ.key);
      const ownedSkinsCount = champ.skins.filter((s) => ownedSkinSet.has(s.id)).length;
      return { champ, owned, mastery, ownedSkinsCount };
    })
    .filter((entry) => {
      if (filter === "owned" && !entry.owned) return false;
      if (filter === "unowned" && entry.owned) return false;
      if (query && !entry.champ.name.toLowerCase().includes(query)) return false;
      return true;
    })
    .sort((a, b) => a.champ.name.localeCompare(b.champ.name));

  const meta = document.createElement("div");
  meta.className = "results-meta";
  meta.textContent = `${champs.length} champion${champs.length === 1 ? "" : "s"} (${ownedChampSet.size}/${state.championsById.size} owned)`;
  container.appendChild(meta);

  if (!champs.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No champions match your filter.</p>";
    container.appendChild(empty);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "inv-champs-grid";

  for (const item of champs) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `inv-champ-card${item.owned ? "" : " is-unowned"}`;
    btn.addEventListener("click", () => {
      if (onSelectChampion) onSelectChampion(item.champ, "push");
    });

    const icon = document.createElement("img");
    icon.className = "inv-champ-icon";
    icon.loading = "lazy";
    icon.alt = item.champ.name;
    icon.src = getChampIconUrl(item.champ.id);

    const info = document.createElement("div");
    info.className = "inv-champ-info";
    const name = document.createElement("div");
    name.className = "inv-champ-name";
    name.textContent = item.champ.name;

    const sub = document.createElement("div");
    sub.className = "inv-champ-sub mono";
    const parts = [`${item.ownedSkinsCount}/${item.champ.skins.length} skins`];
    if (item.mastery && item.mastery.points > 0) {
      parts.push(`M${item.mastery.level} Â· ${formatMasteryPoints(item.mastery.points)}`);
    }
    sub.textContent = parts.join(" Â· ");

    info.append(name, sub);
    btn.append(icon, info);
    grid.appendChild(btn);
  }

  container.appendChild(grid);
}

function renderWardSkinsList(container, inv, query) {
  const wards = (inv.wardSkins || [])
    .map((id) => {
      const wid = Number(id);
      const cat = state.wardSkinsCatalog.get(wid);
      return {
        id: wid,
        name: cat?.name || `Ward Skin #${wid}`,
        isLegacy: Boolean(cat?.isLegacy),
        imagePath: cat?.imagePath || "",
      };
    })
    .filter((w) => !query || w.name.toLowerCase().includes(query) || String(w.id).includes(query))
    .sort((a, b) => a.name.localeCompare(b.name));

  const meta = document.createElement("div");
  meta.className = "results-meta";
  meta.textContent = `${wards.length} owned ward skin${wards.length === 1 ? "" : "s"}`;
  container.appendChild(meta);

  if (!wards.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No ward skins match your search.</p>";
    container.appendChild(empty);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "inv-cosmetics-grid";

  for (const w of wards) {
    const card = document.createElement("article");
    card.className = "inv-cosmetic-card";

    const media = document.createElement("div");
    media.className = "inv-cosmetic-media is-ward";
    const url = getCDragonAssetUrl(w.imagePath);
    if (url) {
      const img = document.createElement("img");
      img.loading = "lazy";
      img.alt = w.name;
      img.src = url;
      img.onerror = () => img.remove();
      media.appendChild(img);
    }
    if (w.isLegacy) {
      const tag = document.createElement("span");
      tag.className = "skin-tag inv-corner-tag";
      tag.textContent = "Legacy";
      media.appendChild(tag);
    }

    const body = document.createElement("div");
    body.className = "inv-cosmetic-body";
    const name = document.createElement("div");
    name.className = "inv-cosmetic-name";
    name.textContent = w.name;
    name.title = w.name;
    body.appendChild(name);

    card.append(media, body);
    grid.appendChild(card);
  }

  container.appendChild(grid);
}

function renderIconsList(container, inv, query, onRerenderBody) {
  const icons = (inv.summonerIcons || [])
    .map((id) => {
      const iid = Number(id);
      const cat = state.iconsCatalog.get(iid);
      return {
        id: iid,
        title: cat?.title || `Summoner Icon #${iid}`,
        year: cat?.yearReleased || 0,
        imagePath: cat?.imagePath || "",
      };
    })
    .filter((ic) => {
      if (!query) return true;
      return (
        ic.title.toLowerCase().includes(query) ||
        String(ic.id).includes(query) ||
        (ic.year && String(ic.year).includes(query))
      );
    })
    .sort((a, b) => (b.year || 0) - (a.year || 0) || b.id - a.id);

  const meta = document.createElement("div");
  meta.className = "results-meta";
  meta.textContent = `${icons.length} owned summoner icon${icons.length === 1 ? "" : "s"}`;
  container.appendChild(meta);

  if (!icons.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No summoner icons match your search.</p>";
    container.appendChild(empty);
    return;
  }

  const limit = state.inventoryIconsLimit || 60;
  const visible = icons.slice(0, limit);

  const grid = document.createElement("div");
  grid.className = "inv-icons-grid";

  for (const ic of visible) {
    const card = document.createElement("article");
    card.className = "inv-icon-card";
    card.title = ic.year ? `${ic.title} (${ic.year})` : ic.title;

    const img = document.createElement("img");
    img.className = "inv-icon-img";
    img.loading = "lazy";
    img.alt = ic.title;
    const cdragonUrl = getCDragonAssetUrl(ic.imagePath);
    img.src = getProfileIconUrl(ic.id);
    img.onerror = () => {
      if (cdragonUrl && !img.dataset.fallbackTried) {
        img.dataset.fallbackTried = "1";
        img.src = cdragonUrl;
      }
    };

    const caption = document.createElement("div");
    caption.className = "inv-icon-caption";
    caption.textContent = ic.title;

    card.append(img, caption);
    grid.appendChild(card);
  }

  container.appendChild(grid);

  if (icons.length > visible.length) {
    const moreWrap = document.createElement("div");
    moreWrap.className = "inv-load-more";
    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "btn btn-sm";
    moreBtn.textContent = `Show more (${icons.length - visible.length} remaining)`;
    moreBtn.addEventListener("click", () => {
      state.inventoryIconsLimit = limit + 90;
      onRerenderBody();
    });
    moreWrap.appendChild(moreBtn);
    container.appendChild(moreWrap);
  }
}

function renderEmotesList(container, inv, query) {
  const emotes = (inv.emotes || [])
    .map((id) => {
      const eid = Number(id);
      const cat = state.emotesCatalog.get(eid);
      return {
        id: eid,
        name: cat?.name || `Emote #${eid}`,
        iconPath: cat?.inventoryIcon || "",
      };
    })
    .filter((em) => !query || em.name.toLowerCase().includes(query) || String(em.id).includes(query))
    .sort((a, b) => a.name.localeCompare(b.name));

  const meta = document.createElement("div");
  meta.className = "results-meta";
  meta.textContent = `${emotes.length} owned emote${emotes.length === 1 ? "" : "s"}`;
  container.appendChild(meta);

  if (!emotes.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No emotes match your search.</p>";
    container.appendChild(empty);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "inv-emotes-grid";

  for (const em of emotes) {
    const card = document.createElement("article");
    card.className = "inv-emote-card";
    card.title = em.name;

    const media = document.createElement("div");
    media.className = "inv-emote-media";
    const url = getCDragonAssetUrl(em.iconPath);
    if (url) {
      const img = document.createElement("img");
      img.loading = "lazy";
      img.alt = em.name;
      img.src = url;
      img.onerror = () => img.remove();
      media.appendChild(img);
    }

    const name = document.createElement("div");
    name.className = "inv-icon-caption";
    name.textContent = em.name;

    card.append(media, name);
    grid.appendChild(card);
  }

  container.appendChild(grid);
}

function renderEternalsList(container, inv, query, onSelectChampion) {
  const eternals = (inv.eternals || [])
    .map((et) => {
      const champ = state.championsById.get(Number(et.championId));
      return {
        ...et,
        champ,
        champName: champ?.name || (et.championId ? `Champion #${et.championId}` : "Account"),
      };
    })
    .filter((et) => {
      if (!query) return true;
      const hay = `${et.champName} ${et.name || ""}`.toLowerCase();
      return hay.includes(query);
    })
    .sort((a, b) => (Number(b.milestonesPassed) || 0) - (Number(a.milestonesPassed) || 0) || a.champName.localeCompare(b.champName));

  const meta = document.createElement("div");
  meta.className = "results-meta";
  meta.textContent = `${eternals.length} owned Eternals set${eternals.length === 1 ? "" : "s"}`;
  container.appendChild(meta);

  if (!eternals.length) {
    const empty = document.createElement("div");
    empty.className = "state-panel";
    empty.innerHTML = "<p>No Eternals sets match your search.</p>";
    container.appendChild(empty);
    return;
  }

  const list = document.createElement("div");
  list.className = "inv-eternals-list";

  for (const et of eternals) {
    const row = document.createElement("article");
    row.className = "inv-eternal-card";

    const head = document.createElement("div");
    head.className = "inv-eternal-head";

    const left = document.createElement("div");
    left.className = "inv-eternal-title-wrap";
    if (et.champ) {
      const icon = document.createElement("img");
      icon.className = "inv-eternal-champ-icon";
      icon.loading = "lazy";
      icon.alt = et.champ.name;
      icon.src = getChampIconUrl(et.champ.id);
      left.appendChild(icon);
    }

    const titles = document.createElement("div");
    const cName = document.createElement("div");
    cName.className = "inv-eternal-champ";
    if (et.champ && onSelectChampion) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inv-inline-link";
      btn.textContent = et.champName;
      btn.addEventListener("click", () => onSelectChampion(et.champ, "push"));
      cName.appendChild(btn);
    } else {
      cName.textContent = et.champName;
    }

    const sName = document.createElement("div");
    sName.className = "inv-cosmetic-sub";
    sName.textContent = et.name || "Eternals";
    titles.append(cName, sName);
    left.appendChild(titles);

    const msBadge = document.createElement("span");
    msBadge.className = "inv-pill mono";
    msBadge.textContent = `${Number(et.milestonesPassed) || 0} milestones`;

    head.append(left, msBadge);
    row.appendChild(head);

    if (Array.isArray(et.stats) && et.stats.length > 0) {
      const statsWrap = document.createElement("div");
      statsWrap.className = "inv-eternal-stats";
      for (const st of et.stats) {
        const chip = document.createElement("div");
        chip.className = "inv-eternal-stat";
        const n = document.createElement("span");
        n.className = "inv-eternal-stat-name";
        n.textContent = st.name;
        const v = document.createElement("span");
        v.className = "inv-eternal-stat-val mono";
        v.textContent = st.milestone ? `${st.value} (${st.milestone})` : st.value;
        chip.append(n, v);
        statsWrap.appendChild(chip);
      }
      row.appendChild(statsWrap);
    }

    list.appendChild(row);
  }

  container.appendChild(list);
}

export function renderInventory(onSelectChampion) {
  const root = document.getElementById("inventory-container");
  if (!root) return;

  const inv = state.inventoryData;
  root.innerHTML = "";

  if (!inv) {
    const panel = document.createElement("div");
    panel.className = "state-panel";
    panel.innerHTML = `
      <h2>Inventory Not Synced Yet</h2>
      <p>Open League of Legends and run <code>sync-inventory.bat</code> (or <code>sync-and-publish.bat</code>) to load your full collection, chromas, ward skins, icons, emotes, Eternals, Hextech Loot, and non-RP currencies.</p>
    `;
    root.appendChild(panel);
    return;
  }

  // Section header
  const headerBar = document.createElement("div");
  headerBar.className = "section-bar";
  const headerLeft = document.createElement("div");
  const h2 = document.createElement("h2");
  h2.className = "section-title";
  h2.textContent = "Account Inventory";
  const sub = document.createElement("p");
  sub.className = "section-subtitle";
  const syncedLabel = inv.syncedAt ? `Synced ${formatRelativeTime(inv.syncedAt)}` : "Local inventory snapshot";
  const catalogNote = state.inventoryCatalogsLoading ? " Â· Loading artwork catalogâ€¦" : "";
  sub.textContent = `${syncedLabel}${catalogNote}`;
  headerLeft.append(h2, sub);
  headerBar.appendChild(headerLeft);

  const failedCategories = Object.entries(inv.syncStatus || {})
    .filter(([, st]) => st && st !== "ok")
    .map(([k]) => k);
  if (failedCategories.length > 0) {
    const warnPill = document.createElement("span");
    warnPill.className = "inv-pill is-warn";
    warnPill.textContent = `Partial sync (${failedCategories.join(", ")})`;
    headerBar.appendChild(warnPill);
  }
  root.appendChild(headerBar);

  // Currencies & Inventory Summary Strip (RP is never stored or displayed)
  const curr = inv.currencies || {};
  const totalItems =
    (inv.champions?.length || 0) +
    (inv.skins?.length || 0) +
    (inv.chromas?.length || 0) +
    (inv.wardSkins?.length || 0) +
    (inv.summonerIcons?.length || 0) +
    (inv.emotes?.length || 0) +
    (inv.eternals?.length || 0);

  const summaryStrip = document.createElement("section");
  summaryStrip.className = "kpi-strip inv-summary-strip";
  summaryStrip.setAttribute("aria-label", "Inventory currencies and totals");

  const kpis = [
    { label: "Blue Essence", value: fmtNum(curr.blueEssence), sub: "Champion currency", dotClass: "is-be" },
    { label: "Orange Essence", value: fmtNum(curr.orangeEssence), sub: "Cosmetic crafting", dotClass: "is-oe" },
    { label: "Mythic Essence", value: fmtNum(curr.mythicEssence), sub: "Mythic shop", dotClass: "is-me" },
    {
      label: "Collection Items",
      value: totalItems.toLocaleString(),
      sub: `${(inv.loot || []).length} loot stacks Â· RP excluded`,
      dotClass: "is-total",
    },
  ];

  for (const k of kpis) {
    const cell = document.createElement("div");
    cell.className = "kpi-cell";
    const lbl = document.createElement("div");
    lbl.className = "kpi-label inv-kpi-label";
    const dot = document.createElement("span");
    dot.className = `inv-currency-dot ${k.dotClass}`;
    lbl.append(dot, document.createTextNode(k.label));

    const val = document.createElement("div");
    val.className = "kpi-value mono";
    val.textContent = k.value;

    const subEl = document.createElement("div");
    subEl.className = "kpi-sub";
    subEl.textContent = k.sub;

    cell.append(lbl, val, subEl);
    summaryStrip.appendChild(cell);
  }
  root.appendChild(summaryStrip);

  // Category Sub-Tabs
  const subTabsBar = document.createElement("div");
  subTabsBar.className = "inv-subtabs";
  subTabsBar.setAttribute("role", "tablist");
  subTabsBar.setAttribute("aria-label", "Inventory categories");

  for (const t of SUB_TABS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "tab";
    const isActive = state.inventorySubTab === t.id;
    btn.className = `inv-subtab${isActive ? " active" : ""}`;
    btn.setAttribute("aria-selected", String(isActive));

    const cntSpan = document.createElement("span");
    cntSpan.className = "tab-count";
    cntSpan.textContent = getSubTabCount(inv, t.id).toLocaleString();

    btn.append(document.createTextNode(t.label + " "), cntSpan);
    btn.addEventListener("click", () => {
      state.inventorySubTab = t.id;
      state.inventoryIconsLimit = 60;
      renderInventory(onSelectChampion);
    });
    subTabsBar.appendChild(btn);
  }
  root.appendChild(subTabsBar);

  // Controls bar (search + contextual filter)
  const controls = document.createElement("div");
  controls.className = "controls-bar";

  const searchField = document.createElement("div");
  searchField.className = "search-field";
  searchField.innerHTML = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "input";
  searchInput.placeholder = `Search ${SUB_TABS.find((t) => t.id === state.inventorySubTab)?.label.toLowerCase() || "inventory"}â€¦`;
  searchInput.value = state.inventorySearch || "";
  searchInput.autocomplete = "off";
  searchField.appendChild(searchInput);
  controls.appendChild(searchField);

  const rightControls = document.createElement("div");
  rightControls.className = "controls-right";

  if (state.inventorySubTab === "loot") {
    const sel = document.createElement("select");
    sel.className = "select";
    sel.setAttribute("aria-label", "Filter loot category");
    const opts = [
      ["all", "All Loot"],
      ["skin", "Skin Shards"],
      ["champion", "Champion Shards"],
      ["chest", "Chests, Keys & Materials"],
      ["eternals", "Eternals Shards"],
      ["cosmetic", "Wards, Emotes & Icons"],
      ["other", "Other"],
    ];
    for (const [val, text] of opts) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = text;
      o.selected = (state.inventoryLootFilter || "all") === val;
      sel.appendChild(o);
    }
    sel.addEventListener("change", () => {
      state.inventoryLootFilter = sel.value;
      renderBody();
    });
    rightControls.appendChild(sel);
  } else if (state.inventorySubTab === "champions") {
    const seg = document.createElement("div");
    seg.className = "segmented";
    for (const [val, text] of [
      ["owned", "Owned"],
      ["unowned", "Unowned"],
      ["all", "All"],
    ]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `seg-btn${(state.inventoryChampsFilter || "owned") === val ? " active" : ""}`;
      b.textContent = text;
      b.addEventListener("click", () => {
        state.inventoryChampsFilter = val;
        seg.querySelectorAll("button").forEach((el) => el.classList.toggle("active", el === b));
        renderBody();
      });
      seg.appendChild(b);
    }
    rightControls.appendChild(seg);
  }

  if (rightControls.childElementCount > 0) {
    controls.appendChild(rightControls);
  }
  root.appendChild(controls);

  const bodyRoot = document.createElement("div");
  bodyRoot.id = "inv-grid-root";
  root.appendChild(bodyRoot);

  function renderBody() {
    bodyRoot.innerHTML = "";
    const query = (state.inventorySearch || "").trim().toLowerCase();
    switch (state.inventorySubTab) {
      case "loot":
        renderLootList(bodyRoot, inv, query);
        break;
      case "chromas":
        renderChromasList(bodyRoot, inv, query, onSelectChampion);
        break;
      case "champions":
        renderChampionsList(bodyRoot, inv, query, onSelectChampion);
        break;
      case "wards":
        renderWardSkinsList(bodyRoot, inv, query);
        break;
      case "icons":
        renderIconsList(bodyRoot, inv, query, renderBody);
        break;
      case "emotes":
        renderEmotesList(bodyRoot, inv, query);
        break;
      case "eternals":
        renderEternalsList(bodyRoot, inv, query, onSelectChampion);
        break;
      default:
        renderLootList(bodyRoot, inv, query);
    }
  }

  searchInput.addEventListener("input", () => {
    state.inventorySearch = searchInput.value;
    state.inventoryIconsLimit = 60;
    renderBody();
  });

  renderBody();
}
