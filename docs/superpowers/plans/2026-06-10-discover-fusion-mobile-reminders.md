# Discover Fusion — Mobile, Reminders & Lineup-Status Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Marke Soundmap → Discover Fusion zurückbauen, die App mobil erstklassig machen, Kalender-Reminder pro Act ergänzen, einen Lineup-Status-Banner einführen und das Ganze unlisted via GitHub Pages (Daten in CI gebaut) ausliefern.

**Architecture:** Statische Vanilla-JS-PWA + Python-Pipeline (`fusion/cli.py` → `web/data.json`). GitHub Actions baut `data.json` (inkl. neuem `meta`-Block) in CI und deployt `web/` als Pages-Artefakt — `data.json` bleibt aus dem Git. Reminder laufen rein clientseitig via ICS-Download → nativer Handy-Kalender. Lineup-Erkennung passiert in der Pipeline; die App zeigt nur den Status.

**Tech Stack:** Python 3.12 + uv + pytest (Pipeline/Tests), Vanilla HTML/CSS/JS (kein Build-Step), GitHub Actions + Pages.

**Spec:** `docs/superpowers/specs/2026-06-10-discover-fusion-mobile-reminders-design.md`

**Build order:** A (Branding) → D (Meta/Status) → C (Reminder) → B (Mobile) → E (CI/Pages).

**Note on JS testing:** Das Repo hat **keinen JS-Test-Runner** (Tests sind Python/pytest). JS-/CSS-Tasks werden daher per definiertem manuellem Schritt verifiziert (Seite laden, Verhalten/Output prüfen). Python-Tasks sind echtes TDD.

---

## Block A — Fusion-Rückbau

### Task A1: Branding im Markup (`web/index.html`)

**Files:**
- Modify: `web/index.html:8` (title), `:20-21` (wordmark+kicker), `:104-108` (footer)

- [ ] **Step 1: Titel zurück auf Fusion**

Ersetze `web/index.html:8`:
```html
  <title>Soundmap · Line-up Companion</title>
```
mit:
```html
  <title>Discover Fusion · ФУЗИОН</title>
```

- [ ] **Step 2: Wordmark + Kicker zurück**

Ersetze in `web/index.html` (aktuell Zeile 20-21):
```html
      <div class="wordmark-text">Soundmap</div>
      <p class="fsn-kicker site-kicker">★ Line-up Companion</p>
```
mit:
```html
      <img class="wordmark" src="design/assets/logo-wordmark.svg" alt="ФУЗИОН" />
      <p class="fsn-kicker site-kicker">★ Discover Fusion</p>
```

- [ ] **Step 3: Footer entschlacken (Disclaimer + legal-Link raus)**

Ersetze den gesamten Footer-Block `web/index.html:104-108`:
```html
  <footer class="site-footer">
    <p><strong>Inoffizielles, nicht-kommerzielles Fan-Projekt.</strong> Keine Verbindung zur Fusion / Kulturkosmos Müritz e.V.; alle Marken und Inhalte gehören ihren jeweiligen Inhaber:innen. <em>Unofficial, non-commercial fan project — no affiliation.</em></p>
    <p>Daten aus dem öffentlichen Programm; Genre/BPM sind Schätzungen. Streaming-Embeds (Spotify/SoundCloud) laden erst beim Öffnen eines Acts (Drittanbieter). Kein Tracking, keine Cookies — Einstellungen bleiben lokal im Browser.</p>
    <p>Erstellt mit KI (Claude / Claude Code). · <a href="legal.html">Impressum &amp; Datenschutz</a> · <a href="https://github.com/jqttk/fusion" target="_blank" rel="noopener noreferrer">Quellcode</a></p>
  </footer>
```
mit:
```html
  <footer class="site-footer">
    <p>Daten aus dem öffentlichen Programm; Genre/BPM sind Schätzungen. Kein Tracking, keine Cookies — Einstellungen bleiben lokal im Browser.</p>
    <p>Erstellt mit KI (Claude / Claude Code). · <a href="https://github.com/jqttk/fusion" target="_blank" rel="noopener noreferrer">Quellcode</a></p>
  </footer>
```

- [ ] **Step 4: Verifizieren**

