# Trennscharfe Sound-Taxonomie + Filter-Kaskade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Genre-Familien rein klangbasiert + per Tag-Mehrheit zuordnen (Sammeltopf „Band/Live" verschwindet) und die Acts-Filter zu einer Kaskade machen, die 0-Treffer-Optionen ausgraut.

**Architecture:** Python-Pipeline (`fusion/taxonomy.py`) bekommt ein sound-basiertes `SOUND_FAMILY`-Mapping + einen `assign_family`-Algorithmus (Mehrheit, generische Tags zählen nicht, deterministischer Tie-Break, `None` ohne Stimme). Das Frontend (`web/app.js`) teilt sich eine `filters`-State; neue Helfer `matchesExcept`/`liveOptions` berechnen pro Filtergruppe, welche Werte mit den übrigen aktiven Filtern noch Treffer geben, und `renderFilterChips` graut tote Chips aus.

**Tech Stack:** Python 3.12 + uv + pytest; Vanilla HTML/CSS/JS (kein Build-Step).

**Spec:** `docs/superpowers/specs/2026-06-11-fusion-trennscharfe-filter-treemap-design.md`

**Build order:** A (Taxonomie, TDD) → B (Daten neu bauen + Treemap-Check) → C (Filter-Kaskade, JS).

**Note on JS testing:** Das Repo hat **keinen JS-Test-Runner**. JS-Tasks werden per definiertem manuellem Schritt verifiziert; Python-Tasks sind echtes TDD.

## File Structure

- `fusion/taxonomy.py` — **Modify.** `GENRE_FAMILY` → `SOUND_FAMILY` (sound-only, Band-Seite gesplittet), `GENERIC_TAGS`, `TIE_BREAK`, neuer `assign_family`, `normalize_tags` nutzt Mehrheit; `FAMILY_BPM`/`FAMILY_ENERGY` um neue Familien ergänzt; `estimate_energy` gibt `None` für unbekannte/None-Familie.
- `tests/test_taxonomy_genres.py` — **Modify.** Neue Familien + Mehrheits-/Tie-Break-/`None`-Tests; Legacy „Other"-Erwartung anpassen.
- `tests/test_taxonomy_bpm.py` — **Modify.** Energy-Test an `None`-Verhalten anpassen.
- `web/app.js` — **Modify.** `matches` → `matchesExcept(act, skip)` refaktorieren; `liveTypeValues`/`liveEnergyValues`/`liveHoerbarPossible` neu; `chipBtn` + `renderFilterChips` für Disabled-Chips.
- `web/styles.css` — **Modify.** `.chip:disabled`-Style.

---

## Block A — Sound-Taxonomie (Python, TDD)

### Task A1: Sound-basiertes Mapping + generische Tags + Aliase

**Files:**
- Modify: `fusion/taxonomy.py:7-62` (`GENRE_FAMILY`, `TAG_ALIASES`)
- Test: `tests/test_taxonomy_genres.py`

- [ ] **Step 1: Sicherstellen, dass `GENRE_FAMILY` nirgends sonst importiert wird**

Run: `rg -n "GENRE_FAMILY|_FAMILY_PRIORITY" fusion/ tests/`
Expected: Treffer nur in `fusion/taxonomy.py`. (Falls Tests darauf zugreifen, im jeweiligen Task mitziehen.)

- [ ] **Step 2: Failing test für das neue Familien-Set + Aliase schreiben**

Hänge an `tests/test_taxonomy_genres.py` an:
```python
from fusion.taxonomy import SOUND_FAMILY, GENERIC_TAGS


def test_sound_family_has_band_side_families():
    fams = set(SOUND_FAMILY.values())
    for expected in {"Punk/Rock", "Indie/Pop", "Metal/Hardcore",
                     "Jazz/Funk/Soul", "HipHop/Rap", "Folk/Songwriter", "Global/World"}:
        assert expected in fams
    # the conflated form-family is gone
    assert "Band/Live" not in fams


def test_generic_tags_are_not_a_family():
    assert "electronic" in GENERIC_TAGS
    assert "club" in GENERIC_TAGS
    assert "electronic" not in SOUND_FAMILY
```

