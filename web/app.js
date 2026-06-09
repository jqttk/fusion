const MUSIC_TYPES = ["Band", "Live Act", "DJ"];
const ENERGY_ORDER = ["Deep", "Warm", "Driving", "Euphoric"];
const BPM_RANGES = [
  { key: "<110", label: "< 110", test: (v) => v < 110 },
  { key: "110-125", label: "110–125", test: (v) => v >= 110 && v < 125 },
  { key: "125-140", label: "125–140", test: (v) => v >= 125 && v < 140 },
  { key: "140+", label: "≥ 140", test: (v) => v >= 140 },
];

let ALL = [];
let BY_SLUG = {};
let FAMILIES = {};            // family -> { count, subgenres: {genre: count} }
let expandedFamily = null;
let filters = { q: "", type: "Alle", energy: null, bpm: null, family: null, genre: null, hoerbar: false, sort: "az" };
let FAVS = new Set(JSON.parse(localStorage.getItem("fusion:favs") || "[]"));

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function toggleFav(slug) {
  if (FAVS.has(slug)) FAVS.delete(slug); else FAVS.add(slug);
  localStorage.setItem("fusion:favs", JSON.stringify([...FAVS]));
}

function favStar(act) {
  const btn = el("button", "fav" + (FAVS.has(act.slug) ? " on" : ""), FAVS.has(act.slug) ? "★" : "☆");
  btn.type = "button";
  btn.setAttribute("aria-label", "Zu Mein Plan");
  btn.onclick = (e) => {
    e.stopPropagation();
    toggleFav(act.slug);
    const on = FAVS.has(act.slug);
    btn.classList.toggle("on", on);
    btn.textContent = on ? "★" : "☆";
    if (!document.getElementById("view-plan").classList.contains("hidden")) renderPlan();
  };
  return btn;
}