Run: `rg -n "Soundmap|legal.html|no affiliation|Fan-Projekt" web/index.html`
Expected: keine Treffer.
Run: `rg -n "ФУЗИОН|Discover Fusion" web/index.html`
Expected: Titel + alt + Kicker treffen.

- [ ] **Step 5: Commit**

```bash
git add web/index.html
git commit -m "revert(brand): restore Fusion title/wordmark/kicker, drop disclaimer footer"
```

### Task A2: Manifest zurück auf Fusion (`web/manifest.json`)

**Files:**
- Modify: `web/manifest.json`

- [ ] **Step 1: Namen/Beschreibung/Icon ersetzen**

Ersetze den Inhalt von `web/manifest.json` vollständig mit:
```json
{
  "name": "Discover Fusion",
  "short_name": "Discover Fusion",
  "description": "Genre-, BPM- & Discovery-Begleitung für das Fusion Festival.",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#0C0C0C",
  "theme_color": "#0C0C0C",
  "icons": [
    { "src": "design/assets/logo-wordmark.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any" }
  ]
}
```

- [ ] **Step 2: Verifizieren**

Run: `python -c "import json; print(json.load(open('web/manifest.json'))['name'])"`
Expected: `Discover Fusion`

- [ ] **Step 3: Commit**

```bash
git add web/manifest.json
git commit -m "revert(brand): manifest name/description/icon back to Discover Fusion"
```

### Task A3: ФУЗИОН-Wordmark-SVG + CSS wiederherstellen

**Files:**
- Create: `web/design/assets/logo-wordmark.svg` (aus Commit `9691600`)
- Modify: `web/styles.css` (`.wordmark-text` → `.wordmark`)

- [ ] **Step 1: SVG aus der Historie wiederherstellen**

Run:
```bash
git show 9691600:web/design/assets/logo-wordmark.svg > web/design/assets/logo-wordmark.svg
```

- [ ] **Step 2: Verifizieren, dass das SVG da und nicht leer ist**

Run: `rg -c "ECA14B" web/design/assets/logo-wordmark.svg`
Expected: ≥ 1 (Ochre-Pfade vorhanden).

- [ ] **Step 3: Wordmark-CSS umstellen**

Suche in `web/styles.css` die Basis-Regel für `.wordmark-text` (rund um Zeile 14) und ersetze sie mit:
```css
.wordmark { height: 48px; width: auto; display: block; }
.site-kicker { margin: var(--sp-4) 0 0; }
```
Suche außerdem in der `@media (max-width: 640px)`-Sektion die Regel `.wordmark-text { font-size: 24px; }` (rund um Zeile 467) und ersetze sie mit:
```css
  .wordmark { height: 36px; }
  .site-kicker { margin-top: var(--sp-3); }
```

- [ ] **Step 4: Verifizieren**

Run: `rg -n "wordmark-text" web/styles.css web/index.html`
Expected: keine Treffer.

- [ ] **Step 5: Commit**

```bash
git add web/design/assets/logo-wordmark.svg web/styles.css
git commit -m "revert(brand): restore ФУЗИОН wordmark svg + .wordmark styles"
```

### Task A4: legal.html entfernen + Service-Worker-Cache aktualisieren

**Files:**
- Delete: `web/legal.html`
- Modify: `web/sw.js:2` (Cache-Name), `web/sw.js:6` (legal.html raus)

- [ ] **Step 1: legal.html löschen**

Run:
```bash
git rm web/legal.html
```

- [ ] **Step 2: SW-Cache-Name bumpen**

Ersetze `web/sw.js:2`:
```js
const CACHE = "soundmap-v6";
```
mit:
```js
const CACHE = "discover-fusion-v7";
```

- [ ] **Step 3: legal.html aus der ASSETS-Liste entfernen**

Lösche Zeile `web/sw.js:6`:
```js
  "legal.html",
```

- [ ] **Step 4: Verifizieren**

Run: `rg -n "legal.html|soundmap-v6" web/`
Expected: keine Treffer.

- [ ] **Step 5: Commit**

```bash
git add web/sw.js
git commit -m "chore(pwa): drop legal.html, bump SW cache to discover-fusion-v7"
```