- [ ] **Step 3: Test laufen lassen — muss fehlschlagen**

Run: `uv run pytest tests/test_taxonomy_genres.py -k "band_side or generic" -v`
Expected: FAIL (`ImportError: cannot import name 'SOUND_FAMILY'`).

- [ ] **Step 4: Mapping ersetzen**

Ersetze in `fusion/taxonomy.py` den Block `GENRE_FAMILY = {...}` (Zeilen 7-50) **und** `TAG_ALIASES = {...}` (Zeilen 53-62) vollständig durch:
```python
# Canonical SOUND genre -> sound family. Sound-only: presentation form (band vs
# dj) lives in act.type, never here. Grows via the unmapped-tag review list.
SOUND_FAMILY: dict[str, str] = {
    # --- Electronic ---
    "techno": "Techno", "dub techno": "Techno", "hypnotic techno": "Techno",
    "hard techno": "Techno", "minimal": "Techno", "minimal techno": "Techno",
    "acid": "Techno", "industrial techno": "Techno", "industrial": "Techno", "ebm": "Techno",
    "house": "House", "deep house": "House", "tech house": "House",
    "acid house": "House", "disco": "House",
    "drum and bass": "DnB/Breaks", "jungle": "DnB/Breaks", "breakbeat": "DnB/Breaks",
    "breakcore": "DnB/Breaks",
    "dub": "Dub/Reggae", "reggae": "Dub/Reggae", "dancehall": "Dub/Reggae",
    "roots": "Dub/Reggae", "steppers": "Dub/Reggae",
    "gqom": "Bass/Club", "grime": "Bass/Club", "dubstep": "Bass/Club",
    "bass": "Bass/Club", "trap": "Bass/Club", "bass music": "Bass/Club", "kuduro": "Bass/Club",
    "trance": "Trance/Psy", "psytrance": "Trance/Psy", "goa": "Trance/Psy",
    "ambient": "Ambient/Downtempo", "downtempo": "Ambient/Downtempo",
    "drone": "Ambient/Downtempo", "experimental": "Ambient/Downtempo",
    "electro": "Electro/IDM", "idm": "Electro/IDM", "electronica": "Electro/IDM",
    "modular synth": "Electro/IDM", "lo-fi": "Electro/IDM", "wave": "Electro/IDM",
    "synth pop": "Electro/IDM", "trip hop": "Electro/IDM",
    # --- Band / acoustic ---
    "punk": "Punk/Rock", "post-punk": "Punk/Rock", "punk rock": "Punk/Rock",
    "rock": "Punk/Rock", "garage": "Punk/Rock", "garage rock": "Punk/Rock",
    "garage punk": "Punk/Rock", "psychedelic": "Punk/Rock", "psychedelic rock": "Punk/Rock",
    "progressive rock": "Punk/Rock", "krautrock": "Punk/Rock", "post-rock": "Punk/Rock",
    "no wave": "Punk/Rock", "synth punk": "Punk/Rock",
    "indie": "Indie/Pop", "indie rock": "Indie/Pop", "indie pop": "Indie/Pop",
    "alternative": "Indie/Pop", "alternative rock": "Indie/Pop", "alternative pop": "Indie/Pop",
    "pop": "Indie/Pop", "shoegaze": "Indie/Pop", "dream pop": "Indie/Pop",
    "metal": "Metal/Hardcore", "hardcore": "Metal/Hardcore", "hardcore punk": "Metal/Hardcore",
    "noise": "Metal/Hardcore", "doom": "Metal/Hardcore", "crust": "Metal/Hardcore",
    "sludge": "Metal/Hardcore", "stoner": "Metal/Hardcore", "grindcore": "Metal/Hardcore",
    "jazz": "Jazz/Funk/Soul", "funk": "Jazz/Funk/Soul", "soul": "Jazz/Funk/Soul",
    "neo-soul": "Jazz/Funk/Soul", "afrobeat": "Jazz/Funk/Soul", "brass": "Jazz/Funk/Soul",
    "hip-hop": "HipHop/Rap", "rap": "HipHop/Rap",
    "folk": "Folk/Songwriter", "singer-songwriter": "Folk/Songwriter",
    "world": "Global/World",
}

# Recognised but too vague to vote for a family (still kept in genres_fine).
GENERIC_TAGS: set[str] = {"electronic", "club", "dance", "music", "live"}

# Some raw tags are aliases for a canonical genre above.
TAG_ALIASES: dict[str, str] = {
    "dub-techno": "dub techno", "drum n bass": "drum and bass", "d&b": "drum and bass",
    "dnb": "drum and bass", "psy": "psytrance", "psy-trance": "psytrance",
    "hip-hop/rap": "hip-hop", "hiphop": "hip-hop", "hip hop": "hip-hop",
    "indierock": "indie rock", "punkrock": "punk rock", "lofi": "lo-fi",
    "triphop": "trip hop", "synthpop": "synth pop", "r&b/soul": "soul", "r&b": "soul",
    "kuduros": "kuduro", "alt rock": "alternative rock",
}
```

