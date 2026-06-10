# Discover Fusion — Mobile, Kalender-Reminder & Lineup-Status

**Date:** 2026-06-10
**Status:** Design (approved in brainstorming)
**Repo:** `C:\Users\qttkj\PRIVAT\fusion` · github.com/jqttk/fusion

## Kontext & Ziel

Die App (zuletzt neutral als „Soundmap" gebrandet, für ein geplantes öffentliches Hosting) soll **privat** weiterlaufen. Drei Funktionsziele treiben diese Runde:

1. **Optimal mobil** — die Seite ist ein Handy-Begleiter; Touch/Responsiveness haben Priorität.
2. **Reminder** — erinnert *dass und wann* favorisierte Acts spielen.
3. **Lineup-Check** — zeigt, ob das offizielle 2026-Lineup schon online ist.

Dazu kommt der **Marken-Rückbau** Soundmap → Fusion und die Erkenntnis, dass die App **unlisted gehostet** sein muss, damit frische Daten + Status das Handy erreichen.

Bestehender Stand: statische Vanilla-JS-PWA, Python-Pipeline → `web/data.json`; Favoriten (localStorage); Now/Next-Widget; `timetable.json` (Sample); Cloud-Release-Watcher-Routine (`trig_01JoMarQjyA7vP51Ki8r7Rb1`, täglich 06:00 UTC). Das offizielle 2026-Lineup war zum Designzeitpunkt **noch nicht live**.

## Entscheidungen (aus Brainstorming)

- **Reminder-Mechanismus:** Kalender/ICS (native Handy-Kalender-App erinnert, offline, App muss nicht offen sein). Kein Push-Backend.
- **Lineup-Check:** Cloud-Routine + täglicher CI-Build erkennen den Release; die App **zeigt** den Status (kein In-App-Live-Fetch, CORS).
- **Zugang/Delivery:** **Unlisted GitHub-Pages-Hosting**; `data.json` wird in CI erzeugt und **nicht** ins Git committet.
- **Branding:** Fusion-Identität zurück (ФУЗИОН-Wordmark, „Discover Fusion"), Disclaimer raus, **Oswald-Headings + CSP + self-hosted Fonts + a11y-Fix bleiben**.
- **`legal.html`:** komplett entfernen.
- **Architektur-Approach:** ① GitHub Actions macht alles (Build + Deploy); Cloud-Routine bleibt nur als Push-Alarm.

## Architektur-Überblick

```
┌─ Pipeline (Python, fusion/cli.py) ──────────────┐
│ fetch → parse → enrich → links → similar → build │
│   schreibt web/data.json INKL. meta-Block        │
└──────────────────────────────────────────────────┘
            ▲                         │
            │ läuft in                ▼
┌─ GitHub Actions (.github/workflows/deploy.yml) ──┐
│  on: push(main) | schedule(daily) | dispatch     │
│  setup uv → run pipeline → upload web/ artifact   │
│  → deploy-pages   (data.json nie im Git)          │
└──────────────────────────────────────────────────┘
            │ veröffentlicht
            ▼
┌─ GitHub Pages (unlisted: jqttk.github.io/fusion/)┐
│  statische PWA, relative Pfade, SW-Cache          │
│  liest data.json.meta → Status-Banner             │
│  Favoriten → ICS-Export → Handy-Kalender          │
└──────────────────────────────────────────────────┘

Cloud-Routine (separat): täglich 06:00 UTC → erkennt 2026-Release
  → Push-Alarm an den Nutzer ("Lineup ist live!"). Triggert KEIN Git.
```

Die App bleibt rein statisch mit **relativen Pfaden** (verifiziert: `./`, `data.json`, `sw.js`, `design/…`; manifest `start_url`/`scope` = `"./"`), daher funktioniert der Pages-Subpfad `/fusion/` ohne Bruch.

## Komponenten

### A) Fusion-Rückbau (mechanisch)
**Zweck:** Marke Soundmap → Discover Fusion; Verbesserungen behalten.

- `web/index.html`: `<title>` → `Discover Fusion · ФУЗИОН`; Wordmark-`<img>` (ФУЗИОН-SVG) statt `<div class="wordmark-text">`; Kicker `★ Discover Fusion`; Disclaimer-Footer entfernen, alten Footer wiederherstellen (ohne `legal.html`-Link).
- `web/design/assets/logo-wordmark.svg`: aus Commit `9691600` wiederherstellen; neutrales `icon.svg` darf bleiben oder wird durch Wordmark-Favicon ersetzt (Detail im Plan).
- `web/manifest.json`: `name`/`short_name` → „Discover Fusion"; `description` → Fusion-Variante; Icon-Eintrag auf Wordmark/Fusion-Icon.
- `web/sw.js`: Cache-Name `soundmap-v6` → `discover-fusion-v7`; `legal.html` (falls im Cache-Array) entfernen.
- **`web/legal.html` löschen** + alle Referenzen.
- **Behalten:** self-hosted Fonts inkl. Oswald-Headings, CSP-Meta, `--ash-2`-Kontrast-Fix, `LICENSE`.

**Abhängt von:** nichts. **Schnittstelle:** rein visuell/Metadaten.

### B) Mobile-Responsiveness (Schwerpunkt)
**Zweck:** erstklassiger Handy-Begleiter.

- **Bottom-Nav** auf Phones (Tabs Übersicht/Acts/Entdecken/Plan in Daumen-Reichweite), Top-Tabs auf Desktop.
- **Act-Modal vollflächig** auf Mobile (Sheet von unten / Fullscreen), klar schließbar.
- **Filter als Bottom-Sheet/Drawer** statt gequetschter Inline-Leiste.
- **Treemap** auf kleinem Screen: scrollbar/vereinfacht statt unleserlich gestaucht.
- **Tap-Targets ≥ 44×44px**; ausreichende Abstände.
- **`viewport-fit=cover`** + `env(safe-area-inset-*)` (Notch/Home-Indicator) auf Header, Bottom-Nav, Sheets.
- **Sticky Now/Next** im sichtbaren Bereich.
- **Kein horizontaler Overflow** bei 320–430px Breite; Typo/Spacing-Skala mobil geprüft.
- `apple-touch-icon`, `theme-color` für saubere PWA-Installation iOS/Android.

**Verifikation:** echte Mobile-Viewports (z.B. 360×740, 390×844) — Verhalten beobachten, nicht nur Optik.
**Abhängt von:** A (Branding-Markup steht). **Schnittstelle:** CSS + kleinere JS-Layoutschalter.

### C) Kalender-Reminder (ICS)
**Zweck:** Handy erinnert an Set-Zeiten favorisierter Acts.

- Modul `web/ics.js` (oder Funktion in `app.js`): erzeugt **VCALENDAR** mit **VEVENT je Act** (`SUMMARY`, `DTSTART`/`DTEND`, `LOCATION`=Bühne, `DESCRIPTION`) + **VALARM** (`TRIGGER:-PT15M`, `ACTION:DISPLAY`).
- **Zeitzone Europe/Berlin** via eingebettetes `VTIMEZONE` (CET/CEST) — keine schwebenden Zeiten.
- Zwei Einstiege: pro Act **„🗓 Erinnern"** (Einzel-`.ics`) und **„Alle Favoriten in den Kalender"** (Sammel-`.ics`).
- Client-seitig erzeugt, als `text/calendar`-Blob heruntergeladen → öffnet native Kalender-App.
- **Graceful ohne Zeiten:** fehlt für einen Act eine Set-Zeit (2026 noch nicht live), ist er favorisierbar, zeigt aber „Zeiten kommen mit dem 2026-Lineup" statt Erinnern-Button. Der Sammel-Export überspringt zeitlose Acts (mit Hinweis, wie viele übersprungen wurden — kein stilles Verschlucken).
- **Datenquelle der Zeiten:** das Timetable-Modell (heute `timetable.json` Sample; künftig 2026-Daten in `data.json`/Timetable). Set-Zeit, Bühne, Datum pro Act.
- Default-Vorlauf **15 Min**; spätere Wahl 0/15/30 ist optional (YAGNI: jetzt fest 15).

**Abhängt von:** Timetable-Daten + Favoriten (localStorage). **Schnittstelle:** `buildIcs(acts, opts) → Blob`.

### D) Lineup-Status & Datenfrische
**Zweck:** „Ist 2026 schon online?" sichtbar machen + Frische zeigen.

- **Pipeline:** `build_dataset` ergänzt `data.json` um `meta`:
  ```json
  "meta": { "generated_at": "<ISO-UTC>", "lineup_year": 2025, "timetable_available": false }
  ```
  `lineup_year`/`timetable_available` aus der Erkennung (gleiche Logik wie die Release-Watcher-Routine: 2026-Timetable erreichbar/Programm zeigt 2026).
- **App:** liest `data.json.meta` und rendert oben einen **Status-Banner**:
  - 2026 live → „✓ Das 2026-Lineup ist online!" (einmal feierlich, danach dezent).
  - sonst → „Aktuell: 2025-Lineup · zuletzt geprüft am `<generated_at>`".
- `generated_at` wird bei jedem CI-Build gesetzt → reflektiert die tägliche Aktualität.

**Abhängt von:** Pipeline + CI (frische Daten). **Schnittstelle:** `meta`-Feld in `data.json`.

### E) Hosting/CI (Enabler für C & D)
**Zweck:** unlisted Auslieferung + tägliche Selbst-Aktualisierung; `data.json` bleibt aus dem Git.

- `.github/workflows/deploy.yml`:
  - `on: push` (main), `schedule` (täglich, nach 06:00 UTC), `workflow_dispatch`.
  - Jobs: checkout → `astral-sh/setup-uv` → `uv run python -m fusion.cli` (erzeugt `web/data.json` inkl. `meta`) → `actions/upload-pages-artifact` (Pfad `web/`) → `actions/deploy-pages`.
  - Permissions: `pages: write`, `id-token: write`.
- **GitHub Pages**: Source = „GitHub Actions". URL `https://jqttk.github.io/fusion/` (unlisted, nicht beworben).
- **Robustheit:** schlägt die Bandcamp-Anreicherung in CI teilweise fehl, baut die Pipeline trotzdem mit Phase-1-Daten + erfolgreicher Anreicherung weiter (Enrichment-Fehler dürfen den Build nicht abbrechen — im Plan absichern/prüfen).

**Abhängt von:** lauffähige Pipeline in CI. **Offen/Plan:** prüfen, ob `enrich`/`fetch` in CI Cloudflare-Blocks bekommen; ggf. tolerant machen.

## Datenfluss

1. CI (Cron/Push) startet die Pipeline → `web/data.json` (Acts + Links + Similar + **`meta`**).
2. CI lädt `web/` als Pages-Artefakt hoch → deploy.
3. Nutzer öffnet `jqttk.github.io/fusion/` am Handy (PWA installierbar).
4. App lädt `data.json` (+ Timetable) → rendert Bottom-Nav-UI + **Status-Banner** aus `meta`.
5. Nutzer favorisiert Acts (localStorage) → **ICS-Export** → Handy-Kalender erinnert (−15 Min).
6. Parallel: Cloud-Routine erkennt 2026-Release → **Push-Alarm an den Nutzer**.

## Fehlerbehandlung

- **Keine Set-Zeiten (2026 nicht live):** Erinnern-UI ausgeblendet, klarer Hinweistext; Sammel-Export zählt übersprungene Acts.
- **`meta` fehlt** (alte `data.json`): Banner fällt auf neutralen „Stand unbekannt"-Zustand zurück, App funktioniert weiter.
- **Offline:** SW-Cache liefert App + letzte `data.json`; ICS-Erzeugung ist rein clientseitig, funktioniert offline.
- **CI-Scrape teildefekt:** Build degradiert (Phase-1 + Teil-Anreicherung), bricht nicht ab.
- **Pages-Subpfad:** ausschließlich relative Pfade (verifiziert) → kein Bruch unter `/fusion/`.

## Testing

- **Pipeline-Unit:** `meta`-Block korrekt (Felder, Typen, `generated_at` als gültiges ISO-UTC). Bestehende Tests grün halten.
- **ICS-Unit:** `buildIcs` erzeugt valides VCALENDAR (VEVENT/VALARM/VTIMEZONE), korrekte Europe/Berlin-Zeiten, überspringt zeitlose Acts. Gegen RFC-5545-Grundregeln prüfen.
- **Branding-Check:** kein „Soundmap"/Disclaimer mehr im Markup; ФУЗИОН-Wordmark + Titel vorhanden; `legal.html` weg.
- **Responsiveness:** Mobile-Viewports manuell verifizieren (Bottom-Nav, Modal, Sheet, Safe-Areas, kein Overflow).
- **CI-Smoke:** Workflow läuft durch, Artefakt enthält `data.json`.

## Nicht in Scope (YAGNI / später)

- Push-Notifications / Push-Backend.
- In-App-Live-Fetch des offiziellen Programms (CORS).
- Wähbare Reminder-Vorlaufzeit (erst fix 15 Min).
- Auth-gegated „echtes" Privat-Hosting (unlisted reicht).
- Die noch offenen Backlog-Features (Beyond Music/Sektoren, Freunde-Rendezvous, Pre-Hype-Playlists, Taxonomy-Wachstum) — separate Runden.

## Build-Reihenfolge (für die Plan-Phase)

1. **A** Fusion-Rückbau (entkoppelt, schnell, schafft sauberes Markup).
2. **D** `meta` in Pipeline + Status-Banner (kleine, testbare Einheit).
3. **C** ICS-Reminder (auf Timetable + Favoriten).
4. **B** Mobile-Responsiveness (auf finalem Markup A–C).
5. **E** CI/Pages-Deploy (bündelt alles; zuletzt, weil es A–D voraussetzt).