---

## Block D — Lineup-Status & Datenfrische

### Task D1: `meta`-Block in der Pipeline (`fusion/build.py`)

**Files:**
- Modify: `fusion/build.py`
- Modify: `fusion/cli.py:21` (Aufruf von `build_dataset`)
- Test: `tests/test_build.py`

- [ ] **Step 1: Failing tests schreiben**

Hänge an `tests/test_build.py` an:
```python
import json
from datetime import datetime


def test_build_dataset_meta_defaults():
    data = build_dataset(_acts())
    meta = data["meta"]
    assert meta["timetable_available"] is False
    assert meta["season"] is None
    # generated_at parses as ISO datetime
    datetime.fromisoformat(meta["generated_at"])


def test_build_dataset_meta_sample_timetable(tmp_path):
    tt = tmp_path / "timetable.json"
    tt.write_text(json.dumps({"status": "sample", "sets": [], "days": [{"date": "2026-06-24"}]}), encoding="utf-8")
    data = build_dataset(_acts(), timetable_path=tt)
    assert data["meta"]["timetable_available"] is False
    assert data["meta"]["season"] is None


def test_build_dataset_meta_official_timetable(tmp_path):
    tt = tmp_path / "timetable.json"
    tt.write_text(json.dumps({
        "status": "official",
        "sets": [{"slug": "x", "day": "Mi", "start": "14:00", "end": "15:30", "floor": "turmbuehne", "date": "2026-06-24"}],
        "days": [{"key": "Mi", "date": "2026-06-24"}],
    }), encoding="utf-8")
    data = build_dataset(_acts(), timetable_path=tt)
    assert data["meta"]["timetable_available"] is True
    assert data["meta"]["season"] == 2026
```

- [ ] **Step 2: Tests laufen lassen — müssen fehlschlagen**

Run: `uv run pytest tests/test_build.py -k meta -v`
Expected: FAIL (`build_dataset() got an unexpected keyword argument 'timetable_path'` bzw. `KeyError: 'meta'`).

- [ ] **Step 3: `build.py` implementieren**

Ersetze in `fusion/build.py` die Funktion `build_dataset` (Zeilen 12-27) mit:
```python
def _read_timetable_meta(timetable_path: Path) -> tuple[bool, int | None]:
    try:
        tt = json.loads(Path(timetable_path).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return False, None
    available = tt.get("status") != "sample" and bool(tt.get("sets"))
    season: int | None = None
    days = tt.get("days") or []
    if available and days:
        try:
            season = int(str(days[0]["date"])[:4])
        except (KeyError, ValueError, TypeError):
            season = None
    return available, season


def build_dataset(acts: list[Act], timetable_path: Path | None = None) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    by_type = Counter(a.type for a in acts)
    by_family = Counter(a.genre_family for a in acts if a.genre_family)
    timetable_available, season = (False, None)
    if timetable_path is not None:
        timetable_available, season = _read_timetable_meta(timetable_path)
    return {
        "generated_at": now,
        "counts": {
            "total": len(acts),
            "music": sum(1 for a in acts if a.is_music),
            "by_type": dict(by_type),
            "by_family": dict(by_family),
            "with_genre": sum(1 for a in acts if a.genres_fine),
        },
        "meta": {
            "generated_at": now,
            "timetable_available": timetable_available,
            "season": season,
        },
        "acts": [a.to_dict() for a in acts],
    }
```

- [ ] **Step 4: Pipeline-Aufruf die Timetable mitgeben**

Ersetze in `fusion/cli.py` Zeile 21:
```python
    data = build_dataset(acts)
```
mit:
```python
    data = build_dataset(acts, timetable_path=Path(__file__).resolve().parent.parent / "web" / "timetable.json")
```

- [ ] **Step 5: Tests laufen lassen — alle grün**

Run: `uv run pytest tests/test_build.py -v`
Expected: PASS (inkl. der drei neuen meta-Tests und der bestehenden).

- [ ] **Step 6: Commit**

```bash
git add fusion/build.py fusion/cli.py tests/test_build.py
git commit -m "feat(pipeline): add data.json meta block (generated_at, timetable_available, season)"
```

