from __future__ import annotations

import re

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
    "alternative": "Band/Live", "indie rock": "Band/Live",
    "psychedelic": "Band/Live", "psychedelic rock": "Band/Live", "garage": "Band/Live",
    "hardcore": "Band/Live", "metal": "Band/Live", "punk rock": "Band/Live",
    "noise": "Band/Live", "hip-hop": "Band/Live", "hip hop": "Band/Live",
    "rap": "Band/Live", "soul": "Band/Live", "folk": "Band/Live",
    "singer-songwriter": "Band/Live", "world": "Band/Live",
    # Generic electronic — keep but low priority for family choice
    "electronic": "Electronic",
    "club": "Electronic",
    # Electro/IDM additions
    "lo-fi": "Electro/IDM", "wave": "Electro/IDM",
    "synth pop": "Electro/IDM", "synthpop": "Electro/IDM",
    # Techno additions
    "ebm": "Techno",
}

# Some raw tags are aliases for a canonical genre.
TAG_ALIASES: dict[str, str] = {
    "dub-techno": "dub techno",
    "drum n bass": "drum and bass",
    "d&b": "drum and bass",
    "psy": "psytrance",
    "psy-trance": "psytrance",
    "hip-hop/rap": "hip-hop",
    "hiphop": "hip-hop",
    "indierock": "indie rock",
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
