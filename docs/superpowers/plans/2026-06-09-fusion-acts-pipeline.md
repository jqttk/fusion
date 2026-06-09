# Fusion Acts-Pipeline & filterbare Liste — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aus der Fusion-Programmseite automatisiert einen sauberen Datensatz aller ~500 Acts (Name, Typ, Slug, Musik-Flag, Plattform-Links) bauen und als offline-fähige, durchsuchbare und nach Typ filterbare statische Web-Liste ausgeben.

**Architecture:** Re-runnbare Python-Pipeline in drei Modulen — `fetch` (Programmseite holen + cachen), `parse` (HTML → `Act`-Objekte), `build` (Acts → `web/data.json` + Aggregat-Zahlen) — orchestriert von `fusion.cli`. Das Frontend ist statisches HTML/JS (kein Build-Schritt), liest `data.json` und rendert Suche + Typ-Filter. Parsing wird test-first gegen eine committete HTML-Fixture entwickelt, die die echte DOM-Struktur spiegelt.

**Tech Stack:** Python 3.12, `uv` (Env/Deps), `httpx` (Fetch), `selectolax`/lexbor (HTML-Parsing), `pytest` (Tests); Frontend Vanilla HTML/CSS/JS; `python -m http.server` für lokale Vorschau.

**Scope:** Dies ist **Plan 1** der Spec-Build-Reihenfolge (`docs/superpowers/specs/2026-06-09-fusion-sonic-companion-design.md`, Abschnitt 12, Schritt 1 — Teil „Scrape + Liste"). **Nicht** in diesem Plan: Genre-Harvest + BPM-Schätzung (Stufe 2 → **Plan 2**), Übersicht-Tab/Genre-Landkarte, Companion-Features, offizieller 2026-Connector. Dieser Plan liefert eigenständig lauffähige, getestete Software: einen durchsuchbaren Act-Katalog mit Links.

**Wichtige reale DOM-Fakten (verifiziert am 2026-06-09 gegen die Live-Seite):**
- Seite ist server-gerendertes Next.js; Inhalt steht im HTML (kein Headless-Browser nötig).
- **Nav-Eintrag** pro Act: `<a href="#<slug>">` enthält `<h4 class="ff-fix1 font-heading …">Name</h4>` und ein Typ-Badge `<div class="rounded-lg …">Band</div>`.
- **Detail-Block** pro Act (weiter unten): `<h4 class="font-heading text-4xl-regular …">Name</h4>` gefolgt von `<a target="_blank" href="https://…">`-Links bis zum nächsten Detail-`h4`.
- Musik-Typen: `Band`, `Live Act`, `DJ`. Alles andere ist Nicht-Musik.
- Plattform-Domains: `bandcamp.com`, `soundcloud.com`, `spotify.com`, `youtube.com`/`youtu.be`, `instagram.com`, `vimeo.com`; alles übrige → `website`.

---

### Task 1: Projekt-Setup (uv, pyproject, Layout, git)

**Files:**
- Create: `pyproject.toml`
- Create: `.gitignore`
- Create: `fusion/__init__.py`
- Create: `tests/__init__.py`

- [ ] **Step 1: `pyproject.toml` anlegen**

```toml
[project]
name = "fusion-companion"
version = "0.1.0"
description = "Fusion Festival Sonic Companion — data pipeline & static app"
requires-python = ">=3.12"
dependencies = [
    "httpx>=0.27",
    "selectolax>=0.3.21",
]

[dependency-groups]
dev = ["pytest>=8"]

[tool.uv]
package = false

[tool.pytest.ini_options]
testpaths = ["tests"]
```

- [ ] **Step 2: `.gitignore` anlegen**

```gitignore
.venv/
__pycache__/
*.pyc
.pytest_cache/
cache/
web/data.json
.superpowers/
```

- [ ] **Step 3: Leere Package-Marker anlegen**

`fusion/__init__.py`:
```python
"""Fusion Festival Sonic Companion."""
```

`tests/__init__.py`:
```python
```

- [ ] **Step 4: Git initialisieren + Umgebung erstellen**

Run:
```bash
git init
uv sync
```
Expected: `uv sync` legt `.venv/` an und installiert `httpx`, `selectolax`, `pytest` (dev-group). Keine Fehler.

- [ ] **Step 5: Umgebung verifizieren**

Run:
```bash
uv run python -c "import httpx, selectolax; from selectolax.parser import HTMLParser; print('ok')"
```
Expected: `ok`

- [ ] **Step 6: Commit**

```bash
git add pyproject.toml .gitignore fusion/__init__.py tests/__init__.py uv.lock
git commit -m "chore: project scaffold (uv, httpx, selectolax, pytest)

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 2: Datenmodell `Act`

**Files:**
- Create: `fusion/models.py`
- Test: `tests/test_models.py`

- [ ] **Step 1: Failing Test schreiben**

`tests/test_models.py`:
```python
from fusion.models import Act, MUSIC_TYPES


def test_music_types_contains_core_music_labels():
    assert {"Band", "Live Act", "DJ"} <= MUSIC_TYPES


def test_act_to_dict_roundtrip():
    act = Act(
        name="Abgrund",
        slug="abgrund",
        type="Band",
        is_music=True,
        links={"bandcamp": "https://abgrund.bandcamp.com/"},
    )
    d = act.to_dict()
    assert d == {
        "name": "Abgrund",
        "slug": "abgrund",
        "type": "Band",
        "is_music": True,
        "links": {"bandcamp": "https://abgrund.bandcamp.com/"},
    }
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_models.py -v`
Expected: FAIL mit `ModuleNotFoundError: No module named 'fusion.models'`

- [ ] **Step 3: Minimale Implementierung**

`fusion/models.py`:
```python
from __future__ import annotations

from dataclasses import dataclass, field

MUSIC_TYPES: set[str] = {"Band", "Live Act", "DJ"}


@dataclass
class Act:
    name: str
    slug: str
    type: str
    is_music: bool
    links: dict[str, str] = field(default_factory=dict)

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "slug": self.slug,
            "type": self.type,
            "is_music": self.is_music,
            "links": self.links,
        }
