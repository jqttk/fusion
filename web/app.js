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
let filters = { q: "", type: "Alle", energy: null, bpm: null, family: null, genre: null };

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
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
}

/* ---------------- Overview: genre landscape ---------------- */
function renderOverview() {
  const root = document.getElementById("genre-landscape");
  root.replaceChildren();
  const fams = Object.entries(FAMILIES).sort((a, b) => b[1].count - a[1].count);
  const max = fams.length ? fams[0][1].count : 1;
  for (const [fam, info] of fams) {
    const block = el("div", "fam-block");

    const head = el("button", "fam-head" + (expandedFamily === fam ? " open" : ""));
    head.type = "button";
    const bar = el("span", "fam-bar");
    bar.style.width = `${Math.max(8, Math.round((info.count / max) * 100))}%`;
    const label = el("span", "fam-label");
    label.append(el("span", "fam-name", fam), el("span", "fam-count", String(info.count)));
    head.append(bar, label);
    head.onclick = () => { expandedFamily = expandedFamily === fam ? null : fam; renderOverview(); };
    block.appendChild(head);

    if (expandedFamily === fam) {
      const subs = el("div", "subs");
      subs.appendChild(genreChip(`Alle ${fam}`, info.count, () => setFilter({ family: fam, genre: null })));
      for (const [g, c] of Object.entries(info.subgenres).sort((a, b) => b[1] - a[1])) {
        subs.appendChild(genreChip(g, c, () => setFilter({ genre: g, family: null })));
      }
      block.appendChild(subs);
    }
    root.appendChild(block);
  }
}
function genreChip(text, count, onClick) {
  const c = el("button", "sub-chip");
  c.type = "button";
  c.append(el("span", null, text), el("span", "sub-count", String(count)));
  c.onclick = onClick;
  return c;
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
  return true;
}

/* ---------------- Acts grid ---------------- */
function renderActs() {
  const main = document.getElementById("acts");
  const shown = ALL.filter(matches);
  document.getElementById("result-count").textContent = `${shown.length} Acts`;
  main.replaceChildren();
  if (shown.length === 0) {
    main.appendChild(el("div", "empty", "Keine Acts gefunden."));
    return;
  }
  for (const act of shown) main.appendChild(renderCard(act));
}

function renderCard(act) {
  const card = el("article", "act");
  card.tabIndex = 0;
  card.onclick = () => openModal(act);
  card.onkeydown = (e) => { if (e.key === "Enter") openModal(act); };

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

load();
