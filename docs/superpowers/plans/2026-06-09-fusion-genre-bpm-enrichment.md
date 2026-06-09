# Fusion Genre + BPM Enrichment (Backend) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reichere jeden Musik-Act mit einem Bandcamp-Link um **feines Genre + Genre-Familie**, ein **genre-typisch geschätztes BPM** und eine **Energie-Stufe** an, und schreibe das in `web/data.json` — plus eine Review-Liste unmapped Tags zum Wachsen der Taxonomie.

**Architecture:** Neue Pipeline-Stufe „Anreicherung" zwischen Parse und Build. `bandcamp` holt (via `curl_cffi` Chrome-TLS-Impersonation, pro Act gecached, rate-limited) die Bandcamp-Seite und extrahiert Tags aus dem `ld+json`-`keywords`-Array. `taxonomy` normalisiert Tags → kanonische Genres + Familie und leitet BPM/Energie genre-typisch ab. `enrich` verbindet das pro Act (mit injizierbarem Fetcher für Tests). Reines Backend — **kein Frontend in diesem Plan**.

**Tech Stack:** Python 3.12, `uv`, `curl_cffi` (TLS-Impersonation gegen Bandcamps Fastly-403), `pytest`. Baut auf der bestehenden Pipeline auf (`fusion/models.py`, `fusion/parse.py`, `fusion/fetch.py`, `fusion/build.py`, `fusion/cli.py`).

**Scope:** Dies ist **Plan 2** (Spec Stufe 2, `docs/superpowers/specs/2026-06-09-fusion-sonic-companion-design.md`). **In Scope:** Bandcamp-Genre-Harvest, Taxonomie (Tag→Genre→Familie), BPM-/Energie-Schätzung, Integration in Pipeline + `data.json`, Unmapped-Tag-Review-Liste. **NICHT in Scope (später):** Frontend/Sonic-Profile-Karten (Frontend kommt separat), `similar`-Graph (Plan 2b), Spotify-Quelle (Plan 2b), SoundCloud (verworfen für v1), `mood`.

**Verifizierte Realität (2026-06-09):**
- Bandcamp blockt normales curl/headers mit **403** (Fastly/Varnish, TLS-Fingerprint). `curl_cffi` mit `impersonate="chrome"` liefert **200** und die volle Seite.
- Tags stehen sauber im `ld+json`: `"keywords":["Electronic","gqom","grime","modular synth","techno","trap","Kampala"]` (der letzte Eintrag ist oft ein **Ort**, kein Genre). Zusätzlich als `<a class="tag" href="https://bandcamp.com/discover/<tag>?…">tagname</a>`.
- Acts mit Bandcamp-Link: ~127 von 361 (~127 der 243 Musik-Acts). Acts ohne Bandcamp behalten kein Genre.

---

### Task 1: `curl_cffi`-Dependency + Bandcamp-Fetch mit Cache

**Files:**
- Modify: `pyproject.toml`
- Create: `fusion/bandcamp.py`
- Test: `tests/test_bandcamp_fetch.py`

- [ ] **Step 1: Dependency hinzufügen**

Run: `uv add curl_cffi`
Expected: fügt `curl_cffi` zu `pyproject.toml` + `uv.lock` hinzu, installiert es.

- [ ] **Step 2: Failing Test schreiben** (Cache-Hit, kein Netz) — `tests/test_bandcamp_fetch.py`
```python
from pathlib import Path

from fusion.bandcamp import fetch_bandcamp


def test_fetch_bandcamp_uses_cache_without_network(tmp_path: Path):
    cache_dir = tmp_path / "bc"
    cache_dir.mkdir()
    (cache_dir / "afrorack.html").write_text("<html>cached</html>", encoding="utf-8")
    html = fetch_bandcamp(
        "afrorack",
        "https://example.invalid/",
        cache_dir=cache_dir,
        force=False,
    )
    assert html == "<html>cached</html>"


def test_fetch_bandcamp_returns_none_for_blank_url(tmp_path: Path):
    assert fetch_bandcamp("x", "", cache_dir=tmp_path, force=False) is None
```