```

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_models.py -v`
Expected: PASS (2 passed)

- [ ] **Step 5: Commit**

```bash
git add fusion/models.py tests/test_models.py
git commit -m "feat: Act data model with music-type detection

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 3: HTML-Fixture (spiegelt echte DOM-Struktur)

Diese Fixture ist die **Quelle der Wahrheit für die Parser-Tests**. Sie ist von Hand verfasst, spiegelt aber exakt die echte Markup-Struktur (Nav-Eintrag + Detail-Block) der Live-Seite. Werte hier sind verbindlich für die Tests in Task 4–6.

**Files:**
- Create: `tests/fixtures/program_sample.html`
- Create: `tests/conftest.py`

- [ ] **Step 1: Fixture anlegen**

`tests/fixtures/program_sample.html`:
```html
<!doctype html><html lang="de"><body><div>
  <!-- ===== NAV-LISTE (Name + Typ + Slug) ===== -->
  <div class="item-list">
    <a class="group/itemlistitem item-abgrund" href="#abgrund">
      <h4 class="ff-fix1 font-heading text-brown26-300 text-2xl 2xl:text-4xl">Abgrund</h4>
      <div class="mt-2/3"><div class="rounded-lg px-2 py-1 bg-blue26-800 text-blue26-300">Band</div></div>
    </a>
    <a class="group/itemlistitem item-a-cosmic-threshold" href="#a-cosmic-threshold">
      <h4 class="ff-fix1 font-heading text-brown26-300 text-2xl 2xl:text-4xl">A Cosmic Threshold</h4>
      <div class="mt-2/3"><div class="rounded-lg px-2 py-1 bg-blue26-800 text-blue26-300">Performance</div></div>
    </a>
    <a class="group/itemlistitem item-adi-scotheque" href="#adi-scotheque">
      <h4 class="ff-fix1 font-heading text-brown26-300 text-2xl 2xl:text-4xl">Adi Scotheque</h4>
      <div class="mt-2/3"><div class="rounded-lg px-2 py-1 bg-blue26-800 text-blue26-300">Live Act</div></div>
    </a>
    <a class="group/itemlistitem item-afrorack" href="#afrorack">
      <h4 class="ff-fix1 font-heading text-brown26-300 text-2xl 2xl:text-4xl">Afrorack</h4>
      <div class="mt-2/3"><div class="rounded-lg px-2 py-1 bg-blue26-800 text-blue26-300">Live Act</div></div>
    </a>
  </div>

  <!-- ===== DETAIL-BLÖCKE (Name + Links) ===== -->
  <div class="details">
    <h4 class="font-heading text-4xl-regular 2xl:text-4xl">Adi Scotheque</h4>
    <a class="group-hover/linktext" target="_blank" href="https://adiscotheque.bandcamp.com/album/goes-dancing">Bandcamp</a>
    <a class="group-hover/linktext" target="_blank" href="https://www.instagram.com/adiscotheque/">Instagram</a>

    <h4 class="font-heading text-4xl-regular 2xl:text-4xl">Afrorack</h4>
    <a class="group-hover/linktext" target="_blank" href="https://hakunakulala.bandcamp.com/album/the-afrorack">Bandcamp</a>
    <a class="group-hover/linktext" target="_blank" href="https://www.youtube.com/watch?v=abc123">YouTube</a>
  </div>