- [ ] **Step 5: Test laufen lassen — grün**

Run: `uv run pytest tests/test_taxonomy_genres.py -k "band_side or generic" -v`
Expected: PASS. (Andere Tests in der Datei sind hier evtl. noch rot — werden in A2/A3 grün.)

- [ ] **Step 6: Commit**

```bash
git add fusion/taxonomy.py tests/test_taxonomy_genres.py
git commit -m "feat(taxonomy): sound-only family map (split Band/Live) + generic tags + aliases"
```

### Task A2: Mehrheits-Zuordnung `assign_family` + `normalize_tags`

**Files:**
- Modify: `fusion/taxonomy.py` (`_FAMILY_PRIORITY` entfernen, `assign_family` neu, `normalize_tags` ersetzen)
- Test: `tests/test_taxonomy_genres.py`

- [ ] **Step 1: Failing tests für Mehrheit/Tie-Break/None schreiben**

Hänge an `tests/test_taxonomy_genres.py` an:
```python
def test_majority_beats_single_electronic_tag():
    # Apéro: 2 band tags vs 1 electro tag -> Punk/Rock
    assert normalize_tags(["lo-fi", "punk", "rock"])["genre_family"] == "Punk/Rock"
    # Atom Atom: 3 punk-ish vs 1 wave -> Punk/Rock
    r = normalize_tags(["punk", "post-punk", "punk rock", "wave"])
    assert r["genre_family"] == "Punk/Rock"


def test_majority_bass_club():
    r = normalize_tags(["electronic", "gqom", "grime", "modular synth", "techno", "trap"])
    assert r["genre_family"] == "Bass/Club"  # 3 bass/club > techno 1, electro/idm 1


def test_hiphop_beats_house():
    r = normalize_tags(["club", "electronic", "hip hop", "hip-hop", "house", "rap"])
    assert r["genre_family"] == "HipHop/Rap"  # hip-hop(dedup)+rap=2 > house 1


def test_tie_breaks_toward_specific_family():
    # 1 jazz vs 1 experimental(Ambient) -> Jazz wins the tie (more specific)
    assert normalize_tags(["experimental", "jazz"])["genre_family"] == "Jazz/Funk/Soul"


def test_no_vote_returns_none():
    assert normalize_tags(["electronic"])["genre_family"] is None          # only generic
    assert normalize_tags(["berlin", "spoken word"])["genre_family"] is None  # only unmapped
    assert normalize_tags([])["genre_family"] is None
```