- [ ] **Step 3: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_bandcamp_fetch.py -v`
Expected: FAIL `ModuleNotFoundError: No module named 'fusion.bandcamp'`

- [ ] **Step 4: `fusion/bandcamp.py` erstellen**
```python
from __future__ import annotations

import time
from pathlib import Path

from curl_cffi import requests

DEFAULT_CACHE_DIR = Path(__file__).resolve().parent.parent / "cache" / "bandcamp"
RATE_LIMIT_SECONDS = 1.2


def fetch_bandcamp(
    slug: str,
    url: str,
    cache_dir: Path = DEFAULT_CACHE_DIR,
    force: bool = False,
) -> str | None:
    """Return the Bandcamp page HTML for an act, cached per slug.

    Uses curl_cffi with Chrome TLS impersonation (Bandcamp's Fastly layer 403s
    plain clients). Reads cache unless force=True. Returns None if the url is
    blank or the fetch fails (act simply gets no genre). Rate-limited on live
    fetches.
    """
    if not url:
        return None
    cache_dir = Path(cache_dir)
    cache_path = cache_dir / f"{slug}.html"
    if cache_path.exists() and not force:
        return cache_path.read_text(encoding="utf-8")
    try:
        response = requests.get(url, impersonate="chrome", timeout=30)
        if response.status_code != 200:
            return None
        html = response.text
    except Exception:
        return None
    cache_dir.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(html, encoding="utf-8")
    time.sleep(RATE_LIMIT_SECONDS)
    return html
```

- [ ] **Step 5: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_bandcamp_fetch.py -v` → 2 passed. Dann `uv run pytest -q` → alles grün.

- [ ] **Step 6: Echten Fetch manuell verifizieren** (braucht Internet)

Run:
```
uv run python -c "from fusion.bandcamp import fetch_bandcamp; h=fetch_bandcamp('afrorack','https://hakunakulala.bandcamp.com/album/the-afrorack',force=True); print(h is not None, len(h) if h else 0, 'keywords' in (h or ''))"
```
Expected: `True <großezahl> True`. (Legt `cache/bandcamp/afrorack.html` an; gitignored unter `cache/`.)

- [ ] **Step 7: Commit**
```
git add pyproject.toml uv.lock fusion/bandcamp.py tests/test_bandcamp_fetch.py
git commit -m "feat: bandcamp fetch via curl_cffi TLS impersonation, per-act cache

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 2: Tag-Extraktion aus Bandcamp-HTML

**Files:**
- Modify: `fusion/bandcamp.py`
- Create: `tests/fixtures/bandcamp_sample.html`
- Test: `tests/test_bandcamp_tags.py`

- [ ] **Step 1: Fixture `tests/fixtures/bandcamp_sample.html`** (spiegelt echtes Markup)
```html
<!doctype html><html><head>
<script type="application/ld+json">
{"@type":"MusicAlbum","keywords":["Electronic","gqom","grime","modular synth","techno","trap","Kampala"]}
</script>
</head><body>
  <h3 class="tags-label">tags</h3>
  <div class="tralbum-tags">
    <a class="tag" href="https://bandcamp.com/discover/electronic?from=tralbum&artist=1">electronic</a>
    <a class="tag" href="https://bandcamp.com/discover/techno?from=tralbum&artist=1">techno</a>
    <a class="tag" href="https://bandcamp.com/discover/modular-synth?from=tralbum&artist=1">modular synth</a>
  </div>
</body></html>
```

- [ ] **Step 2: Failing Test `tests/test_bandcamp_tags.py`**
```python
from pathlib import Path

from fusion.bandcamp import extract_tags

FIXTURE = Path(__file__).parent / "fixtures" / "bandcamp_sample.html"


def test_extract_tags_from_ld_json_keywords():
    html = FIXTURE.read_text(encoding="utf-8")
    tags = extract_tags(html)
    # lowercased, order preserved, deduped
    assert tags == ["electronic", "gqom", "grime", "modular synth", "techno", "trap", "kampala"]


def test_extract_tags_empty_when_no_keywords():
    assert extract_tags("<html><body>no tags</body></html>") == []