</div></body></html>
```

- [ ] **Step 2: Fixture-Loader (conftest) anlegen**

`tests/conftest.py`:
```python
from pathlib import Path

import pytest

FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture
def program_html() -> str:
    return (FIXTURES / "program_sample.html").read_text(encoding="utf-8")
```

- [ ] **Step 3: Fixture-Loader verifizieren**

Run: `uv run python -c "from pathlib import Path; print('Abgrund' in Path('tests/fixtures/program_sample.html').read_text(encoding='utf-8'))"`
Expected: `True`

- [ ] **Step 4: Commit**

```bash
git add tests/fixtures/program_sample.html tests/conftest.py
git commit -m "test: add program-page HTML fixture mirroring real DOM

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 4: `parse_nav` — Name + Typ + Slug aus der Nav-Liste

**Files:**
- Create: `fusion/parse.py`
- Test: `tests/test_parse_nav.py`

- [ ] **Step 1: Failing Test schreiben**

`tests/test_parse_nav.py`:
```python
from fusion.parse import parse_nav


def test_parse_nav_extracts_all_entries(program_html):
    entries = parse_nav(program_html)
    names = [e["name"] for e in entries]
    assert names == ["Abgrund", "A Cosmic Threshold", "Adi Scotheque", "Afrorack"]


def test_parse_nav_extracts_type_and_slug(program_html):
    entries = parse_nav(program_html)
    by_name = {e["name"]: e for e in entries}
    assert by_name["Abgrund"]["type"] == "Band"
    assert by_name["Abgrund"]["slug"] == "abgrund"
    assert by_name["A Cosmic Threshold"]["type"] == "Performance"
    assert by_name["A Cosmic Threshold"]["slug"] == "a-cosmic-threshold"
    assert by_name["Adi Scotheque"]["type"] == "Live Act"
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_parse_nav.py -v`
Expected: FAIL mit `ModuleNotFoundError: No module named 'fusion.parse'`

- [ ] **Step 3: Minimale Implementierung**

`fusion/parse.py`:
```python
from __future__ import annotations

from selectolax.parser import HTMLParser


def parse_nav(html: str) -> list[dict]:
    """Extract one entry per act from the navigation list.

    Each nav entry is an <a href="#slug"> containing an <h4 class="ff-fix1">
    (the act name) and a type badge <div class="rounded-lg">.
    """
    tree = HTMLParser(html)
    entries: list[dict] = []
    for anchor in tree.css('a[href^="#"]'):
        heading = anchor.css_first("h4.ff-fix1")
        if heading is None:
            continue
        name = heading.text(strip=True)
        slug = anchor.attributes.get("href", "").lstrip("#")
        badge = anchor.css_first("div.rounded-lg")
        type_ = badge.text(strip=True) if badge is not None else ""
        entries.append({"name": name, "type": type_, "slug": slug})
    return entries
```

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_parse_nav.py -v`
Expected: PASS (2 passed)

- [ ] **Step 5: Commit**

```bash
git add fusion/parse.py tests/test_parse_nav.py
git commit -m "feat: parse_nav extracts name/type/slug from program nav list

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 5: `parse_detail_links` — Plattform-Links pro Act

**Files:**
- Modify: `fusion/parse.py`
- Test: `tests/test_parse_links.py`

- [ ] **Step 1: Failing Test schreiben**

