/* ============================================================
   Discover Fusion — app
   ============================================================ */

const I18N = {
  de: {
    eco: "Eco", filters: "Filter",
    tab_overview: "Übersicht", tab_acts: "Acts", tab_discover: "Entdecken", tab_plan: "Mein Plan ★",
    search_ph: "Act oder Genre suchen …",
    f_type: "Typ", f_dir: "Richtung", f_audible: "Hörbar", f_sort: "Sortierung",
    all: "Alle", music: "Musik", only_audible: "Nur hörbar",
    stats: (t, m, g) => `${t} Acts · ${m} Musik · ${g} mit Genre`,
    results: (n) => `${n} Acts`,
    favorites: (n) => `${n} Favoriten`,
    landscape_hint: "Genre-Landschaft — Blockgröße = Anzahl Acts · Familie öffnen",
    back_families: "← Alle Familien",
    all_fam_acts: (f) => `Alle ${f} Acts →`,
    people_also: "Andere Leute hören auch",
    in_plan: "★ In Mein Plan", add_plan: "☆ Zu Mein Plan",
    surprise: "★ Überrasch mich",
    for_you: "Für dich — passend zu deinen Favoriten", for_you_plain: "Für dich",
    for_you_hint: "Markiere ein paar Acts mit ★, dann erscheinen hier passende Empfehlungen.",
    hidden_gems: "Hidden Gems — seltene Sub-Genres",
    wind_down: "Zum Runterkommen — Deep & Ambient",
    no_acts: "Keine Acts gefunden.",
    no_favs: "Noch keine Favoriten — tippe ★ auf einer Act-Karte.",
    load_err: (m) => `Konnte data.json nicht laden (${m}). Tipp: über einen lokalen Server öffnen.`,
    approx: "ca. ",
    bpm_label: (a, b) => `${a}–${b} BPM`,
  },
  en: {
    eco: "Eco", filters: "Filters",
    tab_overview: "Overview", tab_acts: "Acts", tab_discover: "Discover", tab_plan: "My Plan ★",
    search_ph: "Search act or genre …",
    f_type: "Type", f_dir: "Direction", f_audible: "Audible", f_sort: "Sort",
    all: "All", music: "Music", only_audible: "Only audible",
    stats: (t, m, g) => `${t} acts · ${m} music · ${g} with genre`,
    results: (n) => `${n} acts`,
    favorites: (n) => `${n} favorites`,
    landscape_hint: "Genre landscape — block size = act count · open a family",
    back_families: "← All families",
    all_fam_acts: (f) => `All ${f} acts →`,
    people_also: "People also listen",
    in_plan: "★ In My Plan", add_plan: "☆ Add to My Plan",
    surprise: "★ Surprise me",
    for_you: "For you — matched to your favorites", for_you_plain: "For you",
    for_you_hint: "Tag a few acts with ★ to get matched recommendations here.",
    hidden_gems: "Hidden Gems — rare sub-genres",
    wind_down: "Wind down — Deep & Ambient",
    no_acts: "No acts found.",
    no_favs: "No favorites yet — tap ★ on an act card.",
    load_err: (m) => `Couldn't load data.json (${m}). Tip: open via a local server.`,
    approx: "~ ",
    bpm_label: (a, b) => `${a}–${b} BPM`,
  },
};

const ENERGY_ORDER = ["Deep", "Warm", "Driving", "Euphoric"];
const MINBPM = 60, MAXBPM = 200;

let lang = localStorage.getItem("fusion:lang") || ((navigator.language || "de").toLowerCase().startsWith("en") ? "en" : "de");
let eco = localStorage.getItem("fusion:eco") === "1";
let ALL = [], BY_SLUG = {}, BYTYPE = {}, COUNTS = { total: 0, music: 0, withGenre: 0 };
let FAMILIES = {}, expandedFamily = null, currentTab = "overview";
let filters = { q: "", type: "Alle", energy: null, bpmMin: MINBPM, bpmMax: MAXBPM, family: null, genre: null, hoerbar: false, sort: "az" };
let FAVS = new Set(JSON.parse(localStorage.getItem("fusion:favs") || "[]"));