```

- [ ] **Step 3: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_bandcamp_tags.py -v`
Expected: FAIL `ImportError: cannot import name 'extract_tags'`

- [ ] **Step 4: `extract_tags` an `fusion/bandcamp.py` anhängen**
```python
import json
import re

_KEYWORDS_RE = re.compile(r'"keywords"\s*:\s*(\[[^\]]*\])')


def extract_tags(html: str) -> list[str]:
    """Extract genre tags from a Bandcamp page's ld+json `keywords` array.

    Returns lowercased tags in page order, deduped. Empty if none found.
    (The last keyword is often a location, not a genre; the taxonomy step
    decides what is a real genre — here we just return the raw tags.)
    """
    match = _KEYWORDS_RE.search(html)
    if not match:
        return []
    try:
        raw = json.loads(match.group(1))
    except json.JSONDecodeError:
        return []
    seen: dict[str, None] = {}
    for tag in raw:
        if isinstance(tag, str) and tag.strip():
            seen.setdefault(tag.strip().lower(), None)
    return list(seen)
```

- [ ] **Step 5: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_bandcamp_tags.py -v` → 2 passed. Dann `uv run pytest -q` → grün.

- [ ] **Step 6: Commit**
```
git add fusion/bandcamp.py tests/fixtures/bandcamp_sample.html tests/test_bandcamp_tags.py
git commit -m "feat: extract_tags parses Bandcamp ld+json keywords

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 3: Taxonomie — Tags → kanonische Genres + Familie

**Files:**
- Create: `fusion/taxonomy.py`
- Test: `tests/test_taxonomy_genres.py`

- [ ] **Step 1: Failing Test `tests/test_taxonomy_genres.py`**
```python
from fusion.taxonomy import normalize_tags


def test_maps_tags_to_canonical_genres_and_family():
    result = normalize_tags(["electronic", "techno", "dub techno", "kampala"])
    assert "techno" in result["genres_fine"]
    assert "dub techno" in result["genres_fine"]
    assert result["genre_family"] == "Techno"
    # unknown / location tags are not genres, but are reported for review
    assert "kampala" in result["unmapped"]


def test_house_family():
    result = normalize_tags(["deep house", "house"])
    assert result["genre_family"] == "House"
    assert "house" in result["genres_fine"]


def test_no_known_genres():
    result = normalize_tags(["spoken word", "kampala"])
    assert result["genres_fine"] == []
    assert result["genre_family"] == "Other"
    assert set(result["unmapped"]) == {"spoken word", "kampala"}
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_taxonomy_genres.py -v`
Expected: FAIL `ModuleNotFoundError: No module named 'fusion.taxonomy'`