### Task D2: Status-Banner in der App (`web/index.html`, `web/app.js`, `web/styles.css`)

**Files:**
- Modify: `web/index.html` (Banner-Element nach `</header>`)
- Modify: `web/app.js` (globals, i18n, `load()`, neue `renderStatusBanner`/`fmtDate`)
- Modify: `web/styles.css` (`.status-banner`)

- [ ] **Step 1: Banner-Element ins Markup**

Füge in `web/index.html` direkt nach `</header>` (nach Zeile 31) und vor dem ersten `<!-- ÜBERSICHT -->` ein:
```html
  <div id="status-banner" class="status-banner hidden" role="status" aria-live="polite"></div>
```

- [ ] **Step 2: i18n-Keys ergänzen**

Füge im DE-Strings-Objekt (rund um `ics_btn: "Kalender (.ics)",` Zeile 37) hinzu:
```js
    status_live: (y) => `✓ Das ${y}-Lineup ist online!`,
    status_old: (d) => `Aktuell: 2025-Lineup · zuletzt geprüft am ${d}`,
```
Füge im EN-Strings-Objekt (rund um `ics_btn: "Calendar (.ics)",` Zeile 77) hinzu:
```js
    status_live: (y) => `✓ The ${y} line-up is live!`,
    status_old: (d) => `Currently: 2025 line-up · last checked ${d}`,
```

- [ ] **Step 3: Globale META-Variable**

Ersetze in `web/app.js` Zeile 94:
```js
let TT = null, FLOORS = {}, ZONES = {}, DAYS = [];
```
mit:
```js
let TT = null, FLOORS = {}, ZONES = {}, DAYS = [];
let META = null;
```

- [ ] **Step 4: META in `load()` setzen + Banner rendern**

Ersetze in `web/app.js` Zeile 123:
```js
    COUNTS = { total: data.counts.total, music: data.counts.music, withGenre: data.counts.with_genre ?? 0 };
```
mit:
```js
    COUNTS = { total: data.counts.total, music: data.counts.music, withGenre: data.counts.with_genre ?? 0 };
    META = data.meta || null;
```
Ergänze unmittelbar nach `updateStats();` (Zeile 128):
```js
    renderStatusBanner();
```

- [ ] **Step 5: `renderStatusBanner` + `fmtDate` implementieren**

Füge in `web/app.js` direkt vor `function renderNowNext()` (Zeile 331) ein:
```js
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
```

- [ ] **Step 6: Banner-Styles**

Füge am Ende von `web/styles.css` hinzu:
```css
/* Lineup-Status-Banner */
.status-banner {
  max-width: var(--container);
  margin: var(--sp-4) auto 0;
  padding: var(--sp-3) var(--sp-5);
  font-family: var(--font-mono);
  font-size: var(--fs-meta);
  color: var(--text-muted);
  border: var(--bw-hair) solid var(--line);
  border-left: var(--bw-rule) solid var(--line-2);
}
.status-banner.live {
  color: var(--ochre);
  border-left-color: var(--ochre);
  font-weight: var(--w-bold);
}
.status-banner.hidden { display: none; }
```

- [ ] **Step 7: Verifizieren (manuell)**

Run: `uv run python -m http.server 8000 -d web` (separat) und öffne `http://localhost:8000/`.
Expected: Oben erscheint „Aktuell: 2025-Lineup · zuletzt geprüft am <Datum>" (weil `timetable.json` sample ist → `timetable_available:false`).
Gegencheck live-Pfad: in der DevTools-Konsole `META = {timetable_available:true, season:2026, generated_at:new Date().toISOString()}; renderStatusBanner();` → Banner wird ochre „✓ Das 2026-Lineup ist online!".

- [ ] **Step 8: Commit**

```bash
git add web/index.html web/app.js web/styles.css
git commit -m "feat(app): lineup status banner from data.json meta"
```

---

## Block C — Kalender-Reminder (ICS)

### Task C1: Europe/Berlin-Zeitzone im ICS + generischer Download

**Files:**
- Modify: `web/app.js:561-584` (ICS-Block)

- [ ] **Step 1: VTIMEZONE + TZID in `buildICS`**