- [ ] **Step 2: Bestehenden Legacy-Test anpassen (No-Genre → None)**

Ersetze in `tests/test_taxonomy_genres.py` die Funktion `test_no_known_genres`:
```python
def test_no_known_genres():
    result = normalize_tags(["spoken word", "kampala"])
    assert result["genres_fine"] == []
    assert result["genre_family"] is None
    assert set(result["unmapped"]) == {"spoken word", "kampala"}
```

- [ ] **Step 3: Tests laufen lassen — müssen fehlschlagen**

Run: `uv run pytest tests/test_taxonomy_genres.py -v`
Expected: FAIL (alte Priorität liefert z.B. Electro/IDM statt Punk/Rock; `"Other"` statt `None`).

- [ ] **Step 4: Algorithmus implementieren**

Ersetze in `fusion/taxonomy.py` den Block `_FAMILY_PRIORITY = [...]` (Zeilen 64-69) **und** die gesamte Funktion `normalize_tags` (Zeilen 72-99) durch:
```python
from collections import Counter

# Tie-break when two families have equal votes: most specific/identifying first,
# broad/vague families (Indie/Pop, Electro/IDM, Ambient) last.
TIE_BREAK: list[str] = [
    "Techno", "House", "Trance/Psy", "DnB/Breaks", "Bass/Club", "Dub/Reggae",
    "HipHop/Rap", "Jazz/Funk/Soul", "Metal/Hardcore", "Punk/Rock",
    "Folk/Songwriter", "Global/World", "Indie/Pop", "Electro/IDM", "Ambient/Downtempo",
]


def assign_family(votes: Counter) -> str | None:
    """Family with the most votes; ties resolved by TIE_BREAK; None if no votes."""
    if not votes:
        return None
    top = max(votes.values())
    leaders = [fam for fam, n in votes.items() if n == top]
    if len(leaders) == 1:
        return leaders[0]
    for fam in TIE_BREAK:
        if fam in leaders:
            return fam
    return sorted(leaders)[0]


def normalize_tags(tags: list[str]) -> dict:
    """Map raw tags -> {genres_fine, genre_family, unmapped}.

    genres_fine: canonical genres + recognised generic tags (deduped, order kept).
    genre_family: family with the most non-generic votes (ties -> TIE_BREAK), else None.
    unmapped: raw tags not recognised at all -> review list to grow the taxonomy.
    """
    genres_fine: list[str] = []
    unmapped: list[str] = []
    seen: set[str] = set()
    votes: Counter = Counter()
    for raw in tags:
        canonical = TAG_ALIASES.get(raw, raw)
        if canonical in GENERIC_TAGS:
            if canonical not in seen:
                seen.add(canonical)
                genres_fine.append(canonical)
            continue
        family = SOUND_FAMILY.get(canonical)
        if family is None:
            unmapped.append(raw)
            continue
        if canonical not in seen:
            seen.add(canonical)
            genres_fine.append(canonical)
        votes[family] += 1
    return {"genres_fine": genres_fine, "genre_family": assign_family(votes), "unmapped": unmapped}
```

(Falls `from collections import Counter` schon oben in der Datei steht, den doppelten Import hier weglassen — `import re` ist aktuell der einzige Top-Import; füge `from collections import Counter` zu den Top-Imports und entferne es aus dem Block.)

- [ ] **Step 5: Tests laufen lassen — grün**

Run: `uv run pytest tests/test_taxonomy_genres.py -v`
Expected: PASS (alle, inkl. der bestehenden `test_maps_tags_to_canonical_genres_and_family` und `test_house_family`).

- [ ] **Step 6: Commit**

```bash
git add fusion/taxonomy.py tests/test_taxonomy_genres.py
git commit -m "feat(taxonomy): majority-vote family assignment with deterministic tie-break"
```