- [ ] **Step 3: `fusion/taxonomy.py` erstellen** (Seed-Taxonomie; wächst über die Review-Liste)
```python
from __future__ import annotations

# Canonical genre -> family. Seed set covering common electronic + band genres
# present in the Fusion lineup. Grows over time via the unmapped-tag review list.
GENRE_FAMILY: dict[str, str] = {
    # Techno
    "techno": "Techno", "dub techno": "Techno", "hypnotic techno": "Techno",
    "hard techno": "Techno", "minimal": "Techno", "minimal techno": "Techno",
    "acid": "Techno", "industrial techno": "Techno",
    # House
    "house": "House", "deep house": "House", "tech house": "House",
    "acid house": "House", "disco": "House",
    # Drum & Bass / Breaks
    "drum and bass": "DnB/Breaks", "drum & bass": "DnB/Breaks", "dnb": "DnB/Breaks",
    "jungle": "DnB/Breaks", "breakbeat": "DnB/Breaks", "breakcore": "DnB/Breaks",
    # Dub / Reggae
    "dub": "Dub/Reggae", "reggae": "Dub/Reggae", "dancehall": "Dub/Reggae",
    "roots": "Dub/Reggae",
    # Bass / Global club
    "gqom": "Bass/Club", "grime": "Bass/Club", "dubstep": "Bass/Club",
    "bass": "Bass/Club", "trap": "Bass/Club",
    # Trance / Psy
    "trance": "Trance/Psy", "psytrance": "Trance/Psy", "goa": "Trance/Psy",
    # Ambient / Downtempo
    "ambient": "Ambient/Downtempo", "downtempo": "Ambient/Downtempo",
    "drone": "Ambient/Downtempo", "experimental": "Ambient/Downtempo",
    # Electro / IDM
    "electro": "Electro/IDM", "idm": "Electro/IDM", "electronica": "Electro/IDM",
    "modular synth": "Electro/IDM",
    # Band / live
    "punk": "Band/Live", "rock": "Band/Live", "post-punk": "Band/Live",
    "jazz": "Band/Live", "funk": "Band/Live", "afrobeat": "Band/Live",
    "indie": "Band/Live", "pop": "Band/Live", "garage rock": "Band/Live",
    # Generic electronic — keep but low priority for family choice
    "electronic": "Electronic",
}

# Some raw tags are aliases for a canonical genre.
TAG_ALIASES: dict[str, str] = {
    "dub-techno": "dub techno",
    "drum n bass": "drum and bass",
    "d&b": "drum and bass",
    "psy": "psytrance",
    "psy-trance": "psytrance",
}

# Family priority when an act has tags from several families: the most specific
# / most informative wins over the generic "Electronic".
_FAMILY_PRIORITY = [
    "Techno", "House", "DnB/Breaks", "Dub/Reggae", "Bass/Club", "Trance/Psy",
    "Ambient/Downtempo", "Electro/IDM", "Band/Live", "Electronic",
]


def normalize_tags(tags: list[str]) -> dict:
    """Map raw tags -> {genres_fine, genre_family, unmapped}.

    genres_fine: canonical genres recognised in the seed (deduped, order kept).
    genre_family: the highest-priority family among matched genres, else "Other".
    unmapped: raw tags not recognised as a genre (locations, niche styles) — fed
    into the review list to grow the taxonomy.
    """
    genres_fine: list[str] = []
    families: set[str] = set()
    unmapped: list[str] = []
    seen: set[str] = set()
    for raw in tags:
        canonical = TAG_ALIASES.get(raw, raw)
        family = GENRE_FAMILY.get(canonical)
        if family is None:
            unmapped.append(raw)
            continue
        if canonical not in seen:
            seen.add(canonical)
            genres_fine.append(canonical)
        families.add(family)
    genre_family = "Other"
    for fam in _FAMILY_PRIORITY:
        if fam in families:
            genre_family = fam
            break
    return {"genres_fine": genres_fine, "genre_family": genre_family, "unmapped": unmapped}
```

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_taxonomy_genres.py -v` → 3 passed. Dann `uv run pytest -q` → grün.

- [ ] **Step 5: Commit**
```
git add fusion/taxonomy.py tests/test_taxonomy_genres.py
git commit -m "feat: taxonomy normalize_tags (seed genre->family map + aliases)

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 4: BPM- + Energie-Schätzung (genre-typisch)

**Files:**
- Modify: `fusion/taxonomy.py`
- Test: `tests/test_taxonomy_bpm.py`

- [ ] **Step 1: Failing Test `tests/test_taxonomy_bpm.py`**
```python
from fusion.taxonomy import estimate_bpm, estimate_energy


def test_bpm_from_family():
    bpm = estimate_bpm(genre_family="Techno", genres_fine=["techno"], tags=["techno"])
    assert bpm["value"] == 132
    assert bpm["range"] == [125, 140]
    assert bpm["source"] == "genre"
    assert bpm["confidence"] == "mid"


def test_bpm_from_explicit_tag_overrides_genre():
    bpm = estimate_bpm(genre_family="Techno", genres_fine=["techno"], tags=["128 bpm", "techno"])
    assert bpm["value"] == 128
    assert bpm["source"] == "tag"
    assert bpm["confidence"] == "high"


def test_bpm_none_for_unknown_family():
    bpm = estimate_bpm(genre_family="Other", genres_fine=[], tags=["spoken word"])
    assert bpm["value"] is None
    assert bpm["source"] == "none"


def test_energy_levels():
    assert estimate_energy("Ambient/Downtempo") == "ruhig"
    assert estimate_energy("Techno") == "treibend"
    assert estimate_energy("DnB/Breaks") == "ekstatisch"
    assert estimate_energy("Other") == "mittel"
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_taxonomy_bpm.py -v`
Expected: FAIL `ImportError: cannot import name 'estimate_bpm'`

