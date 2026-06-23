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
    intro_title: "Dein Fusion-2026-Begleiter",
    intro_lead: "Entdecke das Line-up nach Klang statt Alphabet — privat, offline, ohne Tracking.",
    intro_p1: "🗺 Genre-Landschaft: Blockgröße = Anzahl Acts · antippen zoomt in Sub-Genres",
    intro_p2: "🎚 Acts nach Typ, Genre, BPM & Energie filtern — die Filter bauen aufeinander auf",
    intro_p3: "★ Favoriten markieren und als 🗓 Kalender-Reminder exportieren",
    intro_p4: "🔀 „Entdecken“: Empfehlungen, Hidden Gems & Überrasch-mich",
    intro_dismiss: "Verstanden",
    back_families: "← Alle Familien",
    all_fam_acts: (f) => `Alle ${f} Acts →`,
    people_also: "Andere Leute hören auch",
    in_plan: "★ In Mein Plan", add_plan: "☆ Zu Mein Plan",
    remind_btn: "🗓 Erinnern",
    remind_done: "Im Kalender gespeichert",
    no_set_note: "Spielzeiten kommen mit dem 2026-Lineup.",
    removed_plan: "Aus Mein Plan entfernt",
    fav_add_label: "Zu Mein Plan hinzufügen", fav_remove_label: "Aus Mein Plan entfernen",
    surprise: "★ Überrasch mich",
    for_you: "Für dich — passend zu deinen Favoriten", for_you_plain: "Für dich",
    for_you_hint: "Markiere ein paar Acts mit ★, dann erscheinen hier passende Empfehlungen.",
    hidden_gems: "Hidden Gems — seltene Sub-Genres",
    wind_down: "Zum Runterkommen — Deep & Ambient",
    no_acts: "Keine Acts gefunden.",
    no_favs: "Noch keine Favoriten — tippe ★ auf einer Act-Karte.",
    loading: "Lädt …",
    load_err_title: "Daten konnten nicht geladen werden",
    load_err_tip: "Über einen lokalen Server öffnen, nicht per file://.",
    retry: "Erneut versuchen",
    approx: "ca. ",
    bpm_label: (a, b) => `${a}–${b} BPM`,
    tab_map: "Karte", tab_grid: "Raster",
    grid_floors: "Floors", grid_favonly: "nur ★",
    grid_empty: "Keine Sets für diese Auswahl.",
    grid_floor_all: "alle", grid_floor_none: "keine",
    grid_now: "JETZT",
    tt_sample: "Beispiel-Set-Zeiten & -Gelände (Vorschau) — echte Daten kommen mit dem offiziellen Fusion-2026-Feed.",
    ics_btn: "Kalender (.ics)",
    status_live: (y) => `✓ Das ${y}-Lineup ist online!`,
    status_old: (d) => `2026-Programm geladen · offizieller Timetable (Spielzeiten) noch nicht live · geprüft am ${d}`,
    clash: "Überschneidung",
    no_plan_times: "Markiere Acts mit ★ — hier baut sich dein chronologischer Tagesablauf.",
    nav_from: "Von", nav_to: "Nach",
    nav_result: (m, via) => `ca. ${m} Min · über ${via}`,
    nav_same: "gleiche Zone — < 3 Min",
    nav_pick: "Wähle Start und Ziel.",
    nav_no_map: "Wegfindung folgt, sobald die Karten-Daten verbunden sind. Floors & Spielzeiten findest du unter „Mein Plan“.",
    floors_label: "Floors", pois_label: "Orte",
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
    intro_title: "Your Fusion 2026 companion",
    intro_lead: "Explore the line-up by sound, not alphabet — private, offline, no tracking.",
    intro_p1: "🗺 Genre landscape: block size = act count · tap to zoom into sub-genres",
    intro_p2: "🎚 Filter acts by type, genre, BPM & energy — filters build on each other",
    intro_p3: "★ Mark favorites and export them as 🗓 calendar reminders",
    intro_p4: "🔀 “Discover”: recommendations, hidden gems & surprise me",
    intro_dismiss: "Got it",
    back_families: "← All families",
    all_fam_acts: (f) => `All ${f} acts →`,
    people_also: "People also listen",
    in_plan: "★ In My Plan", add_plan: "☆ Add to My Plan",
    remind_btn: "🗓 Remind me",
    remind_done: "Saved to calendar",
    no_set_note: "Set times arrive with the 2026 line-up.",
    removed_plan: "Removed from My Plan",
    fav_add_label: "Add to My Plan", fav_remove_label: "Remove from My Plan",
    surprise: "★ Surprise me",
    for_you: "For you — matched to your favorites", for_you_plain: "For you",
    for_you_hint: "Tag a few acts with ★ to get matched recommendations here.",
    hidden_gems: "Hidden Gems — rare sub-genres",
    wind_down: "Wind down — Deep & Ambient",
    no_acts: "No acts found.",
    no_favs: "No favorites yet — tap ★ on an act card.",
    loading: "Loading …",
    load_err_title: "Couldn’t load the data",
    load_err_tip: "Open it through a local server, not via file://.",
    retry: "Retry",
    approx: "~ ",
    bpm_label: (a, b) => `${a}–${b} BPM`,
    tab_map: "Map", tab_grid: "Grid",
    grid_floors: "Floors", grid_favonly: "★ only",
    grid_empty: "No sets for this selection.",
    grid_floor_all: "all", grid_floor_none: "none",
    grid_now: "NOW",
    tt_sample: "Sample set-times & grounds (preview) — real data arrives with the official Fusion 2026 feed.",
    ics_btn: "Calendar (.ics)",
    status_live: (y) => `✓ The ${y} line-up is live!`,
    status_old: (d) => `2026 programme loaded · official timetable (set times) not live yet · checked ${d}`,
    clash: "Clash",
    no_plan_times: "Tag acts with ★ — your chronological day plan builds up here.",
    nav_from: "From", nav_to: "To",
    nav_result: (m, via) => `~ ${m} min · via ${via}`,
    nav_same: "same zone — < 3 min",
    nav_pick: "Pick start and destination.",
    nav_no_map: "Walk routing arrives once the map data is connected. Floors & set times are under “My Plan”.",
    floors_label: "Floors", pois_label: "Places",
  },
};

