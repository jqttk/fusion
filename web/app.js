const MUSIC_TYPES = ["Band", "Live Act", "DJ"];
let ALL = [];
let activeType = "Alle";
let query = "";

async function load() {
  try {
    const res = await fetch("data.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    ALL = data.acts;
    document.getElementById("stats").textContent =
      `${data.counts.total} Acts · ${data.counts.music} Musik · ${data.counts.with_genre ?? 0} mit Genre`;
    buildTypeFilters(data.counts.by_type);
    render();
  } catch (err) {
    document.getElementById("stats").textContent =
      `Konnte data.json nicht laden (${err.message}). Tipp: über einen lokalen Server öffnen, z.B. \`uv run python -m http.server 8000 --directory web\`.`;
  }
}

function buildTypeFilters(byType) {
  const container = document.getElementById("type-filters");
  const types = ["Alle", "Musik", ...Object.keys(byType).sort()];
  container.replaceChildren();
  for (const t of types) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip" + (t === activeType ? " active" : "");
    chip.textContent = t;
    chip.onclick = () => { activeType = t; buildTypeFilters(byType); render(); };
    container.appendChild(chip);
  }
}

function matches(act) {
  if (query) {
    const inName = act.name.toLowerCase().includes(query);
    const inGenre = (act.genres_fine || []).some((g) => g.toLowerCase().includes(query));
    if (!inName && !inGenre) return false;
  }
  if (activeType === "Alle") return true;
  if (activeType === "Musik") return MUSIC_TYPES.includes(act.type);
  return act.type === activeType;
}

function safeUrl(url) {
  try {
    const u = new URL(url);
    return (u.protocol === "https:" || u.protocol === "http:") ? url : null;
  } catch { return null; }
}

function renderCard(act) {
  const el = document.createElement("article");
  el.className = "act";

  // Kicker: ★ type  ·  genre family
  const kicker = document.createElement("div");
  kicker.className = "act__kicker";
  const typeEl = document.createElement("span");
  typeEl.className = "act__type";
  typeEl.textContent = `★ ${act.type || "—"}`;
  kicker.appendChild(typeEl);
  if (act.genre_family) {
    const fam = document.createElement("span");
    fam.className = "act__fam";
    fam.textContent = act.genre_family;
    kicker.appendChild(fam);
  }
  el.appendChild(kicker);

  // Title
  const title = document.createElement("h3");
  title.className = "act__title";
  title.textContent = act.name;
  el.appendChild(title);

  // Genre tag pills
  if (act.genres_fine && act.genres_fine.length) {
    const tags = document.createElement("div");
    tags.className = "act__tags";
    for (const g of act.genres_fine) {
      const t = document.createElement("span");
      t.className = "tag";
      t.textContent = g;
      tags.appendChild(t);
    }
    el.appendChild(tags);
  }

  // Links (ghost, → arrow)
  const entries = Object.entries(act.links || {});
  if (entries.length) {
    const links = document.createElement("div");
    links.className = "act__links";
    for (const [platform, url] of entries) {
      const href = safeUrl(url);
      if (!href) continue;
      const a = document.createElement("a");
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = `${platform} →`;
      links.appendChild(a);
    }
    if (links.hasChildNodes()) el.appendChild(links);
  }

  // Meta: BPM · energy (mono, below a hairline)
  const bits = [];
  if (act.bpm && act.bpm.value) {
    const prefix = act.bpm.source === "tag" ? "" : "ca. ";
    bits.push({ cls: "act__bpm", text: `${prefix}${act.bpm.value} BPM` });
  }
  if (act.energy) bits.push({ cls: null, text: act.energy });
  if (bits.length) {
    const meta = document.createElement("div");
    meta.className = "act__meta";
    for (const b of bits) {
      const s = document.createElement("span");
      if (b.cls) s.className = b.cls;
      s.textContent = b.text;
      meta.appendChild(s);
    }
    el.appendChild(meta);
  }

  return el;
}

function render() {
  const main = document.getElementById("acts");
  const shown = ALL.filter(matches);
  main.replaceChildren();
  if (shown.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Keine Acts gefunden.";
    main.appendChild(empty);
    return;
  }
  for (const act of shown) main.appendChild(renderCard(act));
}

document.getElementById("search").addEventListener("input", (e) => {
  query = e.target.value.trim().toLowerCase();
  render();
});

load();