- [ ] **Step 3: An `fusion/taxonomy.py` anhängen**
```python
import re

# Genre-typical BPM per family: (value, low, high). Ambient has no meaningful BPM.
FAMILY_BPM: dict[str, tuple[int, int, int]] = {
    "Techno": (132, 125, 140),
    "House": (124, 118, 128),
    "DnB/Breaks": (172, 160, 176),
    "Dub/Reggae": (75, 60, 90),
    "Bass/Club": (140, 130, 150),
    "Trance/Psy": (140, 134, 145),
    "Ambient/Downtempo": (0, 0, 0),  # sentinel -> reported as None
    "Electro/IDM": (128, 118, 140),
    "Band/Live": (0, 0, 0),
    "Electronic": (124, 110, 140),
}

FAMILY_ENERGY: dict[str, str] = {
    "Techno": "treibend",
    "House": "treibend",
    "DnB/Breaks": "ekstatisch",
    "Dub/Reggae": "mittel",
    "Bass/Club": "ekstatisch",
    "Trance/Psy": "ekstatisch",
    "Ambient/Downtempo": "ruhig",
    "Electro/IDM": "mittel",
    "Band/Live": "mittel",
    "Electronic": "mittel",
}

_BPM_TAG_RE = re.compile(r"\b(\d{2,3})\s*bpm\b")


def estimate_bpm(genre_family: str, genres_fine: list[str], tags: list[str]) -> dict:
    """Estimate BPM. An explicit '<n> bpm' tag wins (source=tag, high);
    otherwise a genre-typical value from the family (source=genre, mid);
    families without meaningful tempo (Ambient, Band/Live, Other) -> None.
    """
    for tag in tags:
        m = _BPM_TAG_RE.search(tag)
        if m:
            value = int(m.group(1))
            return {"value": value, "range": [value, value], "confidence": "high", "source": "tag"}
    band = FAMILY_BPM.get(genre_family)
    if not band or band[0] == 0:
        return {"value": None, "range": None, "confidence": "low", "source": "none"}
    value, lo, hi = band
    return {"value": value, "range": [lo, hi], "confidence": "mid", "source": "genre"}


def estimate_energy(genre_family: str) -> str:
    return FAMILY_ENERGY.get(genre_family, "mittel")
```

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_taxonomy_bpm.py -v` → 4 passed. Dann `uv run pytest -q` → grün.

- [ ] **Step 5: Commit**
```
git add fusion/taxonomy.py tests/test_taxonomy_bpm.py
git commit -m "feat: genre-typical BPM + energy estimation (tag bpm overrides)

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 5: `Act`-Modell um Klang-Felder erweitern

**Files:**
- Modify: `fusion/models.py`
- Modify: `tests/test_models.py`

- [ ] **Step 1: Test anpassen — `tests/test_models.py`**

Ersetze den Inhalt von `tests/test_models.py` durch:
```python
from fusion.models import Act, MUSIC_TYPES


def test_music_types_contains_core_music_labels():
    assert {"Band", "Live Act", "DJ"} <= MUSIC_TYPES


def test_act_defaults_for_enrichment_fields():
    act = Act(name="X", slug="x", type="Band", is_music=True)
    assert act.genres_fine == []
    assert act.genre_family is None
    assert act.bpm is None
    assert act.energy is None


def test_act_to_dict_roundtrip_with_enrichment():
    act = Act(
        name="Abgrund",
        slug="abgrund",
        type="Band",
        is_music=True,
        links={"bandcamp": "https://abgrund.bandcamp.com/"},
        genres_fine=["dub techno", "techno"],
        genre_family="Techno",
        bpm={"value": 132, "range": [125, 140], "confidence": "mid", "source": "genre"},
        energy="treibend",
    )
    d = act.to_dict()
    assert d == {
        "name": "Abgrund",
        "slug": "abgrund",
        "type": "Band",
        "is_music": True,
        "links": {"bandcamp": "https://abgrund.bandcamp.com/"},
        "genres_fine": ["dub techno", "techno"],
        "genre_family": "Techno",
        "bpm": {"value": 132, "range": [125, 140], "confidence": "mid", "source": "genre"},
        "energy": "treibend",
    }
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_models.py -v`
Expected: FAIL (TypeError unexpected keyword / AssertionError — new fields not on Act yet)