`tests/test_parse_links.py`:
```python
from fusion.parse import parse_detail_links


def test_links_bucketed_by_platform(program_html):
    links = parse_detail_links(program_html)
    assert links["Adi Scotheque"] == {
        "bandcamp": "https://adiscotheque.bandcamp.com/album/goes-dancing",
        "instagram": "https://www.instagram.com/adiscotheque/",
    }
    assert links["Afrorack"]["bandcamp"] == "https://hakunakulala.bandcamp.com/album/the-afrorack"
    assert links["Afrorack"]["youtube"] == "https://www.youtube.com/watch?v=abc123"


def test_acts_without_detail_block_absent(program_html):
    links = parse_detail_links(program_html)
    # Abgrund has a nav entry but no detail block in the fixture
    assert "Abgrund" not in links
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_parse_links.py -v`
Expected: FAIL mit `ImportError: cannot import name 'parse_detail_links'`

- [ ] **Step 3: Implementierung anhängen**

An `fusion/parse.py` anhängen (oben den Import ergänzen):
```python
from urllib.parse import urlparse

PLATFORM_BY_DOMAIN = {
    "bandcamp.com": "bandcamp",
    "soundcloud.com": "soundcloud",
    "spotify.com": "spotify",
    "youtube.com": "youtube",
    "youtu.be": "youtube",
    "instagram.com": "instagram",
    "vimeo.com": "vimeo",
}


def _platform_for(url: str) -> str:
    host = urlparse(url).netloc.lower()
    if host.startswith("www."):
        host = host[4:]
    for domain, platform in PLATFORM_BY_DOMAIN.items():
        if host == domain or host.endswith("." + domain):
            return platform
    return "website"


def parse_detail_links(html: str) -> dict[str, dict[str, str]]:
    """Map act name -> {platform: url} from the detail blocks.

    A detail block is an <h4 class="text-4xl-regular"> (act name) followed by
    <a target="_blank"> links until the next such <h4>. Selecting both node
    types together yields them in document order, so we can attribute each link
    to the most recent heading.
    """
    tree = HTMLParser(html)
    result: dict[str, dict[str, str]] = {}
    current: str | None = None
    for node in tree.css('h4.text-4xl-regular, a[target="_blank"]'):
        if node.tag == "h4":
            current = node.text(strip=True)
            result.setdefault(current, {})
        elif node.tag == "a" and current is not None:
            href = node.attributes.get("href", "") or ""
            if not href.startswith("http"):
                continue
            platform = _platform_for(href)
            result[current].setdefault(platform, href)
    return result
```

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_parse_links.py -v`
Expected: PASS (2 passed)

> **Hinweis zur Dokument-Reihenfolge:** Falls `h4.text-4xl-regular, a[target="_blank"]` bei einer selectolax-Version nicht in Dokument-Reihenfolge zurückkommt, stattdessen `tree.css("h4.text-4xl-regular")` plus pro Heading über die Folge-Geschwister (`node.next`) bis zum nächsten `h4` iterieren und dort `a[target="_blank"]` einsammeln. Der Test oben deckt das Verhalten ab.

- [ ] **Step 5: Commit**

```bash
git add fusion/parse.py tests/test_parse_links.py
git commit -m "feat: parse_detail_links buckets platform links per act

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 6: `parse_acts` — Nav + Links zu `Act`-Objekten zusammenführen

**Files:**
- Modify: `fusion/parse.py`
- Test: `tests/test_parse_acts.py`

- [ ] **Step 1: Failing Test schreiben**

`tests/test_parse_acts.py`:
```python
from fusion.models import Act
from fusion.parse import parse_acts


def test_parse_acts_merges_nav_and_links(program_html):
    acts = parse_acts(program_html)
    assert all(isinstance(a, Act) for a in acts)
    by_name = {a.name: a for a in acts}

    adi = by_name["Adi Scotheque"]
    assert adi.slug == "adi-scotheque"
    assert adi.type == "Live Act"
    assert adi.is_music is True
    assert adi.links["bandcamp"] == "https://adiscotheque.bandcamp.com/album/goes-dancing"


def test_non_music_flag_and_empty_links(program_html):
    by_name = {a.name: a for a in parse_acts(program_html)}
    cosmic = by_name["A Cosmic Threshold"]
    assert cosmic.is_music is False
    # Performance act has no detail block -> no links
    assert cosmic.links == {}
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_parse_acts.py -v`
Expected: FAIL mit `ImportError: cannot import name 'parse_acts'`

- [ ] **Step 3: Implementierung anhängen**