Ersetze in `web/app.js` die Funktion `buildICS` (Zeilen 564-574) mit:
```js
const ICS_VTZ = [
  "BEGIN:VTIMEZONE", "TZID:Europe/Berlin",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST",
  "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET",
  "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
  "END:VTIMEZONE",
];
function buildICS(acts) {
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Discover Fusion//Timetable//EN", "CALSCALE:GREGORIAN", ...ICS_VTZ];
  for (const a of acts) {
    const s = a.set; const fname = (FLOORS[s.floor] || {}).name || s.floor;
    L.push("BEGIN:VEVENT", "UID:" + a.slug + "@discover-fusion",
      "DTSTART;TZID=Europe/Berlin:" + icsDT(s.date, s.start),
      "DTEND;TZID=Europe/Berlin:" + icsDT(s.date, s.end),
      "SUMMARY:" + icsEsc(a.name + " — " + fname), "LOCATION:" + icsEsc(fname),
      "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc(a.name + " startet gleich · " + fname), "END:VALARM", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.join("\r\n");
}
```

- [ ] **Step 2: Download generalisieren (Einzel- + Sammel-Export)**

Ersetze in `web/app.js` die Funktion `downloadICS` (Zeilen 575-584) mit:
```js
function downloadICSBlob(acts, filename) {
  if (!acts.length) return;
  const blob = new Blob([buildICS(acts)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function downloadICS() { downloadICSBlob(ALL.filter((a) => FAVS.has(a.slug) && a.set), "discover-fusion.ics"); }
```

- [ ] **Step 3: Verifizieren (manuell)**

Seite laden, einen Act favorisieren (Sample-Timetable gibt allen Music-Acts ein `set`), Tab „Mein Plan" → „Kalender (.ics)" klicken, Datei öffnen.
Expected: Inhalt enthält `BEGIN:VTIMEZONE`, `TZID:Europe/Berlin`, und `DTSTART;TZID=Europe/Berlin:20260...`.

- [ ] **Step 4: Commit**

```bash
git add web/app.js
git commit -m "feat(ics): embed Europe/Berlin VTIMEZONE + reusable single/all export"
```

### Task C2: Per-Act-Reminder + „keine Zeiten"-Hinweis im Modal

**Files:**
- Modify: `web/app.js` (i18n + `openModal` nach Zeile 791)
- Modify: `web/styles.css` (`.modal-remind`, `.modal-note`)

- [ ] **Step 1: i18n-Keys ergänzen**

Im DE-Objekt (bei den anderen Modal-Keys, z.B. neben `add_plan`):
```js
    remind_btn: "🗓 Erinnern",
    remind_done: "Im Kalender gespeichert",
    no_set_note: "Spielzeiten kommen mit dem 2026-Lineup.",
```
Im EN-Objekt:
```js
    remind_btn: "🗓 Remind me",
    remind_done: "Saved to calendar",
    no_set_note: "Set times arrive with the 2026 line-up.",
```

- [ ] **Step 2: Button/Hinweis in `openModal` einfügen**

Füge in `web/app.js` direkt nach `panel.appendChild(mfav);` (Zeile 791) ein:
```js
  if (act.set) {
    const rem = el("button", "modal-remind", t("remind_btn")); rem.type = "button";
    rem.onclick = () => { downloadICSBlob([act], act.slug + ".ics"); toast(t("remind_done")); };
    panel.appendChild(rem);
  } else if (act.is_music) {
    panel.appendChild(el("p", "modal-note", t("no_set_note")));
  }
```

- [ ] **Step 3: Styles ergänzen**

Füge am Ende von `web/styles.css` hinzu:
```css
.modal-remind {
  display: inline-block; margin-left: var(--sp-3); min-height: 44px;
  font-family: var(--font-sans); font-weight: var(--w-bold); font-size: 13px;
  color: var(--bone-2); background: transparent;
  border: var(--bw-rule) solid var(--line-2); padding: 0 var(--sp-4); cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.modal-remind:hover { border-color: var(--ochre); color: var(--ochre); }
.modal-note { font-family: var(--font-mono); font-size: var(--fs-meta); color: var(--text-muted); margin: var(--sp-3) 0 0; }
```

- [ ] **Step 4: Verifizieren (manuell)**