const ENERGY_ORDER = ["Deep", "Warm", "Driving", "Euphoric"];
const MINBPM = 60, MAXBPM = 200;

let lang = localStorage.getItem("fusion:lang") || ((navigator.language || "de").toLowerCase().startsWith("en") ? "en" : "de");
let eco = localStorage.getItem("fusion:eco") === "1";
let ALL = [], BY_SLUG = {}, BYTYPE = {}, COUNTS = { total: 0, music: 0, withGenre: 0 };
let TT = null, FLOORS = {}, ZONES = {}, DAYS = [];
let META = null;
let FAMILIES = {}, expandedFamily = null, currentTab = "overview";
let filters = { q: "", type: "Alle", energy: null, bpmMin: MINBPM, bpmMax: MAXBPM, family: null, genre: null, hoerbar: false, sort: "az" };
let FAVS = new Set(JSON.parse(localStorage.getItem("fusion:favs") || "[]"));
let gridDay = null, gridHiddenFloors = new Set(), gridFavOnly = false;
let lastFocused = null;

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
  showLoading();
  try {
    const res = await fetch("data.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    ALL = data.acts;
    BY_SLUG = Object.fromEntries(ALL.map((a) => [a.slug, a]));
    BYTYPE = data.counts.by_type;
    COUNTS = { total: data.counts.total, music: data.counts.music, withGenre: data.counts.with_genre ?? 0 };
    META = data.meta || null;
    buildAggregates();
    try { const tr = await fetch("timetable.json"); if (tr.ok) { TT = await tr.json(); buildTimetable(); } } catch (e) { /* timetable optional */ }
    buildBpmSlider();
    renderFilterChips();
    updateStats();
    renderStatusBanner();
    wireToggles();
    wireTabs();
    wireFilterToggle();
    wireIntro();
    wireSearch();
    wireModal();
    wireGrid();
    window.addEventListener("resize", () => { if (currentTab === "overview") renderOverview(); });
    renderOverview();
    renderActs();
  } catch (err) {
    renderError(err.message);
  }
}

function showLoading() {
  document.getElementById("stats").textContent = t("loading");
  const root = document.getElementById("genre-landscape");
  if (!root) return;
  root.style.height = "";
  const skel = el("div", "skeleton");
  for (let i = 0; i < 7; i++) {
    const b = el("div", "skel-tile");
    b.style.flexGrow = String(2 + ((i * 7) % 5));
    skel.appendChild(b);
  }
  root.replaceChildren(skel);
}
function renderError(msg) {
  document.getElementById("stats").textContent = "—";
  const root = document.getElementById("genre-landscape");
  if (!root) return;
  root.style.height = "";
  const panel = el("div", "error-panel");
  panel.append(
    el("p", "error-title", t("load_err_title")),
    el("p", "error-msg", t("load_err_tip")),
    el("p", "error-detail", msg)
  );
  const retry = el("button", "error-retry", t("retry"));
  retry.type = "button";
  retry.onclick = () => load();
  panel.appendChild(retry);
  root.replaceChildren(panel);
}