An `fusion/parse.py` anhängen (Import ergänzen):
```python
from fusion.models import Act, MUSIC_TYPES


def parse_acts(html: str) -> list[Act]:
    nav = parse_nav(html)
    links_by_name = parse_detail_links(html)
    acts: list[Act] = []
    for entry in nav:
        name = entry["name"]
        acts.append(
            Act(
                name=name,
                slug=entry["slug"],
                type=entry["type"],
                is_music=entry["type"] in MUSIC_TYPES,
                links=links_by_name.get(name, {}),
            )
        )
    return acts
```

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_parse_acts.py -v`
Expected: PASS (2 passed)

- [ ] **Step 5: Commit**

```bash
git add fusion/parse.py tests/test_parse_acts.py
git commit -m "feat: parse_acts merges nav entries with platform links

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 7: `fetch` — Programmseite holen + cachen

**Files:**
- Create: `fusion/fetch.py`
- Test: `tests/test_fetch.py`

- [ ] **Step 1: Failing Test schreiben** (Cache-Pfad ohne Netz)

`tests/test_fetch.py`:
```python
from pathlib import Path

from fusion.fetch import fetch_program


def test_fetch_returns_cached_html_without_network(tmp_path: Path):
    cache = tmp_path / "program.html"
    cache.write_text("<html>cached</html>", encoding="utf-8")
    # force=False and an existing cache file -> no network call is made
    html = fetch_program(cache_path=cache, url="https://example.invalid/", force=False)
    assert html == "<html>cached</html>"
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_fetch.py -v`
Expected: FAIL mit `ModuleNotFoundError: No module named 'fusion.fetch'`

- [ ] **Step 3: Minimale Implementierung**

`fusion/fetch.py`:
```python
from __future__ import annotations

from pathlib import Path

import httpx

PROGRAM_URL = "https://fusion-festival.de/de/program"
DEFAULT_CACHE = Path("cache/program.html")
USER_AGENT = "fusion-sonic-companion/0.1 (personal, non-commercial)"


def fetch_program(
    cache_path: Path = DEFAULT_CACHE,
    url: str = PROGRAM_URL,
    force: bool = False,
) -> str:
    """Return the program page HTML, using an on-disk cache.

    Reads from cache unless force=True or the cache is missing. On a network
    fetch, the result is written to cache_path. Rate-friendly: one request.
    """
    cache_path = Path(cache_path)
    if cache_path.exists() and not force:
        return cache_path.read_text(encoding="utf-8")

    with httpx.Client(timeout=30.0, headers={"User-Agent": USER_AGENT}) as client:
        response = client.get(url, follow_redirects=True)
        response.raise_for_status()
        html = response.text

    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(html, encoding="utf-8")
    return html
```

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_fetch.py -v`
Expected: PASS (1 passed)

- [ ] **Step 5: Echten Netz-Fetch manuell verifizieren**

Run:
```bash
uv run python -c "from fusion.fetch import fetch_program; h = fetch_program(force=True); print(len(h), 'bytes'); print('Abgrund' in h)"
```
Expected: Ausgabe einer Größe (~1.7 Mio Bytes) und `True`. Legt `cache/program.html` an.

- [ ] **Step 6: Commit**

```bash
git add fusion/fetch.py tests/test_fetch.py
git commit -m "feat: fetch_program with on-disk cache

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 8: `build` + `cli` — Datensatz + Aggregat-Zahlen, End-to-End-Lauf

**Files:**
- Create: `fusion/build.py`
- Create: `fusion/cli.py`
- Test: `tests/test_build.py`

- [ ] **Step 1: Failing Test schreiben**

`tests/test_build.py`:
```python
from fusion.build import build_dataset
from fusion.models import Act


def _acts():
    return [
        Act("Abgrund", "abgrund", "Band", True, {"bandcamp": "https://x"}),
        Act("Adi Scotheque", "adi-scotheque", "Live Act", True, {}),
        Act("A Cosmic Threshold", "a-cosmic-threshold", "Performance", False, {}),
    ]


def test_build_dataset_counts():
    data = build_dataset(_acts())
    assert data["counts"]["total"] == 3
    assert data["counts"]["music"] == 2
    assert data["counts"]["by_type"]["Band"] == 1
    assert data["counts"]["by_type"]["Performance"] == 1


def test_build_dataset_serializes_acts():
    data = build_dataset(_acts())
    assert len(data["acts"]) == 3
    assert data["acts"][0]["name"] == "Abgrund"
    assert "generated_at" in data
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag prüfen**

Run: `uv run pytest tests/test_build.py -v`
Expected: FAIL mit `ModuleNotFoundError: No module named 'fusion.build'`

- [ ] **Step 3: `build.py` implementieren**

`fusion/build.py`:
```python
from __future__ import annotations