function t(key, ...args) {
  const v = (I18N[lang] || I18N.de)[key];
  return typeof v === "function" ? v(...args) : (v ?? key);
}
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/* ---------------- Boot ---------------- */
async function load() {
  document.body.classList.toggle("eco", eco);
  applyStaticI18n();
  try {
    const res = await fetch("data.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    ALL = data.acts;
    BY_SLUG = Object.fromEntries(ALL.map((a) => [a.slug, a]));
    BYTYPE = data.counts.by_type;
    COUNTS = { total: data.counts.total, music: data.counts.music, withGenre: data.counts.with_genre ?? 0 };
    buildAggregates();
    buildBpmSlider();
    renderFilterChips();
    updateStats();
    wireToggles();
    wireTabs();
    wireFilterToggle();
    wireSearch();
    wireModal();
    window.addEventListener("resize", () => { if (currentTab === "overview") renderOverview(); });
    renderOverview();
    renderActs();
  } catch (err) {
    document.getElementById("stats").textContent = t("load_err", err.message);
  }
}

function applyStaticI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((e) => { e.placeholder = t(e.dataset.i18nPh); });
  document.getElementById("lang-toggle").textContent = lang === "de" ? "EN" : "DE";
  document.getElementById("eco-toggle").classList.toggle("on", eco);
}
function updateStats() {
  document.getElementById("stats").textContent = t("stats", COUNTS.total, COUNTS.music, COUNTS.withGenre);
}

function wireToggles() {
  document.getElementById("lang-toggle").onclick = () => {
    lang = lang === "de" ? "en" : "de";
    localStorage.setItem("fusion:lang", lang);
    refresh();
  };
  document.getElementById("eco-toggle").onclick = () => {
    eco = !eco;
    localStorage.setItem("fusion:eco", eco ? "1" : "0");
    document.body.classList.toggle("eco", eco);
    document.getElementById("eco-toggle").classList.toggle("on", eco);
  };
}
function refresh() {
  applyStaticI18n();
  updateStats();
  renderFilterChips();
  updateActiveFilter();
  updateBpmUI();
  renderCurrentView();
}
function renderCurrentView() {
  if (currentTab === "overview") renderOverview();
  else if (currentTab === "acts") renderActs();
  else if (currentTab === "discover") renderDiscover();
  else if (currentTab === "plan") renderPlan();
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

/* ---------------- Favorites ---------------- */
function toggleFav(slug) {
  if (FAVS.has(slug)) FAVS.delete(slug); else FAVS.add(slug);
  localStorage.setItem("fusion:favs", JSON.stringify([...FAVS]));
}
function favStar(act) {
  const btn = el("button", "fav" + (FAVS.has(act.slug) ? " on" : ""), FAVS.has(act.slug) ? "★" : "☆");
  btn.type = "button";
  btn.setAttribute("aria-label", "Mein Plan");
  btn.onclick = (e) => {
    e.stopPropagation();
    toggleFav(act.slug);
    const on = FAVS.has(act.slug);
    btn.classList.toggle("on", on);
    btn.textContent = on ? "★" : "☆";
    if (currentTab === "plan") renderPlan();
  };
  return btn;
}

/* ---------------- Tabs ---------------- */
function wireTabs() {
  document.querySelectorAll(".tab").forEach((t) => { t.onclick = () => setTab(t.dataset.tab); });
}
function setTab(name) {
  currentTab = name;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  for (const v of ["overview", "acts", "discover", "plan"]) {
    document.getElementById("view-" + v).classList.toggle("hidden", v !== name);
  }
  renderCurrentView();
}

/* ---------------- Overview: genre treemap ---------------- */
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
    if (row.length === 0 || worst(rowAreas.concat(a), len) <= worst(rowAreas, len)) { row.push(nodes[i]); rowAreas.push(a); i++; }
    else place();
  }
  if (row.length) place();
  return rects;
}
function renderOverview() {
  buildGenreHead();
  const root = document.getElementById("genre-landscape");
  root.replaceChildren();
  const W = root.clientWidth || 900;
  const H = Math.min(620, Math.max(300, Math.round(W * (W < 560 ? 1.0 : 0.52))));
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
    tile.style.left = r.x + "px"; tile.style.top = r.y + "px";
    tile.style.width = Math.max(0, r.w - 3) + "px"; tile.style.height = Math.max(0, r.h - 3) + "px";
    tile.style.background = `rgba(236, 161, 75, ${(0.05 + 0.22 * (r.d.value / maxV)).toFixed(3)})`;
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
    const back = el("button", "crumb-back", t("back_families")); back.type = "button";
    back.onclick = () => { expandedFamily = null; renderOverview(); };
    const title = el("span", "crumb-title", expandedFamily);
    const allBtn = el("button", "crumb-all", t("all_fam_acts", expandedFamily)); allBtn.type = "button";
    allBtn.onclick = () => setFilter({ family: expandedFamily, genre: null });
    head.append(back, title, allBtn);
  } else {
    head.appendChild(el("p", "fsn-label", t("landscape_hint")));
  }
}

