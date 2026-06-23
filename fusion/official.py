"""Official Fusion 2026 timetable connector.

The festival publishes its running order as a single-page app at
`timetable.fusion-festival.de`. The full dataset (artists, genres, shows with
floor + set times) is embedded as a JSON string inside a lazily-loaded JS
chunk (`assets/artists-<hash>.js`, the hash changes per build). This module
discovers that chunk, extracts the JSON, and turns it into our `Act` objects
plus a `timetable.json` (days / floors / sets) for the frontend.

This is the BACKBONE source: ~1380 acts incl. every DJ set, with official
genres — far more complete than the public program page.
"""

from __future__ import annotations

import json
import re
import time
import unicodedata
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

import httpx

from fusion.models import Act, MUSIC_TYPES
from fusion.parse import _platform_for
from fusion.taxonomy import estimate_bpm, estimate_energy, family_for_official

BASE_URL = "https://timetable.fusion-festival.de/"
USER_AGENT = "fusion-sonic-companion/0.1 (personal, non-commercial)"
DEFAULT_CACHE = Path(__file__).resolve().parent.parent / "cache" / "official.json"

# Sets that start before this hour belong to the previous festival night
# (a 02:00 set on Sat is part of "Friday night").
NIGHT_ROLLOVER_HOUR = 6
WEEKDAY_DE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]


# ---------------------------------------------------------------------------
# Fetch
# ---------------------------------------------------------------------------
def _http_get(client: httpx.Client, url: str) -> str:
    r = client.get(url, follow_redirects=True)
    r.raise_for_status()
    return r.text


def _fetch_records_once() -> list[dict]:
    """One full walk: index.html -> main bundle -> artists chunk -> records."""
    with httpx.Client(timeout=45.0, headers={"User-Agent": USER_AGENT}) as client:
        index = _http_get(client, BASE_URL)
        m = re.search(r'src="(/assets/index-[^"]+\.js)"', index)
        if not m:
            raise RuntimeError("official: main bundle <script src> not found in index.html")
        bundle = _http_get(client, BASE_URL.rstrip("/") + m.group(1))
        # Referenced relative to the bundle (e.g. "./artists-<hash>.js"); the
        # chunk is served from /assets/ alongside the main bundle.
        m = re.search(r"(artists-[A-Za-z0-9_-]+\.js)", bundle)
        if not m:
            raise RuntimeError("official: artists chunk reference not found in main bundle")
        chunk = _http_get(client, BASE_URL.rstrip("/") + "/assets/" + m.group(1))
    return _extract_records(chunk)


def fetch_official(cache_path: Path = DEFAULT_CACHE, force: bool = False, retries: int = 3) -> list[dict]:
    """Return the official artist+timetable records, using an on-disk cache.

    Walks: index.html -> main bundle -> artists chunk -> embedded JSON.parse(`…`).
    Robust to the per-build content hashes in the asset filenames. Retries with
    backoff so a transient blip doesn't fail the unattended daily rebuild.
    """
    cache_path = Path(cache_path)
    if cache_path.exists() and not force:
        return json.loads(cache_path.read_text(encoding="utf-8"))

    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            records = _fetch_records_once()
            break
        except Exception as e:  # noqa: BLE001 — retry network/parse blips, re-raise if persistent
            last_err = e
            if attempt < retries - 1:
                print(f"WARN official fetch attempt {attempt + 1}/{retries} failed: {e}")
                time.sleep(3 * (attempt + 1))
    else:
        raise RuntimeError(f"official: fetch failed after {retries} attempts: {last_err}")

    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(json.dumps(records, ensure_ascii=False), encoding="utf-8")
    return records


def _extract_records(chunk_js: str) -> list[dict]:
    """Pull the `JSON.parse(`[…]`)` payload out of the artists chunk."""
    m = re.search(r"JSON\.parse\(`(.*?)`\)", chunk_js, re.S)
    if not m:
        raise RuntimeError("official: JSON.parse(`…`) payload not found in artists chunk")
    raw = m.group(1).replace(r"\`", "`").replace(r"\\", "\\").replace(r"\$", "$")
    data = json.loads(raw)
    if not isinstance(data, list):
        raise RuntimeError("official: parsed payload is not a list")
    return data


# ---------------------------------------------------------------------------
# Acts
# ---------------------------------------------------------------------------
def slugify(text: str) -> str:
    s = unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "act"


