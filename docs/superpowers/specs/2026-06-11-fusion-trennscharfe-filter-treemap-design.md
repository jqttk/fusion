# Discover Fusion — Trennscharfe Sound-Taxonomie + Filter-Kaskade

**Date:** 2026-06-11
**Status:** Design (approved in brainstorming)
**Repo:** `C:\Users\qttkj\PRIVAT\fusion` · github.com/jqttk/fusion

## Kontext & Ziel

Die Übersicht-Treemap und die Acts-Filter sind aktuell **nicht trennscharf** und bauen **nicht aufeinander auf**. Vor dem geplanten Hosting soll die Sortier-/Filter-Architektur umgebaut werden, sodass die Genre-Blöcke klar getrennt sind und die Filter sich gegenseitig verengen.

### Diagnose (aus dem Code + echten Daten, 361 Acts)

1. **`genre_family` vermischt zwei Dimensionen — Form und Sound.** „Band/Live" ist eine *Form*, „Techno" ein *Sound*. Dadurch wird „Band/Live" ein Sammeltopf mit 72 von 114 angereicherten Acts (63 %) — Punk, Rock, Jazz, HipHop, Folk, Pop in einem Block.
2. **Familien-Priorität verursacht Fehlzuordnungen.** `_FAMILY_PRIORITY` setzt elektronische Familien über „Band/Live". Ein einzelner Tag wie `lo-fi` oder `wave` schlägt eine klare Band-Identität: „Apéro" `[lo-fi, punk, rock]` → fälschlich **Electro/IDM**; „Atom Atom" `[punk, post-punk, punk rock, wave]` → **Electro/IDM**.
3. **Vage Resttöpfe** „Electronic" (2) und „Other" (2) sind reine Rausch-Blöcke.
4. **Flache Filter ohne Kaskade.** Chip-Optionen (Typ, Energy, BPM, Sort) werden aus *allen* Acts berechnet, nie nach aktueller Auswahl verengt → 0-Treffer-Sackgassen möglich.
5. **Treemap entkoppelt.** Sie zeigt immer alles; ein Klick *ersetzt* den Filter und springt weg.

### Entscheidungen (aus Brainstorming)

- **Modell:** Facetten — Form und Sound werden **entkoppelt**. Form kommt aus `act.type` (100 % Abdeckung), `genre_family` wird **rein klangbasiert**; die Sammel-Familie „Band/Live" **verschwindet**.
- **Zuordnung:** **Tag-Mehrheit** statt fester „elektronisch-zuerst"-Priorität. Generische Tags (`electronic`, `club`) zählen **nicht** als Familien-Stimme.
- **Treemap-Umfang:** **nur Musik** (zeigt direkt die Sound-Familien → Drilldown auf Sub-Genres). Non-Music bleibt über den Typ-Filter im Acts-Tab erreichbar.
- **Kaskade:** Filter-Optionen, die mit den übrigen aktiven Filtern **0 Treffer** ergäben, werden **ausgegraut/deaktiviert** (sichtbar, nicht klickbar) — nicht ausgeblendet.
- **Coverage** (127 Musik-Acts ohne Tags) ist **nicht Teil dieses Umbaus**; sie erscheinen als „ohne Genre" und bleiben über Typ/Suche auffindbar.

## Architektur-Überblick

Zwei Schichten, klar getrennte Verantwortung:

```
┌─ Pipeline (Python) ─────────────────────────────────────────┐
│ fusion/taxonomy.py:                                          │
│   • SOUND_FAMILY: tag -> klangbasierte Familie (kein Form!)  │
│   • assign_family(tags): TAG-MEHRHEIT + Tie-Break-Priorität  │
│   • generische Tags zählen nicht als Stimme                  │
│   • FAMILY_BPM / FAMILY_ENERGY für die neuen Familien        │
│ -> schreibt act.genre_family (sound) + act.genres_fine       │
└─────────────────────────────────────────────────────────────┘
                         │ data.json (acts[].genre_family = Sound)
                         ▼
┌─ App (web/app.js) ──────────────────────────────────────────┐
│ Treemap (Übersicht, nur Musik): Sound-Familie -> Sub-Genre  │
│ Filter-Kaskade (Acts): eine geteilte filters-State;         │
│   liveOptions(group) berechnet pro Gruppe, welche Werte mit  │
│   den ÜBRIGEN aktiven Filtern >=1 Treffer geben -> Rest grau │
└─────────────────────────────────────────────────────────────┘
```