async function load() {
  try {
    const res = await fetch("data.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    ALL = data.acts;
    BY_SLUG = Object.fromEntries(ALL.map((a) => [a.slug, a]));
    document.getElementById("stats").textContent =
      `${data.counts.total} Acts · ${data.counts.music} Musik · ${data.counts.with_genre ?? 0} mit Genre`;
    buildAggregates();
    buildFilterChips(data.counts.by_type);
    wireTabs();
    wireSearch();
    wireModal();
    window.addEventListener("resize", () => {
      if (!document.getElementById("view-overview").classList.contains("hidden")) renderOverview();
    });
    renderOverview();
    renderActs();
  } catch (err) {
    document.getElementById("stats").textContent =
      `Konnte data.json nicht laden (${err.message}). Tipp: über einen lokalen Server öffnen.`;
  }
}

function buildAggregates() {
  FAMILIES = {};
  for (const a of ALL) {
    if (!a.is_music || !a.genre_family) continue;
    const f = (FAMILIES[a.genre_family] ||= { count: 0, subgenres: {} });
    f.count += 1;
    for (const g of a.genres_fine || []) f.subgenres[g] = (f.subgenres[g] || 0) + 1;
  }
}

/* ---------------- Tabs ---------------- */
function wireTabs() {
  document.querySelectorAll(".tab").forEach((t) => {
    t.onclick = () => setTab(t.dataset.tab);
  });
}
function setTab(name) {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  document.getElementById("view-overview").classList.toggle("hidden", name !== "overview");
  document.getElementById("view-acts").classList.toggle("hidden", name !== "acts");
  document.getElementById("view-discover").classList.toggle("hidden", name !== "discover");
  document.getElementById("view-plan").classList.toggle("hidden", name !== "plan");
  if (name === "overview") renderOverview();
  if (name === "discover") renderDiscover();
  if (name === "plan") renderPlan();
}

/* ---------------- Entdecken: discovery smarts ---------------- */
function renderDiscover() {
  const root = document.getElementById("discover");
  root.replaceChildren();

  const surprise = el("button", "disc-surprise", "★ Überrasch mich");
  surprise.type = "button";
  surprise.onclick = () => {
    const pool = ALL.filter((a) => a.is_music && a.genres_fine.length);
    if (pool.length) openModal(pool[Math.floor(Math.random() * pool.length)]);
  };
  root.appendChild(surprise);

  const fy = forYou();
  discSection(root, FAVS.size ? "Für dich — passend zu deinen Favoriten" : "Für dich", fy,
    FAVS.size ? null : "Markiere ein paar Acts mit ★, dann erscheinen hier passende Empfehlungen.");
  discSection(root, "Hidden Gems — seltene Sub-Genres", hiddenGems());
  discSection(root, "Zum Runterkommen — Deep & Ambient", chillPicks());
}

function discSection(root, title, acts, emptyHint) {
  root.appendChild(el("p", "fsn-label disc-title", title));
  if (!acts.length) {
    root.appendChild(el("p", "disc-empty", emptyHint || "Nichts gefunden."));
    return;
  }
  const grid = el("div", "acts disc-grid");
  for (const a of acts.slice(0, 8)) grid.appendChild(renderCard(a));
  root.appendChild(grid);
}

function forYou() {
  if (FAVS.size === 0) return [];
  const favActs = ALL.filter((a) => FAVS.has(a.slug));
  const favGenres = new Set(), favFams = {}, favEn = {}, bpms = [];
  for (const a of favActs) {
    (a.genres_fine || []).forEach((g) => favGenres.add(g));
    if (a.genre_family) favFams[a.genre_family] = (favFams[a.genre_family] || 0) + 1;
    if (a.energy) favEn[a.energy] = (favEn[a.energy] || 0) + 1;
    if (a.bpm && a.bpm.value) bpms.push(a.bpm.value);
  }
  const avgBpm = bpms.length ? bpms.reduce((s, v) => s + v, 0) / bpms.length : null;
  return ALL.filter((a) => a.is_music && a.genres_fine.length && !FAVS.has(a.slug))
    .map((a) => {
      let s = (a.genres_fine || []).filter((g) => favGenres.has(g)).length * 10;
      if (a.genre_family && favFams[a.genre_family]) s += favFams[a.genre_family] * 2;
      if (a.energy && favEn[a.energy]) s += 2;
      if (avgBpm && a.bpm && a.bpm.value && Math.abs(a.bpm.value - avgBpm) <= 8) s += 2;
      return { a, s };
    })
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s)
    .map((x) => x.a);
}

function hiddenGems() {
  const count = {};
  for (const a of ALL) if (a.is_music) for (const g of a.genres_fine || []) count[g] = (count[g] || 0) + 1;
  return ALL.filter((a) => a.is_music && a.genres_fine.length)
    .map((a) => ({ a, rarity: Math.min(...a.genres_fine.map((g) => count[g] || 99)) }))
    .filter((x) => x.rarity <= 2)
    .sort((x, y) => x.rarity - y.rarity)
    .map((x) => x.a);
}

function chillPicks() {
  return ALL.filter((a) => a.is_music && (a.energy === "Deep" || a.genre_family === "Ambient/Downtempo"));
}

/* ---------------- Overview: genre treemap ---------------- */
// Area-proportional squarified treemap -> [{d, x, y, w, h}]
function squarifiedTreemap(items, width, height) {
  const nodes = items.filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
  const total = nodes.reduce((s, d) => s + d.value, 0) || 1;
  const scale = (width * height) / total;
  const areas = nodes.map((d) => d.value * scale);
  const rects = [];
  let x = 0, y = 0, w = width, h = height, i = 0, row = [], rowAreas = [];
  const worst = (arr, len) => {
    const sum = arr.reduce((s, a) => s + a, 0);
    const mx = Math.max(...arr), mn = Math.min(...arr);
    const len2 = len * len, sum2 = sum * sum;
    return Math.max((len2 * mx) / sum2, sum2 / (len2 * mn));
  };
  const place = () => {
    const sum = rowAreas.reduce((s, a) => s + a, 0);
    if (w >= h) {
      const rw = sum / h; let cy = y;
      for (let j = 0; j < row.length; j++) { const rh = rowAreas[j] / rw; rects.push({ d: row[j], x, y: cy, w: rw, h: rh }); cy += rh; }
      x += rw; w -= rw;
    } else {
      const rh = sum / w; let cx = x;
      for (let j = 0; j < row.length; j++) { const rw = rowAreas[j] / rh; rects.push({ d: row[j], x: cx, y, w: rw, h: rh }); cx += rw; }
      y += rh; h -= rh;
    }
    row = []; rowAreas = [];
  };
  while (i < areas.length) {
    const len = Math.min(w, h);
    const a = areas[i];
    if (row.length === 0 || worst(rowAreas.concat(a), len) <= worst(rowAreas, len)) {
      row.push(nodes[i]); rowAreas.push(a); i++;
    } else place();
  }
  if (row.length) place();
  return rects;
}

