from __future__ import annotations

import re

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
    "drum & bass": "drum and bass", "dnb": "drum and bass",
    "psy": "psytrance", "psy-trance": "psytrance",
    "hip-hop/rap": "hip-hop", "hiphop": "hip-hop", "hip hop": "hip-hop",
    "indierock": "indie rock", "punkrock": "punk rock", "lofi": "lo-fi",
    "triphop": "trip hop", "synthpop": "synth pop", "r&b/soul": "soul", "r&b": "soul",
    "kuduros": "kuduro", "alt rock": "alternative rock",
}

GENRE_FAMILY = SOUND_FAMILY  # transitional: A2 replaces normalize_tags to use SOUND_FAMILY directly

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
    "Techno": "Driving",
    "House": "Driving",
    "DnB/Breaks": "Euphoric",
    "Dub/Reggae": "Warm",
    "Bass/Club": "Euphoric",
    "Trance/Psy": "Euphoric",
    "Ambient/Downtempo": "Deep",
    "Electro/IDM": "Warm",
    "Band/Live": "Warm",
    "Electronic": "Warm",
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
    return FAMILY_ENERGY.get(genre_family, "Warm")