def clean_url(raw: str) -> str | None:
    """Normalise a hand-entered URL from the feed.

    The official feed has messy URLs: trailing quotes/commas (`…muller"`),
    uppercase hosts (`SoundCloud.com` — which the SC oEmbed/widget rejects with
    "not a valid SoundCloud URL"), missing scheme. We strip wrapping junk, add
    https, and lowercase scheme+host only (paths stay case-sensitive — SoundCloud
    slugs are). Returns None if nothing usable remains. (Genuinely dead/private
    accounts in the source data can't be detected here and pass through.)
    """
    s = (raw or "").strip().strip("\"'`,;()<> \t\r\n").strip()
    if not s:
        return None
    if not s.startswith("http"):
        s = "https://" + s
    try:
        p = urlsplit(s)
    except ValueError:
        return None
    if not p.netloc:
        return None
    return urlunsplit((p.scheme.lower(), p.netloc.lower(), p.path, p.query, p.fragment))


def _links_for(record: dict) -> dict[str, str]:
    """Classify the act's website + sound sample into {platform: url}.

    The sound sample (often a specific SoundCloud track) is preferred for the
    soundcloud slot — it gives a better in-app embed than an artist page.
    """
    links: dict[str, str] = {}
    website = clean_url(record.get("website"))
    if website:
        links[_platform_for(website)] = website
    sample = clean_url(record.get("soundsample"))
    if sample:
        platform = _platform_for(sample)
        if platform in ("soundcloud", "youtube"):
            links[platform] = sample  # specific track beats the artist page
        else:
            links.setdefault(platform, sample)
    return links


def build_acts(records: list[dict]) -> list[Act]:
    acts: list[Act] = []
    used: set[str] = set()
    for r in records:
        name = (r.get("artist") or r.get("name") or "").strip()
        if not name:
            continue
        slug = slugify(name)
        if slug in used:
            slug = f"{slug}-{r.get('id')}"
        used.add(slug)

        type_ = (r.get("genre") or "").strip()
        mg = r.get("musicGenre") or {}
        genres_fine = [g for g in (mg.get("genre1"), mg.get("genre2")) if g]
        family = family_for_official(mg.get("genre1"))
        bpm = estimate_bpm(family, genres_fine, [])
        desc = (r.get("descDe") or r.get("descEn") or "").strip() or None

        acts.append(
            Act(
                name=name,
                slug=slug,
                type=type_,
                is_music=type_ in MUSIC_TYPES,
                links=_links_for(r),
                genres_fine=genres_fine,
                genre_family=family,
                bpm=bpm,
                energy=estimate_energy(family),
                description=desc,
            )
        )
    return acts


# ---------------------------------------------------------------------------
# Timetable
# ---------------------------------------------------------------------------
def _festival_day(dt: datetime) -> datetime:
    """Map a wall-clock datetime to its festival night (pre-dawn -> prev day)."""
    d = dt
    if dt.hour < NIGHT_ROLLOVER_HOUR:
        d = dt - timedelta(days=1)
    return d


def build_timetable(records: list[dict], acts: list[Act]) -> dict:
    """Build the frontend `timetable.json` from official shows.

    Sets join to acts by slug, so we reuse the slugs assigned in build_acts
    (matched back by artist name).
    """
    slug_by_name = {a.name: a.slug for a in acts}

    floor_names: list[str] = []
    floor_seen: set[str] = set()
    sets: list[dict] = []
    day_dates: dict[str, str] = {}  # date -> weekday key

    for r in records:
        name = (r.get("artist") or r.get("name") or "").strip()
        slug = slug_by_name.get(name)
        if not slug:
            continue
        for show in r.get("shows") or []:
            floor = (show.get("floor") or "").strip()
            start = show.get("start")
            end = show.get("end")
            if not (floor and start):
                continue
            if floor not in floor_seen:
                floor_seen.add(floor)
                floor_names.append(floor)
            sdt = datetime.fromisoformat(start)
            edt = datetime.fromisoformat(end) if end else None
            fday = _festival_day(sdt)
            date_iso = fday.date().isoformat()
            key = WEEKDAY_DE[fday.weekday()]
            day_dates[date_iso] = key
            sets.append(
                {
                    "slug": slug,
                    "day": key,
                    "date": date_iso,
                    "floor": slugify(floor),
                    "start": sdt.strftime("%H:%M"),
                    "end": edt.strftime("%H:%M") if edt else sdt.strftime("%H:%M"),
                }
            )

    floors = [{"id": slugify(n), "name": n, "zone": None} for n in sorted(floor_names)]
    days = [{"key": key, "date": date} for date, key in sorted(day_dates.items())]
    season = int(days[0]["date"][:4]) if days else None

    return {
        "status": "official",
        "source": "timetable.fusion-festival.de",
        "season": season,
        "days": days,
        "floors": floors,
        "zones": {},  # real walk-route coords deferred until map data is connected
        "pois": [],
        "sets": sets,
    }


def write_timetable(timetable: dict, path: Path) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(timetable, ensure_ascii=False, indent=2), encoding="utf-8")