function renderOverview() {
  buildGenreHead();
  const root = document.getElementById("genre-landscape");
  root.replaceChildren();
  const W = root.clientWidth || 900;
  const H = Math.min(620, Math.max(340, Math.round(W * 0.52)));
  root.style.height = H + "px";

  let items, kind;
  if (expandedFamily && FAMILIES[expandedFamily]) {
    kind = "genre";
    items = Object.entries(FAMILIES[expandedFamily].subgenres).map(([g, c]) => ({ key: g, label: g, value: c }));
  } else {
    kind = "family";
    items = Object.entries(FAMILIES).map(([f, info]) => ({ key: f, label: f, value: info.count }));
  }
  const maxV = items.reduce((m, d) => Math.max(m, d.value), 1);
  for (const r of squarifiedTreemap(items, W, H)) {
    const tile = el("button", "tm-tile");
    tile.type = "button";
    tile.style.left = r.x + "px";
    tile.style.top = r.y + "px";
    tile.style.width = Math.max(0, r.w - 3) + "px";
    tile.style.height = Math.max(0, r.h - 3) + "px";
    const frac = r.d.value / maxV;
    tile.style.background = `rgba(236, 161, 75, ${(0.05 + 0.22 * frac).toFixed(3)})`;
    const inner = el("span", "tm-inner");
    inner.appendChild(el("span", "tm-name", r.d.label));
    if (r.w >= 78 && r.h >= 46) inner.appendChild(el("span", "tm-count", String(r.d.value)));
    tile.appendChild(inner);
    if (kind === "family") tile.onclick = () => { expandedFamily = r.d.key; renderOverview(); };
    else tile.onclick = () => setFilter({ genre: r.d.key, family: null });
    root.appendChild(tile);
  }
}

function buildGenreHead() {
  const head = document.getElementById("genre-head");
  head.replaceChildren();
  if (expandedFamily) {
    const back = el("button", "crumb-back", "← Alle Familien");
    back.type = "button";
    back.onclick = () => { expandedFamily = null; renderOverview(); };
    const title = el("span", "crumb-title", expandedFamily);
    const allBtn = el("button", "crumb-all", `Alle ${expandedFamily} Acts →`);
    allBtn.type = "button";
    allBtn.onclick = () => setFilter({ family: expandedFamily, genre: null });
    head.append(back, title, allBtn);
  } else {
    head.appendChild(el("p", "fsn-label", "Genre-Landschaft — Blockgröße = Anzahl Acts · Familie öffnen"));
  }
}