### Task A3: BPM/Energy für neue Familien + `None`-Energy

**Files:**
- Modify: `fusion/taxonomy.py` (`FAMILY_BPM`, `FAMILY_ENERGY`, `estimate_energy`)
- Test: `tests/test_taxonomy_bpm.py`

- [ ] **Step 1: Failing tests schreiben**

Hänge an `tests/test_taxonomy_bpm.py` an:
```python
from fusion.taxonomy import FAMILY_ENERGY, FAMILY_BPM, SOUND_FAMILY


def test_every_family_has_bpm_and_energy():
    for fam in set(SOUND_FAMILY.values()):
        assert fam in FAMILY_BPM, f"{fam} missing in FAMILY_BPM"
        assert fam in FAMILY_ENERGY, f"{fam} missing in FAMILY_ENERGY"


def test_band_families_have_no_bpm():
    for fam in ["Punk/Rock", "Jazz/Funk/Soul", "Folk/Songwriter"]:
        bpm = estimate_bpm(genre_family=fam, genres_fine=[], tags=[])
        assert bpm["value"] is None


def test_energy_none_for_unknown_family():
    assert estimate_energy(None) is None
```

- [ ] **Step 2: Bestehenden Energy-Test anpassen**

Ersetze in `tests/test_taxonomy_bpm.py` die Funktion `test_energy_levels`:
```python
def test_energy_levels():
    assert estimate_energy("Ambient/Downtempo") == "Deep"
    assert estimate_energy("Techno") == "Driving"
    assert estimate_energy("DnB/Breaks") == "Euphoric"
    assert estimate_energy("Punk/Rock") == "Driving"
```

- [ ] **Step 3: Tests laufen lassen — müssen fehlschlagen**

Run: `uv run pytest tests/test_taxonomy_bpm.py -v`
Expected: FAIL (neue Familien fehlen in den Tabellen; `estimate_energy(None)` gibt `"Warm"` statt `None`).

- [ ] **Step 4: Tabellen + `estimate_energy` ersetzen**

Ersetze in `fusion/taxonomy.py` die Blöcke `FAMILY_BPM = {...}`, `FAMILY_ENERGY = {...}` und die Funktion `estimate_energy` durch:
```python
# Genre-typical BPM per family: (value, low, high). 0 -> reported as None.
FAMILY_BPM: dict[str, tuple[int, int, int]] = {
    "Techno": (132, 125, 140), "House": (124, 118, 128), "Trance/Psy": (140, 134, 145),
    "DnB/Breaks": (172, 160, 176), "Bass/Club": (140, 130, 150),
    "Dub/Reggae": (75, 60, 90), "Electro/IDM": (128, 118, 140),
    "Ambient/Downtempo": (0, 0, 0),
    "Punk/Rock": (0, 0, 0), "Indie/Pop": (0, 0, 0), "Metal/Hardcore": (0, 0, 0),
    "Jazz/Funk/Soul": (0, 0, 0), "HipHop/Rap": (90, 80, 100),
    "Folk/Songwriter": (0, 0, 0), "Global/World": (0, 0, 0),
}

FAMILY_ENERGY: dict[str, str] = {
    "Techno": "Driving", "House": "Driving", "Trance/Psy": "Euphoric",
    "DnB/Breaks": "Euphoric", "Bass/Club": "Euphoric", "Dub/Reggae": "Warm",
    "Electro/IDM": "Warm", "Ambient/Downtempo": "Deep",
    "Punk/Rock": "Driving", "Indie/Pop": "Warm", "Metal/Hardcore": "Euphoric",
    "Jazz/Funk/Soul": "Warm", "HipHop/Rap": "Warm",
    "Folk/Songwriter": "Deep", "Global/World": "Warm",
}


def estimate_energy(genre_family: str | None) -> str | None:
    return FAMILY_ENERGY.get(genre_family)
```

- [ ] **Step 5: Volle Test-Suite grün**

