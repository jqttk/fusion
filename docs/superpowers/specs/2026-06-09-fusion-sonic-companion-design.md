# Fusion Sonic Companion — Design Spec

**Datum:** 2026-06-09
**Status:** Design abgenommen, bereit für Implementierungsplanung
**Autor:** Josh + Claude (Brainstorming)

---

## 1. Zweck & Vision

Eine persönliche, offline-fähige **Begleitung für das Fusion Festival**, die das offizielle
Programm (https://fusion-festival.de/de/program) nimmt, jeden Musik-Act **feinkörnig nach
Genre** kategorisiert und mit **geschätztem BPM (genre-typisch) + Stimmung** anreichert,
und das Ganze als durchsuchbares Dashboard mit Plattform-Links (SoundCloud, Bandcamp,
Spotify, YouTube …) darstellt.

Das Tool bedient bewusst **vier Nutzungen gleichzeitig**:

1. **Vorab entdecken & Liste bauen** — vor dem Festival nach Genre/BPM stöbern, Favoriten sammeln.
2. **Vor Ort schnell entscheiden** — mobil, offline nachschlagen, welcher Act/Floor zur Stimmung passt.
3. **Großer Überblick / Daten-Map** — visuelle Gesamtkarte der musikalischen Landschaft (Genre-Verteilung, Cluster).
4. **Tech-Projekt** — saubere, re-runnbare Scraping-/Anreicherungs-Pipeline; Lern- und Coolness-Faktor zählt mit.

### Erfolgskriterien
- Aus der Programmseite entsteht automatisiert ein vollständiger, angereicherter Datensatz.
- Mindestens **feines Genre** für die große Mehrheit der Musik-Acts.
- **Geschätztes BPM** (genre-typisch, durch BPM aus Tags/Titeln überschrieben wo vorhanden), ehrlich als „ca." markiert.
- Eine Dashboard-App, die **offline auf dem Handy** funktioniert.
- Pipeline ist **re-runnbar** und erkennt Line-up-Änderungen per Diff.

---

## 2. Scope

**Im Fokus (volle Tiefe):** Musik-Acts — Typen `Band`, `DJ`, `Live Act` (und verwandte Musik-Typen).
Diese bekommen Genre + Sonic Profile.

**Mitgenommen, jetzt angereichert (Beyond Music, Abschnitt 14.1):** Nicht-Musik (`Theater`, `Film`,
`Workshop`, `Lesung`, `Performance`, `Visuals & Optics`, `Neuer/Zeitgenössischer Zirkus`, `Walk Act`,
`Talk`, `Others`) werden zu **filterbaren Cards** mit Name, Typ, Links, **Blurb**, **Vibe-Sub-Tags**
und **Area** — weiterhin **ohne** Genre/BPM (keine Audio-Analyse).

**Explizit raus (vorerst):**
- Stundenplan / Floor-Zuordnung: **vor** 2026-Release nicht verfügbar; kommt additiv via offiziellem Connector (Abschnitt 3.1).
- Account-/Login-pflichtige Datenquellen.
- **Audio-Download & -Analyse** — BPM/Energie werden geschätzt statt gemessen (Abschnitt 4).

---

## 3. Datenquelle — Realität der Programmseite

`https://fusion-festival.de/de/program` liefert:
- ~500+ Acts, alphabetisch.
- Filterbar nach **Act-Typ** (Band, DJ, Live Act, Theater, Film, Workshop, Visuals, Zirkus, …) —
  **nicht** nach Musik-Genre.
- Pro Act meist externe Links: **Spotify, SoundCloud, Bandcamp, YouTube, Instagram, Website**.
- Inhalt im Wesentlichen statisch (alphabetische Liste); Parsing ohne Headless-Browser
  voraussichtlich möglich — in Stufe 1 zu verifizieren (ggf. interne JSON-API der Seite prüfen).

**Konsequenz:** Genre und BPM stehen **nicht** auf der Seite. Genre wird aus den verlinkten
Plattformen (Tags) angereichert; **BPM wird genre-typisch geschätzt** und durch BPM aus Tags/Titeln
überschrieben, wo Producer es selbst angeben — keine Audio-Analyse (siehe Abschnitt 4).

### 3.1 Datenquellen-Strategie: offizielle Fusion-Daten zuerst

Die Fusion betreibt selbst eine **offizielle Timetable-PWA** (`timetable.fusion-festival.de`,
React, offline-fähig). Analyse des 2025-Stands zeigt ein **sauberes, strukturiertes Datenmodell**:
`floors`, `artists`, `timetable` mit `artistId`, `startTime`, `endTime` (= **Act ↔ Floor ↔
Set-Zeit**), eine **MapLibre-Karte** (⇒ **Stage-Koordinaten** vorhanden) und einen **Live-Ops-Feed**
(`/info.json`: Shuttle-/Bassliner-Status).

**Entscheidung:** Sobald die Fusion die Daten für **2026** veröffentlicht, werden die **offiziellen
Feeds das saubere Rückgrat** (Acts, Floors, Set-Zeiten, Stage-Koordinaten, Live-Status). Unsere
**Anreicherung** (feines Genre, geschätztes BPM, Stimmung, Ähnlichkeit) ist die **Mehrwert-Schicht
obendrauf**, gematcht über die **offiziellen Act-Identitäten** der Fusion (deren Name/ID ist
kanonisch). Die offizielle App selbst hat **kein** Genre/BPM/Discovery — genau dort liegt unser Mehrwert.

**Zeitplan (Entscheidung):** Der **Offizielle-Daten-Connector wird erst beim 2026-Release gebaut**
(der Endpunkt wird zur Laufzeit dynamisch geladen, nicht als statische Datei — exakter URL wird an
der dann laufenden 2026-App identifiziert). **Bis dahin** baut das Projekt gegen die **Programm-/
Line-up-Seite** (Scraping + Enrichment, Abschnitt 4). Der Connector dockt **additiv** an; **graceful
Fallback**, solange die Timetable noch nicht draußen ist.

**Freigeschaltet, sobald 2026-Daten live:** Clash-Finder, „läuft gerade / als Nächstes",
persönlicher Stundenplan, **Laufwege + Laufzeit zwischen Stages** (aus Koordinaten), Live-Status.
→ Feature-Backlog (Abschnitt 14).

---

## 4. Architektur — 3-Stufen-Pipeline

Jede Stufe ist ein eigenständiges Skript mit klarem Input → Output, schreibt in einen lokalen
Cache und ist **einzeln re-runnbar**. **Keine Audio-Analyse** — BPM wird genre-typisch geschätzt (Stufe 2).

```
[Fusion /program]
      │  Stufe 1: Scrape
      ▼
 acts.raw.json  (name, type, links, blurb, area)
      │  Stufe 2: Anreicherung  (Genre-Tags + BPM-/Energie-Schätzung)
      ▼
 acts.enriched.json  (+ genres_fine, genre_family, mood, bpm~, energy~)
      │  Stufe 3: Build
      ▼
 data.json  +  Dashboard-Web-App (statisch, offline-fähig)
```

### Stufe 1 — Scrape
Programmseite holen (mit Caching des rohen HTML), Acts parsen: `name`, `type`, alle externen Links —
**plus Act-Detail/Blurb** (für Beyond Music) und **Area/Bühne**, wo der Programmtext sie exponiert
(sonst via Act→Area-Mapping, Abschnitt 14.5). Rate-limited & freundlich. Output: `acts.raw.json`.

### Stufe 2 — Anreicherung (Genre + BPM-Schätzung)
Den Links folgen und **Genre-Signale** sammeln:
- **Bandcamp**: Tags (oft szene-genau und feinkörnig) — primäre Quelle.
- **SoundCloud**: Track-/Profil-Genre + Tags; **BPM in Tags/Titeln** (wo Producer es angeben) als starkes BPM-Signal mitnehmen.
- **Spotify**: Artist-Genres als Fallback (breiter, gröber).
Rohe Tags werden über eine **Mapping-Tabelle** auf kanonische feine Genres + **Familie** normalisiert.

**BPM-/Energie-Schätzung (statt Audio-Analyse):** Aus dem (Sub-)Genre wird ein **genre-typischer
BPM-Wert + Spanne** abgeleitet (z.B. dub techno ~120–125, dnb ~170–175, dub/roots ~70–90) sowie eine
grobe **Energie-Stufe**. Liegt ein **BPM aus Tags/Titel** vor, **überschreibt** er die Schätzung
(`source: tag`), sonst `source: genre`; ohne Genre-Match `source: none`. Alles ehrlich als „ca." markiert.
Output: `acts.enriched.json`.

### Stufe 3 — Build
Alles zusammenführen + **Aggregat-Statistiken** berechnen (Genre-/Sub-Genre-Verteilung,
Familien-Hierarchie für die Landkarte, Counts). Berechnet außerdem **Act-Ähnlichkeiten**
(Genre-Familie/Sub-Genre + BPM-Nähe + Energie-Stufe) für „Andere Leute hören auch", bevorzugt
**innerhalb des Line-ups**. Generiert `data.json` und die statische Dashboard-App.

---

## 5. Datenmodell (pro Act)

```jsonc
{
  "name": "Abgrund",
  "slug": "abgrund",
  "type": "Live Act",          // Band | DJ | Live Act | … | (Nicht-Musik-Typen)
  "is_music": true,
  "country": "DE",             // optional, wenn ableitbar
  "links": {
    "soundcloud": "…", "bandcamp": "…", "spotify": "…",
    "youtube": "…", "instagram": "…", "web": "…"
  },
  "genres_fine": ["dub techno", "hypnotic", "leftfield"],   // kuratiert normalisiert
  "genre_family": "Techno",                                  // für die Landkarte
  "mood": ["dunkel", "treibend"],
  "bpm": { "value": 122, "range": [116, 124], "confidence": "mid", "source": "genre" }, // genre|tag|none
  "energy": "treibend",        // grobe genre-typische Stufe (ruhig|mittel|treibend|ekstatisch)
  "similar": [                 // „Andere Leute hören auch" — bevorzugt Acts aus dem Line-up
    { "name": "Donato Dozzy", "style": "hypnotic techno", "bpm": 126, "in_lineup": true }
  ],
  "area": "Turmbühne",         // Sektor/Bühne, wenn bekannt (Act→Area-Mapping, 14.5)
  "blurb": "…",                // Kurztext (v.a. Non-Music), aus Programm-Detail
  "vibe_tags": ["mitmach", "kontemplativ"],  // Non-Music-Vibe (Beyond Music)
  "updated_at": "2026-06-09T…"
}
```

- **Kompakt-Kern (immer vorhanden):** `name, type, links, genres_fine?, mood?`.
- **Klang-Felder (Stufe 2, geschätzt):** `bpm` (genre-typisch, von Tag überschrieben), `energy` (grobe Stufe).
- `bpm.source` ∈ `tag | genre | none`; `genre`/unsicher als „ca." zeigen, `none` als „—", **nie als gemessen faken**.
- **`similar`:** „Andere Leute hören auch" — ähnliche Acts mit Stil + BPM, bevorzugt aus dem Line-up; in Stufe 3 (Build) berechnet.
- **`area` / `blurb` / `vibe_tags`:** für Sektoren-Explorer, Zonen-Laufweg und Beyond Music; `area` ist geteilte Prerequisite (Abschnitt 14.5).

---

## 6. Caching / Re-Run / Diffing

- Lokaler Store: **SQLite** (oder strukturierte JSON-Dateien), gekeyt nach Act + Quelle.
- Re-Run **überspringt** bereits Erledigtes (gecachte Plattform-Abrufe pro Act).
- Beim erneuten Scrapen: **Diff** gegen vorherigen Stand → meldet **neue / entfernte / geänderte** Acts.
  (Wichtig, weil sich das Line-up bis zur Fusion noch ändern kann.)

---

## 7. Genre-Taxonomie

Plattform-Tags sind chaotisch (`techno`, `Techno`, `dubtechno`, `hypnotic techno` …).

- **Mapping-Tabelle** roh → kanonisches feines Genre → **Familie** (für die Treemap-Landkarte).
- Startet klein, wächst mit den echten Daten.
- **Unmapped Tags** landen in einer Review-Liste, damit die Taxonomie kuratiert wachsen kann.
- Familien (Startset, anpassbar): Techno, House, Trance/Psy, Drum & Bass / Breakbeat, Dub/Reggae,
  Ambient/Downtempo, Bass/Dubstep, Electro, Experimental/Leftfield, Live-Band/Other.

---

## 8. Output — Dashboard-Web-App

Statische App (Vanilla JS oder winziges Framework, **keine Build-Kette** nötig), liest `data.json`.
**Offline-fähig** (z.B. als PWA oder als eigenständige HTML+JSON, die aufs Handy geladen wird).

**Visuelle Richtung:** **clean & übersichtlich**, Typografie und Optik an der **Fusion-Seite**
orientiert. Look-&-Feel-Feinschliff ist eine **spätere Polish-Iteration** — *nicht* Teil von Phase 1.

**Rahmen:** Tabs (Dashboard-Struktur, Variante C):
- **Übersicht**
  - Kennzahlen (Acts gesamt / Musik / Genres / ⌀ BPM ~geschätzt~ / Top-Genres).
  - **Interaktive Genre-Landschaft** — weit aufgefächert: Familien lassen sich bis auf
    **Sub-Genres** aufklappen (drill-down/zoom). **Klick auf ein Feld filtert die Acts-Liste.**
    (Hierarchische, klickbare Treemap o.ä.)
  - *(BPM-Histogramm entfernt — kann später optional wiederkommen.)*
- **Acts** — Suche + Filter (Genre, BPM-Range, Typ), **Sonic-Profile-Karten** (Variante B mit
  Kompakt-Fallback A): Genre-Tags, **BPM „ca."** (genre-/tag-basiert), Energie-Stufe, Stimmung,
  eingebetteter Player, alle Links — und die Sektion **„Andere Leute hören auch"**: ähnliche Acts mit
  **Stil + BPM**, bevorzugt **aus dem Fusion-Line-up** (innerhalb des Festivals entdecken).
- **Mein Plan** — manuell gesammelte Favoriten (lokal gespeichert).

*Die Companion-Features (Abschnitt 14.1) erweitern diese IA — u.a. ein **Entdecken**-Bereich,
**Beyond-Music**-Tab, **Sektoren/Karte**, **Freunde/Rendezvous** und ein **Lernschleife**-Modus (pre).
Genaue Informationsarchitektur → Implementierungsplan.*

---

## 9. Tech-Stack

- **Sprache:** Python (Pipeline) — läuft lokal auf Windows.
- **Scraping:** `httpx` + `selectolax`/`BeautifulSoup` (ggf. interne JSON-API der Seite).
- **BPM/Energie:** genre-typische Schätztabelle + BPM-Parser für Tags/Titel — **keine** Audio-Libs (kein `yt-dlp`/`librosa`).
- **Store:** SQLite (oder JSON-Dateien).
- **Frontend:** statisches HTML/JS, liest `data.json`; offline-tauglich.

---

## 10. Recht / Fairness (ehrlich benannt)

- Persönliche Nutzung, **rate-limited** und freundlich gescraped, `robots`/ToS respektiert.
- **Kein Audio-Download** (BPM wird geschätzt) → die frühere ToS-Grauzone entfällt. Alles bleibt
  lokal, ausschließlich für den persönlichen Gebrauch.

---

## 11. Risiken & offene Punkte

- **Geschätztes BPM ist nur eine Näherung** (genre-typisch; bei Ambient/Live/odd-meter wenig aussagekräftig) → immer als „ca." markieren, nie als gemessen ausgeben.
- **Acts ohne Online-Präsenz** → kein Genre-Signal → BPM `none`, bleiben bei der Kompakt-Karte.
- **Floor / Timetable** sind erst mit dem offiziellen 2026-Feed da (Abschnitt 3.1). Bis dahin ist
  „Mein Plan" eine Favoriten-Liste **ohne** Set-Zeiten.
- **Offizieller Endpunkt** wird zur Laufzeit dynamisch geladen → exakter URL wird **am 2026-Release**
  identifiziert; Feed **respektvoll** (rate-limited, gecached, read-only) konsumieren.
- **„Wo sind meine Freunde" (live)** braucht Backend/Realtime → out-of-scope; stattdessen **statische
  Variante** (Treffpunkt-Pins + geteilter Plan via Link/QR).
- **Externe Genre-APIs evaluiert & verworfen (2026-06-09):** **Spotify** gibt für neue Apps **kein**
  Artist-`genres`-Feld mehr zurück (auch nicht via `/artists/{id}`); **SoundCloud**-App-Token
  (client_credentials) liefert quasi keine Tracks (1 von 45) und leere `genre`-Felder; **MusicBrainz**
  ist spärlich + falsch-matchend. → **Genre bleibt Bandcamp-only (~46 % der Musik-Acts)**. Die offiziellen
  Fusion-2026-Daten liefern Floors/Set-Zeiten/Koordinaten, **nicht** Genre. Nicht erneut versuchen.
- **Seitenstruktur kann sich ändern** → Scraper defensiv & getestet bauen.
- **Genre→BPM-Tabelle** muss gepflegt werden (Sub-Genre-Granularität bestimmt die Schätzqualität) — wächst mit der Taxonomie.

---

## 12. Build-Reihenfolge (inkrementell — früh sichtbares Ergebnis)

1. **Stufe 1 + 2 + simple Acts-Liste** (inkl. geschätztem BPM) → erste brauchbare Begleitung in ~1 Sitzung.
2. **Übersicht-Tab** (interaktive Genre-Landkarte + Statistiken).
3. **„Mein Plan" + Offline-Fundament** (PWA) fürs Handy.
4. **Companion-Schicht (Abschnitt 14.1)** — inkrementell, je eine dünne Schicht auf dem Datensatz:
   Discovery-Smarts → Pre-Listening-Lernschleife → Freunde-Rendezvous-Trio → Beyond Music +
   Sektoren-Explorer (+ Act→Area-Mapping) → Interim-Zonen-Laufweg → Pre-Hype-Playlists.
5. **Offizieller-Daten-Connector (beim 2026-Release)** — Timetable/Floors/Koordinaten ins Rückgrat →
   schaltet präzise Laufwege, Clash-Finder, Now-Playing, Stundenplan & Live-Status frei (Abschnitt 14.2).

---

## 13. Nicht-Ziele (YAGNI)

- Kein User-Account-System, **kein Backend by default** (alles lokal/statisch). Realtime-Social
  (Freunde-Live) wäre der einzige Backend-Fall — bewusst draußen; stattdessen statische Treffpunkt-Variante.
- Keine **eigene** Echtzeit-Infrastruktur; wir *konsumieren* höchstens den offiziellen Live-Feed
  (read-only), bauen ihn aber nicht selbst.
- Keine Musik-Wiedergabe-Engine eigenbau (eingebettete Plattform-Player genügen).
- **Keine Audio-Analyse / kein Track-Download** — BPM/Energie werden geschätzt (genre-typisch + Tags).

---

## 14. Companion-Features — finalisierter Scope

Ergebnis der Multi-Lens-Ideation (67 Ideen → 33 dedupliziert → getiert + Feasibility-Audit). Der
**Daten-Kern** (Abschnitt 4) bleibt Fundament; die folgenden Features sind **Präsentations-/
Content-Schichten** darauf und werden inkrementell gebaut.

### 14.1 In Scope — jetzt einplanen (offline, ohne offiziellen Feed)

**Kern (immer dabei):**
- **Offline-Fundament:** PWA-Service-Worker-Cache (App-Shell + `data.json` + statisches Karten-Asset),
  „alles für offline laden"-Button, „Nacht davor"-Checkliste. *Embeds sind NICHT offline-cachebar →
  Vorhören ist eine Pre-Festival-Aktivität.*
- **Discovery-Smarts** (reine Enrichment-Schicht): Must-See-Ranking + persönliches **Sonic-Fingerprint**-
  Taste-Profil (mit Blindspots), **Hidden-Gems** + „verpasst? hör stattdessen"-**Twin-Act** (similar-Graph),
  **BPM/Mood/Energy-Discovery-Journeys** + kuratierte Trails, **„Überrasch mich"**-Serendipity,
  **Sunrise/Sunset-Picks** (astronomisch zur Build-Zeit), **Rest-/Restore-Modus** + Tageszeit-Vibe-Guide.
- **Pre-Listening-Lernschleife** (pre): geführtes Durchhören (repräsentativer Embed) mit „gefällt/skip"
  → speist **Mein Plan**. *Braucht Embed-Resolver pro Plattform; Vorhören nur online (pre-festival).*
- **Freunde-Rendezvous-Trio** (ehrliche Backend-freie Koordination): feste **Rendezvous-Pins**
  (geteiltes Vokabular), **uhrbasiertes Wiederfind-Protokoll** + Vollbild-**Recovery-Card**,
  **QR-Plan-Handoff** (Plan Handy→Handy) + Gruppen-Plan-Overlay. → kein Friend-*Finder*, ein Friend-*Reuniter*.

**Gewählte Zusatz-Bündel:**
- **Beyond Music + Sektoren-Explorer:** Non-Music zu **filterbaren Cards** (Blurb + Vibe-Sub-Tags) +
  Erkundung nach **Fusion-Sektoren/Bühnen-Charakter**. *Prerequisite: Scraper-Erweiterung (Blurb/Detail)
  + Vibe-Tag-Vokabular + **Act→Area-Mapping** (14.5).*
- **Interim-Zonen-Laufweg:** grobe, **ehrlich als Schätzung markierte** Geh-Minuten zwischen Zonen
  („ca. 8–12 Min, anderer Sektor"). *Prerequisite: **Act→Area-Mapping** (geteilt mit Sektoren-Explorer)
  + handgepflegter Zonen-Adjacency-Graph.* Upgrade-Pfad: wird präzise mit den offiziellen Koordinaten 2026
  — gleiche UI.
- **Pre-Hype:** thematische Lineup-**Playlists** (Embed + kopierbare Trackliste) + täglicher
  **„Act des Tages"**-Countdown.

### 14.2 Via offiziellem 2026-Connector (Abschnitt 3.1, Build-Schritt 5)

Kommt mit den offiziellen Daten — **kein Hand-Authoring nötig**:
- **Präzise Laufwege/-zeiten**, **„near me"**, **„on the way"**, Zelt-/Auto-**Breadcrumb mit Route** (aus Koordinaten).
- **Clash-Finder**, **Mein-Plan-Timeline**, **„läuft gerade / als Nächstes"**, **„next set on this floor"**, Sunrise-Zeitfilter (aus Timetable).
- **Live-Status** (Shuttle etc., read-only aus `/info.json`).
- *Interim bis dahin: Zonen-Schätzung (14.1) bzw. manuelle Slot-Zeit pro Favorit.*

**Drei nutzergewünschte Features (alle gated auf Set-Zeiten/Karte):**
1. **Personalisierter Timetable** — ★-Favoriten (existiert) → **chronologische Timeline** nach Set-Zeit
   (mit Floor) + **Clash-Anzeige**. Baubar, sobald Set-Zeiten da sind.
2. **Erinnerungen ~15 Min vor Auftritt** — echtes Web-Push braucht einen **Push-Server (Backend)** →
   bewusst draußen. **Backend-freie Lösung: ICS-Kalender-Export** des persönlichen Timetables → der
   **Handy-Kalender erinnert nativ**; optional In-App-Timer (solange App offen). Braucht Set-Zeiten.
3. **Navigation/Wegbeschreibung** ("Mainstage", "Sani") — braucht den **Geländeplan mit Koordinaten**
   (offizielle Karte). Realistisch **landmark-/zonen-basiert** (GPS am Gelände unzuverlässig). Sani/
   Awareness aus Safety-Verzeichnis (14.3) bzw. offizieller Karte.

### 14.3 Backlog (nicht jetzt — nichts verloren)

- **Survival & Safety**-Bündel: Onboarding/Knigge + Bon-Rechner + Glossar, Safety-Verzeichnis
  (Awareness/Drug-Checking/Sani) + Harm-Reduction + Notfall-Karte, Packliste/Budget/Gates-Countdown,
  Lost&Found + Pfand-Tracker, Wasser-Radar + Hydration-Nudges, Gruppen-Check-in + Self-Care-Nudges.
- **Anreise/Carpool-Planer** + Bändchen-Info-Hub (teilbarer Text-Snippet).
- **Buddy-Treffpunkt-Vorschläge** aus geteiltem Geschmack (nach QR-Handoff).
- **Landingpage / Einstiegsseite** — Begrüßung + Branding vor dem Dashboard.
- **Act-Detailansicht** — Act/Karte anklicken → eigene Ansicht/Panel mit allen Infos: Sonic Profile,
  **verbundene Socials/Plattform-Links** (Instagram/Spotify/SoundCloud/Bandcamp/YouTube, ggf. mit Icons/
  Embeds), „Andere Leute hören auch", und **wann/wo sie spielen** (Set-Zeit + Floor — kommt mit dem
  offiziellen Timetable, Abschnitt 3.1/14.2; bis dahin als „noch nicht veröffentlicht" markiert).
  Kern liefert die Sonic-Profile-Karte aus Plan 2.

### 14.4 Out-of-scope (bewusst verworfen)

- **„Last Seen"-Status-Board** — QR-Austausch nur bei Ko-Lokation → veraltet sofort; vom Rendezvous-Trio ehrlicher gelöst.
- **Wetter-Snapshot** — native Wetter-Apps machen's besser, braucht Netz.
- **Echtes Live-Friend-Tracking** — GPS + Backend + Dauer-Signal, gegen die Personal-Tool-Ethik.

### 14.5 Geteilte Prerequisites (einmalig)

- **Act→Area-Mapping** (Act → Sektor/Bühne): schaltet Sektoren-Explorer **und** Zonen-Laufweg frei.
  Quelle: Programm-Blurb wo vorhanden, sonst Handkuratierung; später exakt aus offiziellen `floors`.
- **Scraper-Erweiterung** für Non-Music-Blurbs + **Vibe-Tag-Vokabular** (Beyond Music).
- **Embed-Resolver** pro Plattform (Lernschleife + Playlists).