- [ ] **Step 3: `fusion/models.py` erweitern**

Ersetze die `Act`-Klasse durch:
```python
@dataclass
class Act:
    name: str
    slug: str
    type: str
    is_music: bool
    links: dict[str, str] = field(default_factory=dict)
    genres_fine: list[str] = field(default_factory=list)
    genre_family: str | None = None
    bpm: dict | None = None
    energy: str | None = None

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "slug": self.slug,
            "type": self.type,
            "is_music": self.is_music,
            "links": self.links,
            "genres_fine": self.genres_fine,
            "genre_family": self.genre_family,
            "bpm": self.bpm,
            "energy": self.energy,
        }
```
(Keep the existing `from __future__ import annotations`, `dataclass`/`field` import, and `MUSIC_TYPES` unchanged.)

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_models.py -v` → 3 passed.
Then full suite `uv run pytest -q` — all green (existing `parse`/`build` tests still pass; they construct Act positionally with the original 5 args, which still works).

- [ ] **Step 5: Commit**
```
git add fusion/models.py tests/test_models.py
git commit -m "feat: extend Act with genres_fine/genre_family/bpm/energy

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 6: `enrich_acts` — Acts mit Genre/BPM/Energie anreichern

**Files:**
- Create: `fusion/enrich.py`
- Test: `tests/test_enrich.py`

- [ ] **Step 1: Failing Test `tests/test_enrich.py`** (injizierter Fake-Fetcher, kein Netz)
```python
from fusion.enrich import enrich_acts
from fusion.models import Act

AFRORACK_HTML = (
    '<html><head><script type="application/ld+json">'
    '{"keywords":["Electronic","techno","dub techno","Kampala"]}'
    "</script></head><body></body></html>"
)


def _fake_fetcher(slug, url, **kwargs):
    if slug == "afrorack":
        return AFRORACK_HTML
    return None  # act with no bandcamp / failed fetch


def test_enrich_sets_genre_bpm_energy():
    acts = [
        Act("Afrorack", "afrorack", "Live Act", True,
            {"bandcamp": "https://hakunakulala.bandcamp.com/album/the-afrorack"}),
        Act("No Links", "no-links", "Band", True, {}),
    ]
    review = enrich_acts(acts, fetcher=_fake_fetcher)

    afro = acts[0]
    assert "techno" in afro.genres_fine
    assert afro.genre_family == "Techno"
    assert afro.bpm["source"] == "genre"
    assert afro.energy == "treibend"

    # act without bandcamp link is left unenriched
    assert acts[1].genres_fine == []
    assert acts[1].genre_family is None
    assert acts[1].bpm is None

    # unmapped tags surfaced for taxonomy review
    assert "kampala" in review["unmapped_tag_counts"]


def test_enrich_skips_non_music_and_linkless():
    acts = [Act("Talk Show", "talk-show", "Talk", False, {"bandcamp": "https://x"})]
    enrich_acts(acts, fetcher=_fake_fetcher)
    # non-music acts are not enriched even if they have a bandcamp link
    assert acts[0].genres_fine == []
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_enrich.py -v`
Expected: FAIL `ModuleNotFoundError: No module named 'fusion.enrich'`