import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from fusion.models import Act

DEFAULT_OUTPUT = Path("web/data.json")


def build_dataset(acts: list[Act]) -> dict:
    by_type = Counter(a.type for a in acts)
    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "counts": {
            "total": len(acts),
            "music": sum(1 for a in acts if a.is_music),
            "by_type": dict(by_type),
        },
        "acts": [a.to_dict() for a in acts],
    }


def write_dataset(data: dict, output_path: Path = DEFAULT_OUTPUT) -> None:
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
    )
```

- [ ] **Step 4: Test laufen lassen, Erfolg prüfen**

Run: `uv run pytest tests/test_build.py -v`
Expected: PASS (2 passed)

- [ ] **Step 5: `cli.py` implementieren**

`fusion/cli.py`:
```python
from __future__ import annotations

from fusion.build import build_dataset, write_dataset
from fusion.fetch import fetch_program
from fusion.parse import parse_acts


def main(force: bool = False) -> None:
    html = fetch_program(force=force)
    acts = parse_acts(html)
    data = build_dataset(acts)
    write_dataset(data)
    c = data["counts"]
    print(f"{c['total']} acts ({c['music']} music) -> web/data.json")


if __name__ == "__main__":
    import sys

    main(force="--force" in sys.argv)
```

- [ ] **Step 6: Gesamte Test-Suite laufen lassen**

Run: `uv run pytest -q`
Expected: alle Tests PASS (kein FAIL, kein ERROR).

- [ ] **Step 7: Pipeline End-to-End ausführen (echte Seite)**

Run: `uv run python -m fusion.cli`
Expected: z.B. `~500 acts (~3xx music) -> web/data.json`. Datei `web/data.json` existiert und enthält die Acts.

- [ ] **Step 8: Plausibilität der echten Daten prüfen**

Run:
```bash
uv run python -c "import json; d=json.load(open('web/data.json',encoding='utf-8')); print('total',d['counts']['total']); print('music',d['counts']['music']); print('types',sorted(d['counts']['by_type'])); a=[x for x in d['acts'] if x['name']=='Afrorack'][0]; print('Afrorack links:', a['links'])"
```
Expected: `total` ~500, `music` einige hundert, `types` enthält u.a. `Band`, `Live Act`, `Workshop`; Afrorack hat mindestens einen Plattform-Link (z.B. `bandcamp`). Falls `total` < 100 oder Links leer sind → Selektoren gegen `cache/program.html` nachjustieren (Task 4/5), bis die Zahlen stimmen.

- [ ] **Step 9: Commit**

```bash
git add fusion/build.py fusion/cli.py tests/test_build.py
git commit -m "feat: build dataset + CLI pipeline (fetch -> parse -> data.json)

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

### Task 9: Frontend — durchsuchbare, typ-filterbare Acts-Liste

Clean & übersichtlich (Spec Abschnitt 8); reines Vanilla-JS, liest `web/data.json`. Look-&-Feel-Politur ist bewusst später.

**Files:**
- Create: `web/index.html`
- Create: `web/styles.css`
- Create: `web/app.js`

- [ ] **Step 1: `web/index.html` anlegen**

```html
<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Fusion Sonic Companion</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header>
    <h1>Fusion <span>Sonic Companion</span></h1>
    <p id="stats" class="stats">lädt …</p>
  </header>
  <div class="controls">
    <input id="search" type="search" placeholder="Act suchen …" autocomplete="off" />
    <div id="type-filters" class="chips"></div>
  </div>
  <main id="acts" class="acts"></main>
  <script src="app.js"></script>
</body>
</html>
```

- [ ] **Step 2: `web/styles.css` anlegen**