Act-Modal öffnen (Music-Act mit Sample-Set) → „🗓 Erinnern" sichtbar, Klick lädt `<slug>.ics` mit genau einem VEVENT. Bei `TT`-Status sample haben alle Music-Acts ein Set; um den Hinweis zu sehen, in DevTools `delete act.set` vor `openModal` simulieren.

- [ ] **Step 5: Commit**

```bash
git add web/app.js web/styles.css
git commit -m "feat(ics): per-act calendar reminder button + graceful no-set note"
```

---

## Block B — Mobile-Responsiveness

> Verifikation jeweils manuell in DevTools-Geräteansicht bei **360×740** und **390×844** (iPhone). Kriterium: kein horizontaler Scroll, Tap-Targets ≥44px, Bedienelemente in Daumen-Reichweite.

### Task B1: Bottom-Navigation auf Phones

**Files:**
- Modify: `web/styles.css` (`@media (max-width: 640px)`-Block, ~357-368)

- [ ] **Step 1: Tab-Leiste zur Bottom-Nav umbauen**

Ersetze im bestehenden `@media (max-width: 640px)`-Block (styles.css:357-368) die `.tabs`- und `.tab`-Regeln:
```css
  .tabs { gap: 4px; overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 2px; }
  .tab { padding: 7px 11px; font-size: 11px; white-space: nowrap; }
```
mit:
```css
  .tabs {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: var(--z-overlay);
    margin: 0; gap: 0; overflow: visible;
    background: var(--surface-card); border-top: var(--bw-rule) solid var(--line-2);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .tab {
    flex: 1 1 0; min-width: 0; min-height: 48px; padding: 8px 4px;
    font-size: 11px; white-space: nowrap; text-align: center;
    border: none; border-radius: 0; background: transparent;
  }
  .tab.active { background: transparent; color: var(--ochre); box-shadow: inset 0 2px 0 var(--ochre); }
```

- [ ] **Step 2: Platz unter dem Content schaffen**

Füge in denselben `@media (max-width: 640px)`-Block hinzu:
```css
  body { padding-bottom: calc(56px + env(safe-area-inset-bottom)); }
```

- [ ] **Step 3: Verifizieren (manuell)**

DevTools 390×844: Tabs kleben als Leiste unten, voller Breite, gleichmäßig verteilt; aktiver Tab ochre; Footer/Content werden nicht verdeckt.

- [ ] **Step 4: Commit**

```bash
git add web/styles.css
git commit -m "feat(mobile): bottom navigation for tabs on phones"
```

### Task B2: Safe-Area-Insets + vollflächiges Modal

**Files:**
- Modify: `web/styles.css` (`@media (max-width: 640px)`-Block)

- [ ] **Step 1: Safe-Area oben + Modal als Vollbild-Sheet**

Ersetze im `@media (max-width: 640px)`-Block die bestehende Modal-Regel:
```css
  .modal-panel { width: 100%; border-left: none; padding: var(--sp-6) var(--sp-4) var(--sp-8); }
```
mit:
```css
  .site-header > .inner { padding-top: calc(var(--sp-5) + env(safe-area-inset-top)); }
  .modal-panel {
    position: absolute; inset: 0; width: 100%; height: 100%; max-height: 100%;
    border-left: none; overflow-y: auto;
    padding: calc(var(--sp-6) + env(safe-area-inset-top)) var(--sp-4) calc(var(--sp-8) + env(safe-area-inset-bottom));
  }
```

- [ ] **Step 2: Verifizieren (manuell)**

390×844: Act-Modal füllt den Screen, scrollt intern, „×" gut erreichbar; oben kein Inhalt hinter der Notch.

- [ ] **Step 3: Commit**

```bash
git add web/styles.css
git commit -m "feat(mobile): safe-area insets + full-screen act modal"
```

### Task B3: Filter als Bottom-Sheet + größere Tap-Targets

**Files:**
- Modify: `web/styles.css` (`@media (max-width: 640px)`-Block)

- [ ] **Step 1: Filter-Panel mobil als Sheet, Touch-Targets vergrößern**