function applyStaticI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((e) => { e.placeholder = t(e.dataset.i18nPh); });
  document.getElementById("lang-toggle").textContent = lang === "de" ? "EN" : "DE";
  document.getElementById("eco-toggle").classList.toggle("on", eco);
  updatePlanBadge();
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
  else if (currentTab === "grid") renderGrid();
  else if (currentTab === "map") renderMap();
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
  updatePlanBadge();
}
function updatePlanBadge() {
  const tab = document.querySelector('.tab[data-tab="plan"]');
  if (!tab) return;
  let b = tab.querySelector(".tab-badge");
  if (FAVS.size === 0) { if (b) b.remove(); return; }
  if (!b) { b = el("span", "tab-badge"); tab.appendChild(b); }
  b.textContent = String(FAVS.size);
}
let toastTimer = null;
function toast(msg) {
  const node = document.getElementById("toast");
  if (!node) return;
  node.textContent = msg;
  node.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("show"), 1800);
}
function favStar(act) {
  const on0 = FAVS.has(act.slug);
  const btn = el("button", "fav" + (on0 ? " on" : ""), on0 ? "★" : "☆");
  btn.type = "button";
  btn.setAttribute("aria-pressed", String(on0));
  btn.setAttribute("aria-label", on0 ? t("fav_remove_label") : t("fav_add_label"));
  btn.onclick = (e) => {
    e.stopPropagation();
    toggleFav(act.slug);
    const on = FAVS.has(act.slug);
    btn.classList.toggle("on", on);
    btn.textContent = on ? "★" : "☆";
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? t("fav_remove_label") : t("fav_add_label"));
    toast(on ? t("in_plan") : t("removed_plan"));
    if (currentTab === "plan") renderPlan();
  };
  return btn;
}

/* ---------------- Tabs ---------------- */
function wireTabs() {
  document.getElementById("tabs").setAttribute("role", "tablist");
  document.querySelectorAll(".tab").forEach((tab) => {
    const name = tab.dataset.tab;
    tab.setAttribute("role", "tab");
    tab.id = "tab-" + name;
    tab.setAttribute("aria-controls", "view-" + name);
    tab.setAttribute("aria-selected", String(tab.classList.contains("active")));
    const view = document.getElementById("view-" + name);
    if (view) { view.setAttribute("role", "tabpanel"); view.setAttribute("aria-labelledby", "tab-" + name); }
    tab.onclick = () => setTab(name);
  });
}
function setTab(name) {
  currentTab = name;
  document.querySelectorAll(".tab").forEach((t) => {
    const on = t.dataset.tab === name;
    t.classList.toggle("active", on);
    t.setAttribute("aria-selected", String(on));
  });
  for (const v of ["overview", "acts", "discover", "plan", "grid", "map"]) {
    const node = document.getElementById("view-" + v);
    if (node) node.classList.toggle("hidden", v !== name);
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
function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : "de-DE",
      { year: "numeric", month: "short", day: "numeric" });
  } catch { return iso; }
}
function renderStatusBanner() {
  const b = document.getElementById("status-banner");
  if (!b) return;
  if (!META) { b.classList.add("hidden"); return; }
  if (META.timetable_available) {
    b.textContent = t("status_live", META.season || "");
    b.className = "status-banner live";
  } else {
    b.textContent = t("status_old", fmtDate(META.generated_at));
    b.className = "status-banner";
  }
  b.classList.remove("hidden");
}
function renderNowNext() {
  const box = document.getElementById("now-next");
  if (!box) return;
  box.replaceChildren();
  const dayIdx = Object.fromEntries(DAYS.map((d, i) => [d.key, i]));
  const pairs = ALL.filter((a) => FAVS.has(a.slug) && a.sets && a.sets.length)
    .flatMap((a) => a.sets.map((set) => ({ a, set })));
  if (!pairs.length) return;
  pairs.sort((x, y) => (dayIdx[x.set.day] - dayIdx[y.set.day]) || (fMin(x.set.start) - fMin(y.set.start)));
  box.appendChild(el("p", "fsn-label", lang === "de" ? "Dein Plan — als Nächstes" : "Your plan — next up"));
  const grid = el("div", "nn-grid");
  for (const { a, set } of pairs.slice(0, 3)) {
    const card = el("button", "nn-card"); card.type = "button"; card.onclick = () => openModal(a);
    card.appendChild(el("span", "nn-time", `${set.day} · ${set.start}`));
    card.appendChild(el("span", "nn-name", a.name));
    card.appendChild(el("span", "nn-floor", (FLOORS[set.floor] || {}).name || set.floor));
    grid.appendChild(card);
  }
  box.appendChild(grid);
  const more = el("button", "nn-more", lang === "de" ? "Ganzer Tagesablauf →" : "Full schedule →");
  more.type = "button"; more.onclick = () => setTab("plan");
  box.appendChild(more);
}