- [ ] **Step 3: `fusion/enrich.py` erstellen**
```python
from __future__ import annotations

from collections import Counter
from typing import Callable

from fusion.bandcamp import extract_tags, fetch_bandcamp
from fusion.models import Act
from fusion.taxonomy import estimate_bpm, estimate_energy, normalize_tags

Fetcher = Callable[..., "str | None"]


def enrich_acts(acts: list[Act], fetcher: Fetcher = fetch_bandcamp) -> dict:
    """Enrich music acts that have a Bandcamp link with genre/bpm/energy.

    Mutates each eligible Act in place. Returns a review summary:
    {enriched: int, unmapped_tag_counts: {tag: count}} so the caller can write a
    review list to grow the taxonomy. `fetcher(slug, url) -> html|None` is
    injectable for testing.
    """
    unmapped: Counter[str] = Counter()
    enriched = 0
    for act in acts:
        if not act.is_music:
            continue
        url = act.links.get("bandcamp")
        if not url:
            continue
        html = fetcher(act.slug, url)
        if not html:
            continue
        tags = extract_tags(html)
        if not tags:
            continue
        norm = normalize_tags(tags)
        act.genres_fine = norm["genres_fine"]
        act.genre_family = norm["genre_family"]
        act.bpm = estimate_bpm(norm["genre_family"], norm["genres_fine"], tags)
        act.energy = estimate_energy(norm["genre_family"])
        unmapped.update(norm["unmapped"])
        enriched += 1
    return {"enriched": enriched, "unmapped_tag_counts": dict(unmapped)}
```

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_enrich.py -v` → 2 passed. Dann `uv run pytest -q` → grün.

- [ ] **Step 5: Commit**
```
git add fusion/enrich.py tests/test_enrich.py
git commit -m "feat: enrich_acts adds genre/bpm/energy from Bandcamp tags

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 7: Pipeline-Integration + echter Harvest-Lauf + Review-Liste

**Files:**
- Modify: `fusion/build.py`
- Modify: `fusion/cli.py`
- Test: `tests/test_build.py`

- [ ] **Step 1: Failing Test — Genre-Aggregat in `build_dataset`** (an `tests/test_build.py` anhängen)
```python
def test_build_dataset_genre_counts():
    from fusion.build import build_dataset
    from fusion.models import Act

    acts = [
        Act("A", "a", "Live Act", True, {}, genres_fine=["techno"], genre_family="Techno"),
        Act("B", "b", "Live Act", True, {}, genres_fine=["house"], genre_family="House"),
        Act("C", "c", "Band", True, {}, genres_fine=["techno"], genre_family="Techno"),
    ]
    data = build_dataset(acts)
    assert data["counts"]["by_family"]["Techno"] == 2
    assert data["counts"]["by_family"]["House"] == 1
    assert data["counts"]["with_genre"] == 3
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_build.py::test_build_dataset_genre_counts -v`
Expected: FAIL (KeyError `by_family` / `with_genre`)

- [ ] **Step 3: `build_dataset` in `fusion/build.py` erweitern**

Ersetze die `counts`-Konstruktion in `build_dataset` so, dass sie zusätzlich Genre-Aggregate enthält. Die Funktion lautet danach vollständig:
```python
def build_dataset(acts: list[Act]) -> dict:
    by_type = Counter(a.type for a in acts)
    by_family = Counter(a.genre_family for a in acts if a.genre_family)
    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "counts": {
            "total": len(acts),
            "music": sum(1 for a in acts if a.is_music),
            "by_type": dict(by_type),
            "by_family": dict(by_family),
            "with_genre": sum(1 for a in acts if a.genres_fine),
        },
        "acts": [a.to_dict() for a in acts],
    }
```
(Imports `Counter`, `datetime`, `Act` are already present from Plan 1.)

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_build.py -v` → all pass. Dann `uv run pytest -q` → grün.

- [ ] **Step 5: `fusion/cli.py` — Enrichment + Review-Liste einhängen**

Ersetze `fusion/cli.py` durch:
```python
from __future__ import annotations

import json
from pathlib import Path

from fusion.build import build_dataset, write_dataset
from fusion.enrich import enrich_acts
from fusion.fetch import fetch_program
from fusion.parse import parse_acts

REVIEW_PATH = Path(__file__).resolve().parent.parent / "cache" / "unmapped_tags.json"