Run: `uv run pytest -q`
Expected: PASS (alle). Falls `tests/test_enrich.py` eine alte Familie/`"Other"` erwartet, dort auf das neue Verhalten anpassen (Familie aus den Test-Tags ableiten bzw. `None`).

- [ ] **Step 6: Commit**

```bash
git add fusion/taxonomy.py tests/test_taxonomy_bpm.py
git commit -m "feat(taxonomy): BPM/energy tables for sound families; None energy when no family"
```

---

## Block B — Daten neu bauen + Treemap-Check

### Task B1: data.json neu erzeugen und Trennschärfe verifizieren

**Files:** keine (Datengetrieben; nutzt vorhandene Bandcamp-/Programm-Caches, kein Netz nötig).

- [ ] **Step 1: Pipeline neu laufen lassen**

Run: `uv run python -m fusion.cli`
Expected: Ausgabe `... acts (... music) | enriched ... | with_genre ... -> web/data.json` ohne Fehler.

- [ ] **Step 2: Familienverteilung prüfen — kein Sammeltopf, kein „Band/Live"/„Other"**

Run:
```bash
python -c "import json;from collections import Counter;d=json.load(open('web/data.json',encoding='utf-8'));c=Counter(a['genre_family'] for a in d['acts'] if a.get('genre_family'));[print(f'{v:4d}  {k}') for k,v in c.most_common()]"
```
Expected: Mehrere Band-seitige Familien (Punk/Rock, Indie/Pop, Jazz/Funk/Soul, …) statt eines „Band/Live"-Blocks; **kein** `Band/Live`, **kein** `Other`, **kein** `Electronic`; größter Block deutlich kleiner als zuvor (< ~30 % der angereicherten Acts).

- [ ] **Step 3: Konkrete Fehlzuordnungen gegenprüfen**

Run:
```bash
python -c "import json;d=json.load(open('web/data.json',encoding='utf-8'));m={a['name']:a.get('genre_family') for a in d['acts']};print('Apéro/Apero:',[ (n,f) for n,f in m.items() if n.lower().startswith('ap')]);print('Atom Atom:',m.get('Atom Atom'));print('Afrorack:',m.get('Afrorack'))"
```
Expected: Apéro → `Punk/Rock`; Atom Atom → `Punk/Rock`; Afrorack → `Bass/Club`.

- [ ] **Step 4: Keine Code-Änderung — nur festhalten**

Wenn die Verteilung passt, weiter zu Block C. (Falls eine Familie unsinnig dominiert, Mapping in A1 nachschärfen und B1 wiederholen.) `web/data.json` ist gitignored → kein Commit.

---

## Block C — Filter-Kaskade (JS)

### Task C1: `matchesExcept` + Live-Options-Helfer

**Files:**
- Modify: `web/app.js:498-516` (`matches` → `matchesExcept`)

- [ ] **Step 1: `matches` durch `matchesExcept` ersetzen**

Ersetze in `web/app.js` die gesamte Funktion `matches` (Zeilen 498-516) durch:
```js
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
```

- [ ] **Step 2: Syntax-Check**

Run: `node --check web/app.js`
Expected: kein Output, Exit 0 (Syntax OK). `renderActs` nutzt weiterhin `ALL.filter(matches)` — unverändert lauffähig.

- [ ] **Step 3: Commit**

```bash
git add web/app.js
git commit -m "refactor(filters): matchesExcept + live-option helpers for cascading filters"
```

### Task C2: Tote Chips ausgrauen in `renderFilterChips`

**Files:**
- Modify: `web/app.js:434-455` (`chipBtn`, `renderFilterChips`)
- Modify: `web/styles.css` (`.chip:disabled`)

- [ ] **Step 1: `chipBtn` um `disabled` erweitern**