Füge im `@media (max-width: 640px)`-Block hinzu:
```css
  /* Filter als Bottom-Sheet (Toggle setzt .filter-panel ohne .collapsed) */
  .filter-panel:not(.collapsed) {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: var(--z-overlay);
    max-height: 70vh; overflow-y: auto; margin: 0;
    background: var(--surface-card); border-top: var(--bw-rule) solid var(--line-2);
    padding: var(--sp-5) var(--sp-5) calc(var(--sp-6) + 56px + env(safe-area-inset-bottom));
  }
  .filter-grid { flex-direction: column; gap: var(--sp-5); }
  /* Tap-Targets ≥44px */
  .chip, .toggle, .filter-toggle, .fav, .modal-fav { min-height: 44px; }
  .search-field input { min-height: 44px; }
```

- [ ] **Step 2: Verifizieren (manuell)**

390×844, Tab „Acts": „Filter" tippen → Panel fährt als Sheet von unten herein, scrollt, Chips groß genug; erneut tippen schließt es. Buttons/Chips ≥44px hoch.

- [ ] **Step 3: Commit**

```bash
git add web/styles.css
git commit -m "feat(mobile): filter bottom-sheet + 44px tap targets"
```

### Task B4: apple-touch-icon + Overflow-Gegencheck

**Files:**
- Modify: `web/index.html` (`<head>`)

- [ ] **Step 1: apple-touch-icon ergänzen**

Füge in `web/index.html` nach Zeile 9 (`<link rel="manifest" …>`) ein:
```html
  <link rel="apple-touch-icon" href="design/assets/logo-wordmark.svg" />
  <link rel="icon" href="design/assets/logo-wordmark.svg" type="image/svg+xml" />
```

- [ ] **Step 2: Verifizieren (manuell)**

360×740 alle Tabs durchklicken: kein horizontaler Scrollbalken; Treemap (Übersicht) bleibt innerhalb der Breite (scrollt vertikal, nicht horizontal).

- [ ] **Step 3: Commit**

```bash
git add web/index.html
git commit -m "feat(mobile): apple-touch-icon + favicon"
```

---

## Block E — Hosting/CI (GitHub Pages via Actions)

### Task E1: CI-Robustheit der Pipeline absichern

**Files:**
- Modify: `fusion/cli.py` (Enrichment/Links/Similar dürfen den Build nicht abbrechen)

- [ ] **Step 1: Anreicherungs-Schritte tolerant machen**

Ersetze in `fusion/cli.py` den Block (Zeilen ~16-22, ab `review = enrich_acts(acts)`):
```python
    review = enrich_acts(acts)
    links_added = enrich_links(acts)
    compute_similar(acts)
    data = build_dataset(acts, timetable_path=Path(__file__).resolve().parent.parent / "web" / "timetable.json")
    write_dataset(data)
```
mit:
```python
    try:
        review = enrich_acts(acts)
    except Exception as e:  # noqa: BLE001 — CI darf an Bandcamp-Blocks nicht sterben
        print(f"WARN enrich skipped: {e}")
        review = {"enriched": 0, "unmapped_tag_counts": {}}
    try:
        links_added = enrich_links(acts)
    except Exception as e:  # noqa: BLE001
        print(f"WARN links skipped: {e}")
        links_added = {"added_spotify": 0, "added_soundcloud": 0}
    try:
        compute_similar(acts)
    except Exception as e:  # noqa: BLE001
        print(f"WARN similar skipped: {e}")
    data = build_dataset(acts, timetable_path=Path(__file__).resolve().parent.parent / "web" / "timetable.json")
    write_dataset(data)
```

- [ ] **Step 2: Verifizieren — Tests bleiben grün**

Run: `uv run pytest -q`
Expected: PASS (alle bestehenden + neue Tests).

- [ ] **Step 3: Lokaler Voll-Lauf erzeugt data.json mit meta**

Run: `uv run python -m fusion.cli`
Run: `python -c "import json; d=json.load(open('web/data.json')); print(d['meta'])"`
Expected: `{'generated_at': ..., 'timetable_available': False, 'season': None}`

- [ ] **Step 4: Commit**

```bash
git add fusion/cli.py
git commit -m "fix(pipeline): tolerate enrich/links/similar failures in CI builds"
```