def main(force: bool = False) -> None:
    html = fetch_program(force=force)
    acts = parse_acts(html)
    review = enrich_acts(acts)
    data = build_dataset(acts)
    write_dataset(data)

    # Write the unmapped-tag review list (most common first) to grow the taxonomy.
    REVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    ranked = dict(
        sorted(review["unmapped_tag_counts"].items(), key=lambda kv: kv[1], reverse=True)
    )
    REVIEW_PATH.write_text(json.dumps(ranked, ensure_ascii=False, indent=2), encoding="utf-8")

    c = data["counts"]
    print(
        f"{c['total']} acts ({c['music']} music) | enriched {review['enriched']} "
        f"| with_genre {c['with_genre']} -> web/data.json"
    )
    print(f"{len(ranked)} unmapped tags -> {REVIEW_PATH}")


if __name__ == "__main__":
    import sys

    main(force="--force" in sys.argv)
```

- [ ] **Step 6: Echter Harvest-Lauf** (fetcht ~127 Bandcamp-Seiten, rate-limited → einige Minuten; nutzt den Programm-Cache, lädt nur Bandcamp live)

> **Laufzeit-Hinweis:** ~127 × ~1.2s Rate-Limit + Fetch ≈ **3–5 Minuten**. Den Lauf mit erhöhtem
> Timeout starten (Bash-Tool: `timeout: 600000`) ODER im Hintergrund laufen lassen und auf Abschluss
> warten — NICHT vorzeitig abbrechen. Re-Runs sind danach schnell (alles aus `cache/bandcamp/`).

Run: `uv run python -m fusion.cli`
Expected: läuft einige Minuten, dann z.B. `361 acts (243 music) | enriched ~120 | with_genre ~120 -> web/data.json` und `~N unmapped tags -> cache/unmapped_tags.json`. (Bandcamp-Seiten landen in `cache/bandcamp/`, gitignored.)

- [ ] **Step 7: Plausibilität prüfen**

Run:
```
uv run python -c "import json; d=json.load(open('web/data.json',encoding='utf-8')); c=d['counts']; print('with_genre',c['with_genre'],'of music',c['music']); print('families',c['by_family']); a=[x for x in d['acts'] if x['name']=='Afrorack'][0]; print('Afrorack:', a['genre_family'], a['genres_fine'], a['bpm'])"
```
Expected: `with_genre` ~100–130, `families` zeigt eine sinnvolle Verteilung (Techno/House/DnB/Breaks/…), Afrorack hat eine Familie + Genres + ein BPM-Objekt. Wenn `with_genre` == 0 oder alle Familien „Other" → STOP und melden (Bandcamp-Fetch oder Tag-Extraktion prüfen).
Schau dir auch `cache/unmapped_tags.json` an (Top-Tags) — die häufigsten realen unmapped Tags gehören als nächstes in die Taxonomie (`fusion/taxonomy.py`).

- [ ] **Step 8: Commit**
```
git add fusion/build.py fusion/cli.py tests/test_build.py
git commit -m "feat: integrate enrichment into pipeline + genre aggregates + review list

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```
(`web/data.json`, `cache/` bleiben gitignored — nicht stagen.)

---

## Definition of Done

- `uv run pytest -q` → alle Tests grün.
- `uv run python -m fusion.cli` reichert ~100–130 Musik-Acts mit Genre + Familie + BPM + Energie an; `web/data.json` enthält die neuen Felder + `by_family`/`with_genre`-Aggregate.
- `cache/unmapped_tags.json` listet unmapped Tags (Taxonomie-Wachstum).
- Bandcamp-Fetch ist gecached (Re-Run schnell), rate-limited, key-frei.

## Nächste Pläne (nicht hier)

- **Taxonomie-Iteration:** Top-Tags aus `cache/unmapped_tags.json` in `GENRE_FAMILY` aufnehmen, Lauf wiederholen → Abdeckung steigt.
- **Plan 2b:** Spotify-Artist-Genres (für die ~52 Spotify-Acts, exakt via Artist-ID) als Abdeckungs-Boost; `similar`-Graph; `mood`.
- **Frontend:** Sonic-Profile-Karten (Genre-Tags, BPM „ca.", Energie) + Genre-Landkarte — separater Frontend-Plan.