/* ---------------- Filters ---------------- */
function buildFilterChips(byType) {
  const typeWrap = document.getElementById("f-type");
  const types = ["Alle", "Musik", ...Object.keys(byType).sort()];
  typeWrap.replaceChildren();
  for (const t of types) typeWrap.appendChild(filterChip(t, () => filters.type === t, () => { filters.type = t; afterFilter(); }));

  const energies = ENERGY_ORDER.filter((e) => ALL.some((a) => a.energy === e));
  const enWrap = document.getElementById("f-energy");
  enWrap.replaceChildren();
  enWrap.appendChild(filterChip("Alle", () => filters.energy === null, () => { filters.energy = null; afterFilter(); }));
  for (const e of energies) enWrap.appendChild(filterChip(e, () => filters.energy === e, () => { filters.energy = e; afterFilter(); }));

  const bpmWrap = document.getElementById("f-bpm");
  bpmWrap.replaceChildren();
  bpmWrap.appendChild(filterChip("Alle", () => filters.bpm === null, () => { filters.bpm = null; afterFilter(); }));
  for (const r of BPM_RANGES) bpmWrap.appendChild(filterChip(r.label, () => filters.bpm === r.key, () => { filters.bpm = r.key; afterFilter(); }));

  const hoWrap = document.getElementById("f-hoerbar");
  hoWrap.replaceChildren();
  hoWrap.appendChild(filterChip("Nur hörbar", () => filters.hoerbar, () => { filters.hoerbar = !filters.hoerbar; afterFilter(); }));

  const sortWrap = document.getElementById("f-sort");
  sortWrap.replaceChildren();
  for (const [key, label] of [["az", "A–Z"], ["bpmAsc", "BPM ↑"], ["bpmDesc", "BPM ↓"]]) {
    sortWrap.appendChild(filterChip(label, () => filters.sort === key, () => { filters.sort = key; afterFilter(); }));
  }
}
function filterChip(label, isActive, onClick) {
  const c = el("button", "chip" + (isActive() ? " active" : ""), label);
  c.type = "button";
  c.onclick = onClick;
  return c;
}
function syncChips() {
  buildFilterChipsActiveState();
}
function buildFilterChipsActiveState() {
  // re-render chips to reflect active state
  document.querySelectorAll("#f-type .chip").forEach((c) => c.classList.toggle("active", c.textContent === filters.type));
  document.querySelectorAll("#f-energy .chip").forEach((c) => c.classList.toggle("active", (filters.energy === null && c.textContent === "Alle") || c.textContent === filters.energy));
  document.querySelectorAll("#f-bpm .chip").forEach((c) => {
    const r = BPM_RANGES.find((x) => x.label === c.textContent);
    c.classList.toggle("active", (filters.bpm === null && c.textContent === "Alle") || (r && r.key === filters.bpm));
  });
  document.querySelectorAll("#f-hoerbar .chip").forEach((c) => c.classList.toggle("active", filters.hoerbar));
  const SORT_LABELS = { "A–Z": "az", "BPM ↑": "bpmAsc", "BPM ↓": "bpmDesc" };
  document.querySelectorAll("#f-sort .chip").forEach((c) => c.classList.toggle("active", SORT_LABELS[c.textContent] === filters.sort));
}
function afterFilter() { syncChips(); updateActiveFilter(); renderActs(); }