### Task E2: GitHub-Actions-Workflow für Pages-Deploy

**Files:**
- Create: `.github/workflows/deploy.yml`

- [ ] **Step 1: Workflow-Datei anlegen**

Erstelle `.github/workflows/deploy.yml`:
```yaml
name: Build & Deploy (Pages)

on:
  push:
    branches: [main]
  schedule:
    - cron: "30 6 * * *"   # täglich nach dem Release-Watcher (06:00 UTC)
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build-deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v5
      - name: Build dataset
        run: uv run python -m fusion.cli
      - name: Verify data.json exists
        run: test -s web/data.json
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: web
      - id: deploy
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Verifizieren (lokal, Syntax/Logik)**

Run: `python -c "import yaml,sys; yaml.safe_load(open('.github/workflows/deploy.yml')); print('yaml ok')"`
Expected: `yaml ok`
(Hinweis: ist `pyyaml` nicht da, stattdessen `uv run python -c "import yaml; ..."` oder Schritt überspringen — Validierung erfolgt dann beim ersten Actions-Lauf.)

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/deploy.yml
git commit -m "ci: build data.json in CI and deploy web/ to GitHub Pages"
```

### Task E3: Branch mergen, Pages aktivieren, Live-Lauf prüfen (manuell)

**Files:** keine (Repo-/GitHub-Konfiguration)

- [ ] **Step 1: Feature-Branch nach main bringen**

```bash
git checkout main
git merge --no-ff feature/fusion-mobile-reminders -m "merge: Discover Fusion re-brand, mobile, reminders, lineup status, Pages deploy"
git push origin main
```

- [ ] **Step 2: GitHub Pages auf „Actions" stellen**

Auf github.com/jqttk/fusion → Settings → Pages → „Build and deployment" → Source: **GitHub Actions**. (Einmalig.)

- [ ] **Step 3: Workflow-Lauf prüfen**

Run: `gh run list --workflow "Build & Deploy (Pages)" --limit 1`
Erwartung: jüngster Lauf `completed/success`. Bei Fehler: `gh run view --log-failed`.

- [ ] **Step 4: Live verifizieren (manuell, Handy)**

`https://jqttk.github.io/fusion/` am Handy öffnen → Fusion-Branding sichtbar, Status-Banner erscheint, Bottom-Nav, Act-Modal vollflächig, „🗓 Erinnern" lädt .ics, Kalender erinnert. PWA „zum Startbildschirm" installieren.

- [ ] **Step 5: Status festhalten**

Memory `fusion-sonic-companion` aktualisieren: gehostet (unlisted) auf GitHub Pages via Actions; Reminder=ICS; Lineup-Status-Banner aus `data.json.meta`; Branding wieder Discover Fusion.

---

## Self-Review (vom Plan-Autor ausgefüllt)

**Spec-Abdeckung:**
- Block A (Branding-Rückbau, legal raus, Oswald bleibt) → Tasks A1–A4 ✓
- Block B (Mobil: Bottom-Nav, Safe-Area, Modal, Filter-Sheet, Tap-Targets) → Tasks B1–B4 ✓
- Block C (ICS-Reminder, Berlin-TZ, per-Act + alle, graceful) → Tasks C1–C2 ✓
- Block D (`meta` in Pipeline, Status-Banner) → Tasks D1–D2 ✓
- Block E (CI-Build, Pages-Deploy, data.json out-of-repo, Robustheit) → Tasks E1–E3 ✓

**Platzhalter-Scan:** kein TBD/TODO; alle Code-Schritte mit vollständigem Code. ✓

**Typ-/Namens-Konsistenz:** `build_dataset(acts, timetable_path=…)`, `meta.{generated_at,timetable_available,season}`, JS `META`, `renderStatusBanner`, `fmtDate`, `downloadICSBlob`, `buildICS`, `ICS_VTZ` — über Tasks hinweg konsistent verwendet. ✓

**Anmerkung Scope:** `data.json` ist bereits gitignored (bleibt es) → CI erzeugt es, kein Repo-Commit nötig; passt zu Block E. Relative Pfade in der App verifiziert → Pages-Subpfad `/fusion/` bricht nicht.