/* ---------------- Filters ---------------- */
function chipBtn(label, active, onClick) {
  const c = el("button", "chip" + (active ? " active" : ""), label);
  c.type = "button"; c.onclick = onClick; return c;
}
function renderFilterChips() {
  const typeWrap = document.getElementById("f-type"); typeWrap.replaceChildren();
  for (const val of ["Alle", "Musik", ...Object.keys(BYTYPE).sort()]) {
    const label = val === "Alle" ? t("all") : val === "Musik" ? t("music") : val;
    typeWrap.appendChild(chipBtn(label, filters.type === val, () => { filters.type = val; afterFilter(); }));
  }
  const enWrap = document.getElementById("f-energy"); enWrap.replaceChildren();
  enWrap.appendChild(chipBtn(t("all"), filters.energy === null, () => { filters.energy = null; afterFilter(); }));
  for (const e of ENERGY_ORDER.filter((e) => ALL.some((a) => a.energy === e))) {
    enWrap.appendChild(chipBtn(e, filters.energy === e, () => { filters.energy = e; afterFilter(); }));
  }
  const hoWrap = document.getElementById("f-hoerbar"); hoWrap.replaceChildren();
  hoWrap.appendChild(chipBtn(t("only_audible"), filters.hoerbar, () => { filters.hoerbar = !filters.hoerbar; afterFilter(); }));
  const sortWrap = document.getElementById("f-sort"); sortWrap.replaceChildren();
  for (const [key, lbl] of [["az", "A–Z"], ["bpmAsc", "BPM ↑"], ["bpmDesc", "BPM ↓"]]) {
    sortWrap.appendChild(chipBtn(lbl, filters.sort === key, () => { filters.sort = key; afterFilter(); }));
  }
}
function buildBpmSlider() {
  const wrap = document.getElementById("f-bpm"); wrap.replaceChildren();
  const track = el("div", "bpm-track"); const fill = el("div", "bpm-fill"); fill.id = "bpm-fill"; track.appendChild(fill);
  const lo = document.createElement("input"); lo.type = "range"; lo.className = "bpm-input"; lo.min = MINBPM; lo.max = MAXBPM; lo.value = filters.bpmMin;
  const hi = document.createElement("input"); hi.type = "range"; hi.className = "bpm-input"; hi.min = MINBPM; hi.max = MAXBPM; hi.value = filters.bpmMax;
  const onInput = () => {
    filters.bpmMin = Math.min(+lo.value, +hi.value);
    filters.bpmMax = Math.max(+lo.value, +hi.value);
    updateBpmUI(); afterFilter();
  };
  lo.oninput = onInput; hi.oninput = onInput;
  const label = el("div", "bpm-value"); label.id = "bpm-value";
  wrap.append(track, lo, hi, label);
  updateBpmUI();
}
function updateBpmUI() {
  const fill = document.getElementById("bpm-fill"), label = document.getElementById("bpm-value");
  if (!fill) return;
  const span = MAXBPM - MINBPM;
  const l = ((filters.bpmMin - MINBPM) / span) * 100, r = ((filters.bpmMax - MINBPM) / span) * 100;
  fill.style.left = l + "%"; fill.style.width = (r - l) + "%";
  label.textContent = t("bpm_label", filters.bpmMin, filters.bpmMax);
}
function afterFilter() { renderFilterChips(); updateActiveFilter(); renderActs(); }
function setFilter(partial) {
  filters = { ...filters, family: null, genre: null, ...partial };
  setTab("acts");
  afterFilter();
}
function updateActiveFilter() {
  const box = document.getElementById("active-filter");
  box.replaceChildren();
  const label = filters.genre ? `Genre: ${filters.genre}` : filters.family ? `${t("f_type") === "Type" ? "Family" : "Familie"}: ${filters.family}` : null;
  if (!label) { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  const tag = el("span", "active-tag");
  tag.append(el("span", null, label));
  const x = el("button", "active-x", "×"); x.type = "button";
  x.onclick = () => { filters.genre = null; filters.family = null; afterFilter(); };
  tag.appendChild(x); box.appendChild(tag);
}

function matches(act) {
  const f = filters;
  if (f.q) {
    const inName = act.name.toLowerCase().includes(f.q);
    const inGenre = (act.genres_fine || []).some((g) => g.toLowerCase().includes(f.q));
    if (!inName && !inGenre) return false;
  }
  if (f.type === "Musik") { if (!["Band", "Live Act", "DJ"].includes(act.type)) return false; }
  else if (f.type !== "Alle") { if (act.type !== f.type) return false; }
  if (f.family && act.genre_family !== f.family) return false;
  if (f.genre && !(act.genres_fine || []).includes(f.genre)) return false;
  if (f.energy && act.energy !== f.energy) return false;
  if (f.bpmMin > MINBPM || f.bpmMax < MAXBPM) {
    const v = act.bpm && act.bpm.value;
    if (!v || v < f.bpmMin || v > f.bpmMax) return false;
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

/* ---------------- Acts grid + cards ---------------- */
function renderActs() {
  const main = document.getElementById("acts");
  const shown = sortActs(ALL.filter(matches));
  document.getElementById("result-count").textContent = t("results", shown.length);
  main.replaceChildren();
  if (shown.length === 0) { main.appendChild(el("div", "empty", t("no_acts"))); return; }
  for (const act of shown) main.appendChild(renderCard(act));
}
function renderPlan() {
  const main = document.getElementById("plan-acts");
  const favs = sortActs(ALL.filter((a) => FAVS.has(a.slug)));
  document.getElementById("plan-count").textContent = t("favorites", favs.length);
  main.replaceChildren();
  if (favs.length === 0) { main.appendChild(el("div", "empty", t("no_favs"))); return; }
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
      const prefix = act.bpm.source === "tag" ? "" : t("approx");
      meta.appendChild(el("span", "act__bpm", `${prefix}${act.bpm.value} BPM`));
    }
    if (act.energy) meta.appendChild(el("span", null, act.energy));
    card.appendChild(meta);
  }
  return card;
}

/* ---------------- Entdecken ---------------- */
function renderDiscover() {
  const root = document.getElementById("discover");
  root.replaceChildren();
  const surprise = el("button", "disc-surprise", t("surprise")); surprise.type = "button";
  surprise.onclick = () => {
    const pool = ALL.filter((a) => a.is_music && a.genres_fine.length);
    if (pool.length) openModal(pool[Math.floor(Math.random() * pool.length)]);
  };
  root.appendChild(surprise);
  discSection(root, FAVS.size ? t("for_you") : t("for_you_plain"), forYou(), FAVS.size ? null : t("for_you_hint"));
  discSection(root, t("hidden_gems"), hiddenGems());
  discSection(root, t("wind_down"), chillPicks());
}
function discSection(root, title, acts, emptyHint) {
  root.appendChild(el("p", "fsn-label disc-title", title));
  if (!acts.length) { root.appendChild(el("p", "disc-empty", emptyHint || t("no_acts"))); return; }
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
    }).filter((x) => x.s > 0).sort((x, y) => y.s - x.s).map((x) => x.a);
}
function hiddenGems() {
  const count = {};
  for (const a of ALL) if (a.is_music) for (const g of a.genres_fine || []) count[g] = (count[g] || 0) + 1;
  return ALL.filter((a) => a.is_music && a.genres_fine.length)
    .map((a) => ({ a, rarity: Math.min(...a.genres_fine.map((g) => count[g] || 99)) }))
    .filter((x) => x.rarity <= 2).sort((x, y) => x.rarity - y.rarity).map((x) => x.a);
}
function chillPicks() {
  return ALL.filter((a) => a.is_music && (a.energy === "Deep" || a.genre_family === "Ambient/Downtempo"));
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
  const close = el("button", "modal-close", "×"); close.type = "button"; close.setAttribute("aria-label", "Close"); close.onclick = closeModal;
  panel.appendChild(close);

  const kicker = el("div", "act__kicker");
  kicker.appendChild(el("span", "act__type", `★ ${act.type || "—"}`));
  if (act.genre_family) kicker.appendChild(el("span", "act__fam", act.genre_family));
  panel.appendChild(kicker);
  panel.appendChild(el("h2", "modal-title", act.name));

  const mfav = el("button", "modal-fav" + (FAVS.has(act.slug) ? " on" : ""), FAVS.has(act.slug) ? t("in_plan") : t("add_plan"));
  mfav.type = "button";
  mfav.onclick = () => {
    toggleFav(act.slug);
    const on = FAVS.has(act.slug);
    mfav.classList.toggle("on", on);
    mfav.textContent = on ? t("in_plan") : t("add_plan");
    if (currentTab === "plan") renderPlan();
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
      const prefix = act.bpm.source === "tag" ? "" : t("approx");
      meta.appendChild(el("span", "act__bpm", `${prefix}${act.bpm.value} BPM`));
    }
    if (act.energy) meta.appendChild(el("span", null, act.energy));
    panel.appendChild(meta);
  }

  const sp = act.links && act.links.spotify ? spotifyEmbed(act.links.spotify) : null;
  const scUrl = act.links && act.links.soundcloud ? safeUrl(act.links.soundcloud) : null;
  if (sp || scUrl) {
    const wrap = el("div", "embed");
    const iframe = document.createElement("iframe");
    iframe.loading = "lazy"; iframe.allow = "encrypted-media; clipboard-write"; iframe.referrerPolicy = "strict-origin-when-cross-origin";
    if (sp) { iframe.src = sp; iframe.height = "152"; iframe.title = "Spotify"; }
    else { iframe.src = soundcloudEmbed(scUrl); iframe.height = "120"; iframe.title = "SoundCloud"; }
    wrap.appendChild(iframe); panel.appendChild(wrap);
  }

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
  if (act.similar && act.similar.length) {
    panel.appendChild(el("p", "fsn-label modal-section", t("people_also")));
    const sim = el("div", "sim-list");
    for (const s of act.similar) {
      const row = el("button", "sim-row"); row.type = "button";
      row.append(el("span", "sim-name", s.name), el("span", "sim-meta", [s.genre_family, s.bpm ? `${s.bpm} BPM` : null].filter(Boolean).join(" · ")));
      const target = BY_SLUG[s.slug];
      if (target) row.onclick = () => openModal(target); else row.disabled = true;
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
  document.getElementById("modal-panel").replaceChildren();
  document.body.style.overflow = "";
}
function wireModal() {
  document.querySelectorAll("#modal [data-close]").forEach((e) => (e.onclick = closeModal));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
}

function wireFilterToggle() {
  const btn = document.getElementById("filter-toggle"), panel = document.getElementById("filter-panel");
  if (window.matchMedia("(max-width: 640px)").matches) panel.classList.add("collapsed");
  const sync = () => { const c = panel.classList.contains("collapsed"); btn.classList.toggle("open", !c); btn.setAttribute("aria-expanded", String(!c)); };
  btn.onclick = () => { panel.classList.toggle("collapsed"); sync(); };
  sync();
}
function wireSearch() {
  document.getElementById("search").addEventListener("input", (e) => { filters.q = e.target.value.trim().toLowerCase(); renderActs(); });
}
function safeUrl(url) {
  try { const u = new URL(url); return (u.protocol === "https:" || u.protocol === "http:") ? url : null; } catch { return null; }
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

load();