function renderOverview() {
  renderNowNext();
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
function chipBtn(label, active, onClick, disabled = false) {
  const c = el("button", "chip" + (active ? " active" : ""), label);
  c.type = "button";
  if (disabled && !active) {
    c.disabled = true;
  } else {
    c.onclick = onClick;
  }
  return c;
}
function renderFilterChips() {
  const liveT = liveTypeValues();
  const typeWrap = document.getElementById("f-type"); typeWrap.replaceChildren();
  for (const val of ["Alle", "Musik", ...Object.keys(BYTYPE).sort()]) {
    const label = val === "Alle" ? t("all") : val === "Musik" ? t("music") : val;
    typeWrap.appendChild(chipBtn(label, filters.type === val, () => { filters.type = val; afterFilter(); }, !liveT.has(val)));
  }
  const liveE = liveEnergyValues();
  const enWrap = document.getElementById("f-energy"); enWrap.replaceChildren();
  enWrap.appendChild(chipBtn(t("all"), filters.energy === null, () => { filters.energy = null; afterFilter(); }));
  for (const e of ENERGY_ORDER.filter((e) => ALL.some((a) => a.energy === e))) {
    enWrap.appendChild(chipBtn(e, filters.energy === e, () => { filters.energy = e; afterFilter(); }, !liveE.has(e)));
  }
  const hoWrap = document.getElementById("f-hoerbar"); hoWrap.replaceChildren();
  hoWrap.appendChild(chipBtn(t("only_audible"), filters.hoerbar, () => { filters.hoerbar = !filters.hoerbar; afterFilter(); }, !liveHoerbarPossible()));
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

function matchesExcept(act, skip) {
  const f = filters;
  if (skip !== "q" && f.q) {
    const inName = act.name.toLowerCase().includes(f.q);
    const inGenre = (act.genres_fine || []).some((g) => g.toLowerCase().includes(f.q));
    if (!inName && !inGenre) return false;
  }
  if (skip !== "type") {
    if (f.type === "Musik") { if (!["Band", "Live Act", "DJ"].includes(act.type)) return false; }
    else if (f.type !== "Alle") { if (act.type !== f.type) return false; }
  }
  if (skip !== "family" && f.family && act.genre_family !== f.family) return false;
  if (skip !== "genre" && f.genre && !(act.genres_fine || []).includes(f.genre)) return false;
  if (skip !== "energy" && f.energy && act.energy !== f.energy) return false;
  if (skip !== "bpm" && (f.bpmMin > MINBPM || f.bpmMax < MAXBPM)) {
    const v = act.bpm && act.bpm.value;
    if (!v || v < f.bpmMin || v > f.bpmMax) return false;
  }
  if (skip !== "hoerbar" && f.hoerbar && !((act.links || {}).spotify || (act.links || {}).soundcloud)) return false;
  return true;
}
function matches(act) { return matchesExcept(act, null); }

function liveTypeValues() {
  const live = new Set();
  for (const a of ALL) {
    if (!matchesExcept(a, "type")) continue;
    live.add("Alle");
    if (["Band", "Live Act", "DJ"].includes(a.type)) live.add("Musik");
    live.add(a.type);
  }
  return live;
}
function liveEnergyValues() {
  const live = new Set();
  for (const a of ALL) if (matchesExcept(a, "energy") && a.energy) live.add(a.energy);
  return live;
}
function liveHoerbarPossible() {
  for (const a of ALL) {
    if (!matchesExcept(a, "hoerbar")) continue;
    if ((a.links || {}).spotify || (a.links || {}).soundcloud) return true;
  }
  return false;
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
  const favs = ALL.filter((a) => FAVS.has(a.slug));
  document.getElementById("plan-count").textContent = t("favorites", favs.length);

  const banner = document.getElementById("tt-banner");
  if (TT && TT.status === "sample" && favs.length) { banner.textContent = t("tt_sample"); banner.classList.remove("hidden"); }
  else banner.classList.add("hidden");

  const icsBtn = document.getElementById("ics-export");
  const pairs = favs.flatMap((a) => (a.sets || []).map((set) => ({ a, set })));
  icsBtn.classList.toggle("hidden", pairs.length === 0);
  icsBtn.textContent = t("ics_btn");
  icsBtn.onclick = downloadICS;

  const tl = document.getElementById("plan-timeline");
  const acts = document.getElementById("plan-acts");
  tl.replaceChildren(); acts.replaceChildren();

  if (favs.length === 0) { tl.appendChild(el("div", "empty", t("no_plan_times"))); return; }

  markClashes(pairs);
  for (const day of DAYS) {
    const inDay = pairs.filter((p) => p.set.day === day.key).sort((a, b) => fMin(a.set.start) - fMin(b.set.start));
    if (!inDay.length) continue;
    tl.appendChild(el("p", "fsn-label tl-day", `${day.key} · ${day.date}`));
    for (const p of inDay) tl.appendChild(timelineRow(p));
  }
  for (const a of favs.filter((a) => !(a.sets && a.sets.length))) acts.appendChild(renderCard(a));
}

function timelineRow(p) {
  const a = p.a, s = p.set;
  const row = el("button", "tl-row" + (p._clash ? " clash" : ""));
  row.type = "button";
  row.onclick = () => openModal(a);
  row.appendChild(el("span", "tl-time", `${s.start}–${s.end}`));
  const mid = el("span", "tl-mid");
  mid.appendChild(el("span", "tl-name", a.name));
  const fname = (FLOORS[s.floor] || {}).name || s.floor;
  mid.appendChild(el("span", "tl-floor", fname + (a.genre_family ? " · " + a.genre_family : "")));
  row.appendChild(mid);
  if (p._clash) row.appendChild(el("span", "tl-clash", t("clash")));
  return row;
}
function toMin(s) { const [h, m] = s.split(":").map(Number); return h * 60 + m; }
function markClashes(pairs) {
  pairs.forEach((p) => (p._clash = false));
  for (let i = 0; i < pairs.length; i++) for (let j = i + 1; j < pairs.length; j++) {
    const A = pairs[i].set, B = pairs[j].set;
    if (A.day !== B.day) continue;
    const a1 = fMin(A.start), b1 = fMin(B.start);
    const av = fMin(A.end), bv = fMin(B.end);
    const a2 = av <= a1 ? a1 + 90 : av;
    const b2 = bv <= b1 ? b1 + 90 : bv;
    if (a1 < b2 && b1 < a2) { pairs[i]._clash = true; pairs[j]._clash = true; }
  }
}

/* ---- ICS calendar export (phone calendar does the reminder) ---- */
function icsDT(date, time) { return date.replace(/-/g, "") + "T" + time.replace(":", "") + "00"; }
function icsEsc(s) { return String(s).replace(/([\\;,])/g, "\\$1").replace(/\n/g, " "); }
const ICS_VTZ = [
  "BEGIN:VTIMEZONE", "TZID:Europe/Berlin",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST",
  "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET",
  "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
  "END:VTIMEZONE",
];
function icsAddDays(iso, n) { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function buildICS(pairs) {
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Discover Fusion//Timetable//EN", "CALSCALE:GREGORIAN", ...ICS_VTZ];
  for (const { a, set: s } of pairs) {
    const fname = (FLOORS[s.floor] || {}).name || s.floor;
    // set.date is the festival NIGHT; a post-midnight set falls on the next calendar day.
    const startDate = toMin(s.start) < 360 ? icsAddDays(s.date, 1) : s.date;
    const endDate = toMin(s.end) < toMin(s.start) ? icsAddDays(startDate, 1) : startDate;
    L.push("BEGIN:VEVENT", "UID:" + a.slug + "-" + s.date + "-" + s.start.replace(":", "") + "@discover-fusion",
      "DTSTART;TZID=Europe/Berlin:" + icsDT(startDate, s.start),
      "DTEND;TZID=Europe/Berlin:" + icsDT(endDate, s.end),
      "SUMMARY:" + icsEsc(a.name + " — " + fname), "LOCATION:" + icsEsc(fname),
      "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc(a.name + " startet gleich · " + fname), "END:VALARM", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.join("\r\n");
}
function downloadICSBlob(pairs, filename) {
  if (!pairs.length) return;
  const blob = new Blob([buildICS(pairs)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function favPairs() { return ALL.filter((a) => FAVS.has(a.slug)).flatMap((a) => (a.sets || []).map((set) => ({ a, set }))); }
function downloadICS() { downloadICSBlob(favPairs(), "discover-fusion.ics"); }

/* ---- Timetable build + sample sets ---- */
function strHash(str) { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; }
function buildTimetable() {
  FLOORS = Object.fromEntries((TT.floors || []).map((f) => [f.id, f]));
  ZONES = TT.zones || {};
  DAYS = TT.days || [];
  const bySlug = {};
  (TT.sets || []).forEach((s) => { (bySlug[s.slug] ||= []).push(s); });
  if (TT.status === "sample") {
    const floorIds = (TT.floors || []).map((f) => f.id);
    for (const a of ALL) {
      if (!a.is_music || !DAYS.length || !floorIds.length) continue;
      const h = strHash(a.slug);
      const day = DAYS[h % DAYS.length];
      const floor = floorIds[(h >> 3) % floorIds.length];
      const startH = 14 + ((h >> 6) % 10);
      const len = 1 + ((h >> 10) % 2);
      const endH = (startH + len) % 24;
      a.set = { day: day.key, date: day.date, floor, start: `${String(startH).padStart(2, "0")}:00`, end: `${String(endH).padStart(2, "0")}:30` };
      a.sets = [a.set];
    }
  } else {
    const dayIdx = Object.fromEntries(DAYS.map((d, i) => [d.key, i]));
    const order = (s) => (dayIdx[s.day] ?? 99) * 10000 + fMin(s.start);
    for (const a of ALL) {
      const s = bySlug[a.slug];
      if (s && s.length) { a.sets = s.slice().sort((x, y) => order(x) - order(y)); a.set = a.sets[0]; }
    }
  }
}
// Festival "night" minutes: a 02:00 set belongs to the END of the night, not its start.
function fMin(hhmm) { const m = toMin(hhmm); return m < 360 ? m + 1440 : m; }
function fMinEnd(set) { let e = fMin(set.end); if (e < fMin(set.start)) e += 1440; return e; }

/* ---- Raster / Timetable grid ---- */
const GRID_PX_PER_MIN = 1.45;   // vertical scale
const GRID_COL_W = 128;         // floor column width (px)
const GRID_TIME_W = 46;         // sticky time column width (px)

function gridPairsForDay(day) {
  const pairs = [];
  for (const a of ALL) for (const s of (a.sets || [])) if (s.day === day) pairs.push({ a, set: s });
  return pairs;
}
function gridFmtHour(m) { return String(Math.floor(m / 60) % 24).padStart(2, "0"); }

function renderGrid() {
  const root = document.getElementById("grid-root");
  if (!DAYS.length) { root.replaceChildren(el("p", "disc-empty", "—")); return; }
  if (!gridDay || !DAYS.some((d) => d.key === gridDay)) {
    const todayIso = new Date().toISOString().slice(0, 10);
    gridDay = (DAYS.find((d) => d.date === todayIso) || DAYS[0]).key;
  }
  document.getElementById("grid-favonly").checked = gridFavOnly;
  renderGridDays();
  renderGridFloorPanel();
  drawGrid();
}

function renderGridDays() {
  const box = document.getElementById("grid-days");
  box.replaceChildren();
  for (const d of DAYS) {
    const b = el("button", "grid-day-tab" + (d.key === gridDay ? " active" : ""), `${d.key} ${d.date.slice(8, 10)}.`);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(d.key === gridDay));
    b.onclick = () => { gridDay = d.key; renderGridDays(); renderGridFloorPanel(); drawGrid(); };
    box.appendChild(b);
  }
}

function renderGridFloorPanel() {
  const panel = document.getElementById("grid-floor-panel");
  panel.replaceChildren();
  const active = {};
  for (const p of gridPairsForDay(gridDay)) active[p.set.floor] = (active[p.set.floor] || 0) + 1;
  const ids = Object.keys(active).sort((a, b) => active[b] - active[a] || gridFloorName(a).localeCompare(gridFloorName(b)));
  const head = el("div", "grid-floor-actions");
  const allB = el("button", "chip-mini", t("grid_floor_all")); allB.type = "button";
  allB.onclick = () => { gridHiddenFloors.clear(); renderGridFloorPanel(); drawGrid(); };
  const noneB = el("button", "chip-mini", t("grid_floor_none")); noneB.type = "button";
  noneB.onclick = () => { ids.forEach((f) => gridHiddenFloors.add(f)); renderGridFloorPanel(); drawGrid(); };
  head.append(allB, noneB); panel.appendChild(head);
  const wrap = el("div", "grid-floor-chips");
  for (const f of ids) {
    const on = !gridHiddenFloors.has(f);
    const c = el("button", "chip" + (on ? " active" : ""), `${gridFloorName(f)} · ${active[f]}`);
    c.type = "button";
    c.setAttribute("aria-pressed", String(on));
    c.onclick = () => { gridHiddenFloors.has(f) ? gridHiddenFloors.delete(f) : gridHiddenFloors.add(f); renderGridFloorPanel(); drawGrid(); };
    wrap.appendChild(c);
  }
  panel.appendChild(wrap);
}
function gridFloorName(id) { return (FLOORS[id] || {}).name || id; }

function drawGrid() {
  const root = document.getElementById("grid-root");
  root.replaceChildren();
  let pairs = gridPairsForDay(gridDay);
  if (gridFavOnly) pairs = pairs.filter((p) => FAVS.has(p.a.slug));
  const count = {};
  for (const p of pairs) count[p.set.floor] = (count[p.set.floor] || 0) + 1;
  const floors = Object.keys(count).filter((f) => !gridHiddenFloors.has(f))
    .sort((a, b) => count[b] - count[a] || gridFloorName(a).localeCompare(gridFloorName(b)));
  if (!floors.length) { root.appendChild(el("p", "grid-empty-msg", t("grid_empty"))); return; }

  const visible = pairs.filter((p) => floors.includes(p.set.floor));
  let minT = Math.min(...visible.map((p) => fMin(p.set.start)));
  let maxT = Math.max(...visible.map((p) => Math.max(fMin(p.set.start) + 20, fMinEnd(p.set))));
  minT = Math.floor(minT / 60) * 60; maxT = Math.ceil(maxT / 60) * 60;
  const bodyH = (maxT - minT) * GRID_PX_PER_MIN;

  const scroll = el("div", "grid-scroll");
  const inner = el("div", "grid-inner");
  inner.style.gridTemplateColumns = `${GRID_TIME_W}px repeat(${floors.length}, ${GRID_COL_W}px)`;

  inner.appendChild(el("div", "grid-corner"));
  for (const f of floors) inner.appendChild(el("div", "grid-floor-h", gridFloorName(f)));

  const timeCol = el("div", "grid-timecol"); timeCol.style.height = bodyH + "px";
  for (let m = minT; m <= maxT; m += 60) {
    const lab = el("div", "grid-hour", gridFmtHour(m));
    lab.style.top = ((m - minT) * GRID_PX_PER_MIN) + "px";
    timeCol.appendChild(lab);
  }
  inner.appendChild(timeCol);

  const nowTop = gridNowTop(minT, maxT);
  for (const f of floors) {
    const lane = el("div", "grid-lane"); lane.style.height = bodyH + "px";
    for (let m = minT; m <= maxT; m += 60) {
      const line = el("div", "grid-line"); line.style.top = ((m - minT) * GRID_PX_PER_MIN) + "px"; lane.appendChild(line);
    }
    for (const p of pairs) {
      if (p.set.floor !== f) continue;
      const st = fMin(p.set.start), en = Math.max(st + 20, fMinEnd(p.set));
      const block = el("button", "grid-set" + (FAVS.has(p.a.slug) ? " fav" : ""));
      block.type = "button";
      block.style.top = ((st - minT) * GRID_PX_PER_MIN) + "px";
      block.style.height = Math.max((en - st) * GRID_PX_PER_MIN - 2, 15) + "px";
      block.title = `${p.set.start}–${p.set.end} · ${p.a.name} · ${gridFloorName(f)}`;
      block.onclick = () => openModal(p.a);
      block.append(el("span", "grid-set-t", p.set.start), el("span", "grid-set-n", p.a.name));
      lane.appendChild(block);
    }
    inner.appendChild(lane);
  }

  if (nowTop != null) {
    const nl = el("div", "grid-nowline"); nl.style.top = nowTop + "px";
    inner.appendChild(nl); // absolute-positioned: spans the inner grid, out of grid flow
  }
  scroll.appendChild(inner);
  root.appendChild(scroll);
}

// Vertical offset of the "now" marker, or null if today/now is outside this day's window.
function gridNowTop(minT, maxT) {
  const dayObj = DAYS.find((d) => d.key === gridDay);
  if (!dayObj) return null;
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  let mins = now.getHours() * 60 + now.getMinutes();
  // pre-dawn now belongs to the previous festival night
  let dateForNow = todayIso;
  if (mins < 360) { mins += 1440; const d = new Date(now); d.setDate(d.getDate() - 1); dateForNow = d.toISOString().slice(0, 10); }
  if (dateForNow !== dayObj.date) return null;
  if (mins < minT || mins > maxT) return null;
  return (mins - minT) * GRID_PX_PER_MIN;
}

function wireGrid() {
  document.getElementById("grid-floors-btn").onclick = () =>
    document.getElementById("grid-floor-panel").classList.toggle("hidden");
  document.getElementById("grid-favonly").onchange = (e) => { gridFavOnly = e.target.checked; drawGrid(); };
}

/* ---- Navigation: zone-graph routing ---- */
function renderMap() {
  const root = document.getElementById("map-root");
  root.replaceChildren();
  if (!TT) { root.appendChild(el("p", "disc-empty", "—")); return; }
  if (TT.status === "sample") { const b = el("div", "tt-banner"); b.textContent = t("tt_sample"); root.appendChild(b); }
  // Walk-route graph needs floor coordinates/zones — not in the official feed yet.
  if (!ZONES || !Object.keys(ZONES).length) {
    root.appendChild(el("p", "disc-empty", t("nav_no_map")));
    return;
  }
  const form = el("div", "nav-form");
  const fromSel = locationSelect(), toSel = locationSelect();
  const fb = el("label", "nav-field"); fb.append(el("span", "fsn-label", t("nav_from")), fromSel);
  const tb = el("label", "nav-field"); tb.append(el("span", "fsn-label", t("nav_to")), toSel);
  form.append(fb, tb);
  root.appendChild(form);
  const result = el("div", "nav-result", t("nav_pick"));
  root.appendChild(result);
  const update = () => {
    const fz = fromSel.value, tz = toSel.value;
    if (!fz || !tz) { result.textContent = t("nav_pick"); return; }
    if (fz === tz) { result.textContent = t("nav_same"); return; }
    const r = route(fz, tz);
    if (!r) { result.textContent = "—"; return; }
    result.textContent = t("nav_result", r.minutes, r.path.map((z) => (ZONES[z] || {}).name || z).join(" → "));
  };
  fromSel.onchange = update; toSel.onchange = update;
}
function locationSelect() {
  const sel = el("select", "nav-select");
  const fg = document.createElement("optgroup"); fg.label = t("floors_label");
  for (const f of (TT.floors || [])) { const o = document.createElement("option"); o.value = f.zone; o.textContent = f.name; fg.appendChild(o); }
  const pg = document.createElement("optgroup"); pg.label = t("pois_label");
  for (const p of (TT.pois || [])) { const o = document.createElement("option"); o.value = p.zone; o.textContent = p.name; pg.appendChild(o); }
  sel.append(fg, pg);
  return sel;
}
function route(from, to) {
  const dist = {}, prev = {}, pq = new Set(Object.keys(ZONES));
  for (const z of pq) dist[z] = Infinity;
  if (!(from in dist)) return null;
  dist[from] = 0;
  while (pq.size) {
    let u = null, best = Infinity;
    for (const z of pq) if (dist[z] < best) { best = dist[z]; u = z; }
    if (u === null) break;
    pq.delete(u);
    if (u === to) break;
    const nb = (ZONES[u] || {}).neighbors || {};
    for (const v in nb) { if (!pq.has(v)) continue; const alt = dist[u] + nb[v]; if (alt < dist[v]) { dist[v] = alt; prev[v] = u; } }
  }
  if (dist[to] === Infinity) return null;
  const path = [to]; let c = to;
  while (prev[c] !== undefined) { c = prev[c]; path.unshift(c); }
  return { minutes: dist[to], path };
}
function renderCard(act) {
  const card = el("article", "act");
  card.appendChild(favStar(act));

  const kicker = el("div", "act__kicker");
  kicker.appendChild(el("span", "act__type", `★ ${act.type || "—"}`));
  if (act.genre_family) kicker.appendChild(el("span", "act__fam", act.genre_family));
  card.appendChild(kicker);

  const title = el("h3", "act__title");
  const open = el("button", "act__open", act.name); open.type = "button";
  open.onclick = () => openModal(act);
  title.appendChild(open);
  card.appendChild(title);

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
  if (document.getElementById("modal").classList.contains("hidden")) lastFocused = document.activeElement;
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
  mfav.setAttribute("aria-pressed", String(FAVS.has(act.slug)));
  mfav.onclick = () => {
    toggleFav(act.slug);
    const on = FAVS.has(act.slug);
    mfav.classList.toggle("on", on);
    mfav.textContent = on ? t("in_plan") : t("add_plan");
    mfav.setAttribute("aria-pressed", String(on));
    toast(on ? t("in_plan") : t("removed_plan"));
    if (currentTab === "plan") renderPlan();
  };
  panel.appendChild(mfav);

  if (act.sets && act.sets.length) {
    const times = el("div", "modal-sets");
    for (const s of act.sets) {
      const fname = (FLOORS[s.floor] || {}).name || s.floor;
      times.appendChild(el("div", "modal-set", `${s.day} · ${s.start}–${s.end} · ${fname}`));
    }
    panel.appendChild(times);
    const rem = el("button", "modal-remind", t("remind_btn")); rem.type = "button";
    rem.onclick = () => { downloadICSBlob(act.sets.map((set) => ({ a: act, set })), act.slug + ".ics"); toast(t("remind_done")); };
    panel.appendChild(rem);
  } else if (act.is_music) {
    panel.appendChild(el("p", "modal-note", t("no_set_note")));
  }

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
  if (act.description) panel.appendChild(el("p", "modal-desc", act.description));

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
  close.focus();
}
function closeModal() {
  const modal = document.getElementById("modal");
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  document.getElementById("modal-panel").replaceChildren();
  document.body.style.overflow = "";
  if (lastFocused && lastFocused.focus) lastFocused.focus();
  lastFocused = null;
}
function wireModal() {
  document.querySelectorAll("#modal [data-close]").forEach((e) => (e.onclick = closeModal));
  document.addEventListener("keydown", (e) => {
    if (document.getElementById("modal").classList.contains("hidden")) return;
    if (e.key === "Escape") closeModal();
    else if (e.key === "Tab") trapFocus(e);
  });
}
function trapFocus(e) {
  const panel = document.getElementById("modal-panel");
  const f = panel.querySelectorAll('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])');
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function wireIntro() {
  const box = document.getElementById("intro");
  if (!box) return;
  if (localStorage.getItem("fusion:introHidden") === "1") { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  const btn = document.getElementById("intro-dismiss");
  if (btn) btn.onclick = () => { box.classList.add("hidden"); localStorage.setItem("fusion:introHidden", "1"); };
}
function wireFilterToggle() {
  const btn = document.getElementById("filter-toggle"), panel = document.getElementById("filter-panel");
  panel.classList.add("collapsed");  // collapsed by default; opens only on active toggle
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