```css
:root { --bg:#1a1714; --fg:#f3ece2; --muted:#a89a88; --line:#3a322b; --accent:#7ec8ff; }
* { box-sizing: border-box; }
body { margin:0; font-family: ui-sans-serif, system-ui, sans-serif; background:var(--bg); color:var(--fg); }
header { padding:20px 16px 8px; }
h1 { margin:0; font-size:20px; font-weight:800; letter-spacing:.5px; }
h1 span { color:var(--accent); font-weight:600; }
.stats { color:var(--muted); font-size:13px; margin:4px 0 0; }
.controls { position:sticky; top:0; background:var(--bg); padding:12px 16px; border-bottom:1px solid var(--line); z-index:5; }
#search { width:100%; padding:9px 12px; border:1px solid var(--line); border-radius:8px; background:#221d19; color:var(--fg); font-size:15px; }
.chips { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
.chip { border:1px solid var(--line); border-radius:999px; padding:3px 11px; font-size:12px; color:var(--muted); cursor:pointer; user-select:none; }
.chip.active { background:var(--accent); color:#10222e; border-color:transparent; font-weight:700; }
.acts { padding:8px 16px 60px; display:grid; gap:8px; }
.act { border:1px solid var(--line); border-radius:10px; padding:11px 13px; }
.act .top { display:flex; align-items:baseline; gap:8px; }
.act .name { font-weight:700; font-size:15px; }
.act .type { font-size:11px; color:var(--muted); border:1px solid var(--line); border-radius:5px; padding:0 6px; }
.act .links { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
.act .links a { font-size:11px; text-decoration:none; color:var(--accent); border:1px solid var(--line); border-radius:6px; padding:2px 8px; }
.empty { color:var(--muted); padding:24px 16px; text-align:center; }
```

- [ ] **Step 3: `web/app.js` anlegen**

```javascript
const MUSIC_TYPES = ["Band", "Live Act", "DJ"];
let ALL = [];
let activeType = "Alle";
let query = "";

async function load() {
  const res = await fetch("data.json");
  const data = await res.json();
  ALL = data.acts;
  document.getElementById("stats").textContent =
    `${data.counts.total} Acts · ${data.counts.music} Musik · ${Object.keys(data.counts.by_type).length} Typen`;
  buildTypeFilters(data.counts.by_type);
  render();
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
  if (query && !act.name.toLowerCase().includes(query)) return false;
  if (activeType === "Alle") return true;
  if (activeType === "Musik") return MUSIC_TYPES.includes(act.type);
  return act.type === activeType;
}

function render() {
  const main = document.getElementById("acts");
  const shown = ALL.filter(matches);
  if (shown.length === 0) {
    main.innerHTML = '<div class="empty">Keine Acts gefunden.</div>';
    return;
  }
  main.innerHTML = "";
  for (const act of shown) {
    const el = document.createElement("article");
    el.className = "act";
    const links = Object.entries(act.links)
      .map(([p, url]) => `<a href="${url}" target="_blank" rel="noopener">${p}</a>`)
      .join("");
    el.innerHTML =
      `<div class="top"><span class="name">${act.name}</span>` +
      `<span class="type">${act.type}</span></div>` +
      (links ? `<div class="links">${links}</div>` : "");
    main.appendChild(el);
  }
}

document.getElementById("search").addEventListener("input", (e) => {
  query = e.target.value.trim().toLowerCase();
  render();
});

load();
```

- [ ] **Step 4: Frontend lokal verifizieren**

Run: `uv run python -m http.server 8000 --directory web`
Dann im Browser `http://localhost:8000` öffnen.
Expected: Die Liste lädt; Statuszeile zeigt Act-/Musik-/Typ-Zahlen; Suche filtert nach Name; Typ-Chips (Alle/Musik/Band/Live Act/Workshop …) filtern; Musik-Acts zeigen Plattform-Links, die in neuem Tab öffnen. (Server mit Strg+C beenden.)

- [ ] **Step 5: Commit**

```bash
git add web/index.html web/styles.css web/app.js
git commit -m "feat: static searchable, type-filterable acts list frontend

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Definition of Done

- `uv run pytest -q` → alle Tests grün.
- `uv run python -m fusion.cli` erzeugt `web/data.json` mit ~500 Acts (einige hundert Musik), Typen inkl. Band/Live Act/Workshop, Musik-Acts mit Plattform-Links.
- `web/` lokal geöffnet: durchsuchbare, nach Typ filterbare Liste mit funktionierenden Links.
- Pipeline ist re-runnbar (`--force` erneuert den Cache).

## Nächster Plan (nicht hier)

**Plan 2 — Genre-Harvest + BPM-Schätzung (Spec Stufe 2):** Bandcamp-/SoundCloud-Tags je Act folgen → `genres_fine` + `genre_family` (Mapping-Tabelle) + `mood`; genre-typische **BPM-Schätzung** + BPM-Parser für Tags/Titel; `similar`-Graph; Erweiterung von `data.json` und der Act-Karten (Sonic Profile).
