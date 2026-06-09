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
  container.innerHTML = "";
  for (const t of types) {
    const chip = document.createElement("div");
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
  for (const act of shown) {
    const el = document.createElement("article");
    el.className = "act";

    const top = document.createElement("div");
    top.className = "top";

    const nameEl = document.createElement("span");
    nameEl.className = "name";
    nameEl.textContent = act.name;

    const typeEl = document.createElement("span");
    typeEl.className = "type";
    typeEl.textContent = act.type;

    top.appendChild(nameEl);
    top.appendChild(typeEl);
    el.appendChild(top);

    // Enrichment (Plan 2): genre tags + estimated BPM + energy
    if ((act.genres_fine && act.genres_fine.length) || (act.bpm && act.bpm.value) || act.energy) {
      const meta = document.createElement("div");
      meta.className = "meta";
      for (const g of act.genres_fine || []) {
        const tag = document.createElement("span");
        tag.className = "genre";
        tag.textContent = g;
        meta.appendChild(tag);
      }
      if (act.bpm && act.bpm.value) {
        const bpm = document.createElement("span");
        bpm.className = "bpm";
        const prefix = act.bpm.source === "tag" ? "" : "ca. ";
        bpm.textContent = `${prefix}${act.bpm.value} BPM`;
        meta.appendChild(bpm);
      }
      if (act.energy) {
        const en = document.createElement("span");
        en.className = "energy";
        en.textContent = act.energy;
        meta.appendChild(en);
      }
      el.appendChild(meta);
    }

    const entries = Object.entries(act.links);
    if (entries.length > 0) {
      const linksDiv = document.createElement("div");
      linksDiv.className = "links";
      for (const [platform, url] of entries) {
        const href = safeUrl(url);
        if (!href) continue;
        const a = document.createElement("a");
        a.href = href;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = platform;
        linksDiv.appendChild(a);
      }
      if (linksDiv.hasChildNodes()) el.appendChild(linksDiv);
    }

    main.appendChild(el);
  }
}

document.getElementById("search").addEventListener("input", (e) => {
  query = e.target.value.trim().toLowerCase();
  render();
});

load();