Ersetze in `web/app.js` die Funktion `chipBtn` (Zeilen 434-437) durch:
```js
function chipBtn(label, active, onClick, disabled = false) {
  const c = el("button", "chip" + (active ? " active" : ""), label);
  c.type = "button";
  if (disabled && !active) {
    c.disabled = true;
    c.setAttribute("aria-disabled", "true");
  } else {
    c.onclick = onClick;
  }
  return c;
}
```

- [ ] **Step 2: `renderFilterChips` Disabled-Logik geben**

Ersetze in `web/app.js` die Funktion `renderFilterChips` (Zeilen 438-455) durch:
```js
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
```

- [ ] **Step 3: CSS für deaktivierte Chips**

Füge am Ende von `web/styles.css` hinzu:
```css
.chip:disabled { opacity: 0.38; cursor: not-allowed; pointer-events: none; }
```

- [ ] **Step 4: Syntax-Check**

Run: `node --check web/app.js`
Expected: Exit 0.

- [ ] **Step 5: Commit**

```bash
git add web/app.js web/styles.css
git commit -m "feat(filters): grey out filter options that would yield zero results"
```

### Task C3: Manuelle Verifikation

**Files:** keine.

- [ ] **Step 1: Server starten und öffnen**

Run: `python -m http.server 8000 --bind 127.0.0.1 -d web` (separat), dann `http://localhost:8000/` öffnen (Hard-Refresh `Strg+Shift+R` wegen Service-Worker-Cache).

- [ ] **Step 2: Treemap-Trennschärfe**

Übersicht-Tab: Die Genre-Landschaft zeigt mehrere klar getrennte Sound-Familien (Punk/Rock, Indie/Pop, Techno, Jazz/Funk/Soul, …) — **kein** „Band/Live"-Mega-Block. Klick auf eine Familie zoomt in Sub-Genres; Klick auf ein Sub-Genre filtert die Acts.

- [ ] **Step 3: Kaskade / Ausgrauen**

Acts-Tab: Filter öffnen, Typ = „Live Act" wählen. Erwartung: Energy-/Hörbar-Chips, die in dieser Teilmenge keine Treffer hätten, sind **ausgegraut und nicht klickbar**; bereits gewählte Chips bleiben aktiv und abwählbar. Wähle eine Energy → Treffermenge schrumpft, weitere tote Optionen grauen aus. Keine Kombination führt mehr in eine 0-Treffer-Sackgasse (außer man wählt sie als bereits aktiven Wert ab).

- [ ] **Step 4: Kein Commit nötig** (reine Verifikation).

---

## Self-Review (vom Plan-Autor ausgefüllt)

**Spec-Abdeckung:**
- Sound-only Familien + „Band/Live" weg → A1 ✓
- Tag-Mehrheit + generische Tags zählen nicht + Tie-Break + None → A2 ✓
- BPM/Energy für neue Familien, None-Energy → A3 ✓
- Treemap nur Musik, trennscharf (datengetrieben) → B1 ✓
- Filter-Kaskade mit Ausgrauen (Typ/Energy/Hörbar; Sort voll aktiv) → C1/C2 ✓
- Manuelle JS-Verifikation → C3 ✓

**Platzhalter-Scan:** Voller Code in jedem Code-Schritt; vollständiges Mapping/Algorithmus/Helfer; keine TBD/TODO. ✓

**Typ-/Namens-Konsistenz:** `SOUND_FAMILY`, `GENERIC_TAGS`, `TIE_BREAK`, `assign_family`, `normalize_tags`, `estimate_energy(None)`, JS `matchesExcept(act, skip)`, `matches`, `liveTypeValues`/`liveEnergyValues`/`liveHoerbarPossible`, `chipBtn(…, disabled)` — über Tasks konsistent. ✓

**Anmerkung:** `web/data.json` bleibt gitignored (B1 baut nur lokal). Energy-Werte bestehender Acts ändern sich (neue Familien) — erwartetes Verhalten, kein Bruch.