function setFilter(partial) {
  filters = { ...filters, family: null, genre: null, ...partial };
  setTab("acts");
  afterFilter();
}
function updateActiveFilter() {
  const box = document.getElementById("active-filter");
  box.replaceChildren();
  let label = null;
  if (filters.genre) label = `Genre: ${filters.genre}`;
  else if (filters.family) label = `Familie: ${filters.family}`;
  if (!label) { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  const tag = el("span", "active-tag");
  tag.append(el("span", null, label));
  const x = el("button", "active-x", "×");
  x.type = "button";
  x.onclick = () => { filters.genre = null; filters.family = null; afterFilter(); };
  tag.appendChild(x);
  box.appendChild(tag);
}

function matches(act) {
  const f = filters;
  if (f.q) {
    const inName = act.name.toLowerCase().includes(f.q);
    const inGenre = (act.genres_fine || []).some((g) => g.toLowerCase().includes(f.q));
    if (!inName && !inGenre) return false;
  }
  if (f.type === "Musik") { if (!MUSIC_TYPES.includes(act.type)) return false; }
  else if (f.type !== "Alle") { if (act.type !== f.type) return false; }
  if (f.family && act.genre_family !== f.family) return false;
  if (f.genre && !(act.genres_fine || []).includes(f.genre)) return false;
  if (f.energy && act.energy !== f.energy) return false;
  if (f.bpm) {
    const r = BPM_RANGES.find((x) => x.key === f.bpm);
    const v = act.bpm && act.bpm.value;
    if (!v || !r.test(v)) return false;
  }
  if (f.hoerbar && !((act.links || {}).spotify || (act.links || {}).soundcloud)) return false;
  return true;
}

function sortActs(list) {
  const s = filters.sort;
  return list.sort((a, b) => {
    if (s === "az") return a.name.localeCompare(b.name);
    const av = (a.bpm && a.bpm.value) || (s === "bpmAsc" ? 9999 : -1);
    const bv = (b.bpm && b.bpm.value) || (s === "bpmAsc" ? 9999 : -1);
    return s === "bpmAsc" ? av - bv : bv - av;
  });
}

/* ---------------- Acts grid ---------------- */
function renderActs() {
  const main = document.getElementById("acts");
  const shown = sortActs(ALL.filter(matches));
  document.getElementById("result-count").textContent = `${shown.length} Acts`;
  main.replaceChildren();
  if (shown.length === 0) {
    main.appendChild(el("div", "empty", "Keine Acts gefunden."));
    return;
  }
  for (const act of shown) main.appendChild(renderCard(act));
}

function renderPlan() {
  const main = document.getElementById("plan-acts");
  const favs = sortActs(ALL.filter((a) => FAVS.has(a.slug)));
  document.getElementById("plan-count").textContent = `${favs.length} Favoriten`;
  main.replaceChildren();
  if (favs.length === 0) {
    main.appendChild(el("div", "empty", "Noch keine Favoriten — tippe ★ auf einer Act-Karte."));
    return;
  }
  for (const act of favs) main.appendChild(renderCard(act));
}

function renderCard(act) {
  const card = el("article", "act");
  card.tabIndex = 0;
  card.onclick = () => openModal(act);
  card.onkeydown = (e) => { if (e.key === "Enter") openModal(act); };
  card.appendChild(favStar(act));

  const kicker = el("div", "act__kicker");
  kicker.appendChild(el("span", "act__type", `★ ${act.type || "—"}`));
  if (act.genre_family) kicker.appendChild(el("span", "act__fam", act.genre_family));
  card.appendChild(kicker);

  card.appendChild(el("h3", "act__title", act.name));

  if (act.genres_fine && act.genres_fine.length) {
    const tags = el("div", "act__tags");
    for (const g of act.genres_fine) tags.appendChild(el("span", "tag", g));
    card.appendChild(tags);
  }

  const entries = Object.entries(act.links || {}).filter(([, u]) => safeUrl(u));
  if (entries.length) {
    const links = el("div", "act__links");
    for (const [platform, url] of entries) {
      const a = el("a", null, `${platform} →`);
      a.href = safeUrl(url); a.target = "_blank"; a.rel = "noopener noreferrer";
      a.onclick = (e) => e.stopPropagation();
      links.appendChild(a);
    }
    card.appendChild(links);
  }

  if ((act.bpm && act.bpm.value) || act.energy) {
    const meta = el("div", "act__meta");
    if (act.bpm && act.bpm.value) {
      const prefix = act.bpm.source === "tag" ? "" : "ca. ";
      meta.appendChild(el("span", "act__bpm", `${prefix}${act.bpm.value} BPM`));
    }
    if (act.energy) meta.appendChild(el("span", null, act.energy));
    card.appendChild(meta);
  }
  return card;
}

/* ---------------- Modal ---------------- */
function spotifyEmbed(url) {
  const m = (url || "").match(/artist\/([A-Za-z0-9]+)/);
  return m ? `https://open.spotify.com/embed/artist/${m[1]}?utm_source=generator&theme=0` : null;
}
function soundcloudEmbed(url) {
  return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23ECA14B&visual=false&hide_related=true&show_comments=false&show_reposts=false`;
}

function openModal(act) {
  const panel = document.getElementById("modal-panel");
  panel.replaceChildren();

  const close = el("button", "modal-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Schließen");
  close.onclick = closeModal;
  panel.appendChild(close);

  const kicker = el("div", "act__kicker");
  kicker.appendChild(el("span", "act__type", `★ ${act.type || "—"}`));
  if (act.genre_family) kicker.appendChild(el("span", "act__fam", act.genre_family));
  panel.appendChild(kicker);

  panel.appendChild(el("h2", "modal-title", act.name));

  const mfav = el("button", "modal-fav" + (FAVS.has(act.slug) ? " on" : ""), FAVS.has(act.slug) ? "★ In Mein Plan" : "☆ Zu Mein Plan");
  mfav.type = "button";
  mfav.onclick = () => {
    toggleFav(act.slug);
    const on = FAVS.has(act.slug);
    mfav.classList.toggle("on", on);
    mfav.textContent = on ? "★ In Mein Plan" : "☆ Zu Mein Plan";
    if (!document.getElementById("view-plan").classList.contains("hidden")) renderPlan();
  };
  panel.appendChild(mfav);

  if (act.genres_fine && act.genres_fine.length) {
    const tags = el("div", "act__tags");
    for (const g of act.genres_fine) tags.appendChild(el("span", "tag", g));
    panel.appendChild(tags);
  }

  if ((act.bpm && act.bpm.value) || act.energy) {
    const meta = el("div", "modal-meta");
    if (act.bpm && act.bpm.value) {
      const prefix = act.bpm.source === "tag" ? "" : "ca. ";
      meta.appendChild(el("span", "act__bpm", `${prefix}${act.bpm.value} BPM`));
    }
    if (act.energy) meta.appendChild(el("span", null, act.energy));
    panel.appendChild(meta);
  }

  // Embedded player — Spotify preferred, else SoundCloud
  const sp = act.links && act.links.spotify ? spotifyEmbed(act.links.spotify) : null;
  const scUrl = act.links && act.links.soundcloud ? safeUrl(act.links.soundcloud) : null;
  if (sp || scUrl) {
    const wrap = el("div", "embed");
    const iframe = document.createElement("iframe");
    iframe.loading = "lazy";
    iframe.allow = "encrypted-media; clipboard-write";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    if (sp) { iframe.src = sp; iframe.height = "152"; iframe.title = "Spotify"; }
    else { iframe.src = soundcloudEmbed(scUrl); iframe.height = "120"; iframe.title = "SoundCloud"; }
    wrap.appendChild(iframe);
    panel.appendChild(wrap);
  }

  // All links
  const entries = Object.entries(act.links || {}).filter(([, u]) => safeUrl(u));
  if (entries.length) {
    const links = el("div", "modal-links");
    for (const [platform, url] of entries) {
      const a = el("a", null, `${platform} →`);
      a.href = safeUrl(url); a.target = "_blank"; a.rel = "noopener noreferrer";
      links.appendChild(a);
    }
    panel.appendChild(links);
  }

  // Similar
  if (act.similar && act.similar.length) {
    panel.appendChild(el("p", "fsn-label modal-section", "Andere Leute hören auch"));
    const sim = el("div", "sim-list");
    for (const s of act.similar) {
      const row = el("button", "sim-row");
      row.type = "button";
      const left = el("span", "sim-name", s.name);
      const right = el("span", "sim-meta", [s.genre_family, s.bpm ? `${s.bpm} BPM` : null].filter(Boolean).join(" · "));
      row.append(left, right);
      const target = BY_SLUG[s.slug];
      if (target) row.onclick = () => openModal(target);
      else row.disabled = true;
      sim.appendChild(row);
    }
    panel.appendChild(sim);
  }

  const modal = document.getElementById("modal");
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  panel.scrollTop = 0;
}
function closeModal() {
  const modal = document.getElementById("modal");
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  document.getElementById("modal-panel").replaceChildren();  // stop embeds
  document.body.style.overflow = "";
}
function wireModal() {
  document.querySelectorAll("#modal [data-close]").forEach((e) => (e.onclick = closeModal));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
}

function safeUrl(url) {
  try {
    const u = new URL(url);
    return (u.protocol === "https:" || u.protocol === "http:") ? url : null;
  } catch { return null; }
}

function wireSearch() {
  document.getElementById("search").addEventListener("input", (e) => {
    filters.q = e.target.value.trim().toLowerCase();
    renderActs();
  });
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

load();