Die Form-Achse (`act.type`) existiert bereits und bleibt der Typ-Filter; sie wird **nicht** in `genre_family` codiert.

## Komponenten

### A) Sound-Taxonomie (Python `fusion/taxonomy.py`)

**Zweck:** `genre_family` rein klangbasiert + korrekte Mehrheits-Zuordnung.

**Familien-Set (Sound, ~15):**
- *Elektronisch:* `Techno`, `House`, `Trance/Psy`, `DnB/Breaks`, `Bass/Club`, `Dub/Reggae`, `Electro/IDM`, `Ambient/Downtempo`
- *Band/Akustisch (neu, ersetzt „Band/Live"):* `Punk/Rock`, `Indie/Pop`, `Metal/Hardcore`, `Jazz/Funk/Soul`, `HipHop/Rap`, `Folk/Songwriter`, `Global/World`

**Tag→Familie (Beispiel-Mapping, finalisiert im Plan anhand von `cache/unmapped_tags.json` + bestehenden Tags):**
- `punk, post-punk, punk rock, garage, garage rock, rock, psychedelic, psychedelic rock` → Punk/Rock
- `indie, indie rock, alternative, pop, synth pop, synthpop, wave` → Indie/Pop
- `metal, hardcore, noise` → Metal/Hardcore
- `jazz, funk, soul, afrobeat` → Jazz/Funk/Soul
- `hip-hop, hip hop, rap` → HipHop/Rap
- `folk, singer-songwriter` → Folk/Songwriter
- `world` → Global/World
- elektronische Tags wie bisher (techno/house/dnb/dub/…)
- **generisch (zählt nicht als Stimme):** `electronic`, `club`

**Zuordnungs-Algorithmus `assign_family(tags) -> str | None`:**
1. Jeden erkannten, nicht-generischen Tag auf seine Familie abbilden, Stimmen pro Familie zählen (`Counter`).
2. Familie mit den **meisten Stimmen** gewinnt.
3. **Gleichstand:** nach fester Tie-Break-Reihenfolge auflösen (spezifische vor breiten; Reihenfolge im Plan festgelegt).
4. **Keine nicht-generische Stimme** (nur `electronic`/`club` oder gar nichts) → `None` (kein vager „Electronic"/„Other"-Block mehr).

**Beispiele (Akzeptanz):** Apéro `[lo-fi, punk, rock]` → Punk/Rock (2:1). Atom Atom `[punk, post-punk, punk rock, wave]` → Punk/Rock (3:1). Afrorack `[electronic, gqom, grime, modular synth, techno, trap]` → zählt gqom/grime(Bass/Club), techno(Techno), trap(Bass/Club), modular synth(Electro/IDM) → Bass/Club (2).

**BPM/Energy:** `FAMILY_BPM` und `FAMILY_ENERGY` um die neuen Band-Familien ergänzen. Band/Akustik-Familien haben keinen sinnvollen Tempo-Wert → BPM `None` (wie bisher „Band/Live"). Energy: Punk/Rock & Metal/Hardcore → „Driving"/„Euphoric" sinnvoll; Jazz/Folk → „Warm"/„Deep"; konkrete Tabelle im Plan.

**Abhängt von:** nichts. **Schnittstelle:** `normalize_tags(tags) -> {genres_fine, genre_family, unmapped}` (Signatur bleibt; intern `assign_family`).

### B) Treemap mit Sound-Familien (web/app.js, nur Musik)

**Zweck:** trennscharfe Genre-Landschaft.

- Keine strukturelle Änderung am Rendering nötig: die Treemap nutzt weiter `FAMILIES` (Familie → Sub-Genre-Drilldown). Durch die neue Taxonomie sind die Blöcke automatisch trennscharf (kein 63-%-Block mehr).
- `buildAggregates()` bleibt; die Familien sind jetzt sound-basiert.
- Klick auf Familie → Drilldown auf Sub-Genres (wie bisher); Klick auf Sub-Genre → `setFilter({genre})` + Wechsel zu Acts.

**Abhängt von:** A (neue Familien in `data.json`). **Schnittstelle:** unverändert.

### C) Filter-Kaskade (web/app.js, Acts-Tab)

**Zweck:** Filter bauen aufeinander auf; tote Optionen werden ausgegraut.

- **Eine geteilte `filters`-State** (existiert bereits). `matches(act)` bleibt UND-basiert für das tatsächliche Filtern.
- **Neu — `liveOptions(group)`:** Für eine Filter-Gruppe (z. B. `energy`) wird geprüft, welche Werte mit allen **anderen** aktiven Filtern (alle außer `group`) ≥ 1 Treffer ergäben. Implementierung: `matchesExcept(act, group)` (wie `matches`, ignoriert die eigene Gruppe), dann pro Wert zählen.
- **Render:** `renderFilterChips()` rendert tote Chips mit Klasse `disabled` + `aria-disabled="true"`, `onclick` no-op. Ein bereits gewählter Wert bleibt immer aktiv/klickbar (zum Abwählen).
- Gilt für: Typ, Energy, Hörbar, Sort ist immer voll aktiv (ändert die Treffermenge nicht). BPM-Slider: optional Min/Max der lebenden Range anzeigen (YAGNI — nur Chips zwingend).

**Abhängt von:** A/B (Datenbasis). **Schnittstelle:** `liveOptions`, `matchesExcept` neu; `renderFilterChips` erweitert.

## Datenfluss

1. Pipeline `assign_family` schreibt sound-basierte `genre_family` + `genres_fine` in `data.json`.
2. App lädt `data.json` → `buildAggregates()` baut `FAMILIES` (sound) → Treemap.
3. Nutzer wählt Filter → `matches`/`matchesExcept` → Acts-Liste + ausgegraute tote Chips.
4. Treemap-Klick setzt `filters` und springt in den Acts-Tab (Kaskade greift dort).

## Fehlerbehandlung

- **Act ohne (nicht-generische) Tags:** `genre_family = None` → nicht in der Treemap; im Acts-Tab über Typ/Suche/BPM auffindbar; in Detail-Ansicht „ohne Genre".
- **Nur generische Tags:** `None` (kein vager Block).
- **Gleichstand bei Mehrheit:** deterministischer Tie-Break (feste Priorität) — nie zufällig.
- **Bestehende Tests:** erwartete Familien anpassen; grün halten.

## Testing

- **Python-Unit (`tests/test_taxonomy.py`, neu/erweitert):** `assign_family` — Mehrheit (Apéro 2:1, Atom Atom 3:1), Gleichstand-Tie-Break, generische-Tags-zählen-nicht, `None`-Fälle; neues Familien-Set vorhanden; `FAMILY_BPM`/`FAMILY_ENERGY` decken alle Familien ab (kein KeyError).
- **Bestehende Tests** (`test_build.py` etc.) grün halten; ggf. erwartete Familien aktualisieren.
- **JS (manuell, kein JS-Runner):** Treemap zeigt trennscharfe Familien (kein Mega-Block); Kaskade — nach Wahl von Typ=„Live Act" werden Energy/Genre-Chips ohne Treffer ausgegraut; bereits gewählter Chip bleibt klickbar; Treemap-Drilldown + Sub-Genre-Klick filtert korrekt.

## Nicht in Scope (YAGNI / später)

- Genre-Coverage erhöhen (die 127 Acts ohne Tags) — separates Thema.
- Non-Music in der Treemap (Workshop/Talk/Performance) — bewusst nur Musik.
- BPM-Slider-Live-Range, Mehrfach-Auswahl pro Filtergruppe, gespeicherte Filter-Presets.
- Two-Axis-Treemap (Form als Ebene 1) — verworfen zugunsten „nur Musik".

## Build-Reihenfolge (für die Plan-Phase)

1. **A** Sound-Taxonomie (Python, TDD) — Fundament, testbar isoliert.
2. **B** Treemap-Verifikation mit neuen Daten (klein, meist Datengetrieben).
3. **C** Filter-Kaskade (JS, manuell verifiziert).
4. Danach: Daten neu bauen, lokal prüfen, dann Hosting-Schritte (separater Strang).
