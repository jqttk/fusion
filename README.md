# Discover Fusion · ФУЗИОН

Privater, offline-fähiger Begleiter für das **Fusion Festival** — entdecke das Line-up **nach Klang statt Alphabet**. Statische Vanilla-JS-PWA, gespeist aus einer Python-Pipeline. Kein Tracking, keine Cookies, keine Anmeldung.

## Was die App kann

- **🗺 Genre-Landschaft** — die Acts als Treemap nach klangbasierten Familien (Techno, Punk/Rock, Jazz/Funk/Soul, HipHop/Rap, Ambient …). Blockgröße = Anzahl Acts; antippen zoomt in die Sub-Genres.
- **🎚 Kaskadierende Filter** — Acts nach Typ, Genre, BPM & Energie filtern. Die Filter bauen aufeinander auf: Optionen, die keine Treffer mehr ergäben, werden ausgegraut.
- **★ Mein Plan** — Acts favorisieren (lokal im Browser) und als **🗓 Kalender-Reminder (.ics)** exportieren; der Handy-Kalender erinnert −15 Min vor dem Set.
- **🔀 Entdecken** — Empfehlungen passend zu deinen Favoriten, Hidden Gems (seltene Sub-Genres), „Zum Runterkommen" und „Überrasch mich".
- **Status-Banner** — zeigt, ob das offizielle 2026-Lineup/der Timetable schon live ist.
- **PWA** — installierbar, offline nutzbar (Service-Worker-Cache).

> Genre/BPM/Energie sind **Schätzungen** aus Bandcamp-Tags, keine Audio-Analyse. Die Acts sind das **2026-Programm** von der offiziellen Programm-Übersichtsseite; der offizielle Timetable mit Spielzeiten kommt später.

## Lokal starten

```bash
# 1) Daten bauen (schreibt web/data.json; nutzt Caches, kein Build-Step nötig)
uv run python -m fusion.cli

# 2) Lokal serven — nur localhost, nicht im WLAN sichtbar
python -m http.server 8000 --bind 127.0.0.1 -d web
# -> http://localhost:8000
```

## Datenpipeline

`fusion/cli.py` orchestriert: `fetch` (Programm-Seite scrapen) → `parse` → `enrich` (Bandcamp-Genre/BPM/Energie) → `links` (Spotify/SoundCloud) → `similar` → `build` (`web/data.json`). Die Genre-Familie ist **rein klangbasiert** und wird per **Tag-Mehrheit** zugeordnet (`fusion/taxonomy.py`); die Darbietungsform steckt in `act.type`, nie im Genre.

Tests: `uv run pytest -q`.

## Tech

Python 3.12 + uv + pytest · Vanilla HTML/CSS/JS (kein Framework, kein Build) · self-hosted Fonts · CSP. `web/data.json` wird gebaut, nicht eingecheckt.
