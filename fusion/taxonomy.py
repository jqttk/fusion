from __future__ import annotations

import re
from collections import Counter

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

# Tie-break when two families have equal votes: most specific/identifying first,
# broad/vague families (Indie/Pop, Electro/IDM, Ambient) last.
TIE_BREAK: list[str] = [
    "Techno", "House", "Trance/Psy", "DnB/Breaks", "Bass/Club", "Dub/Reggae",
    "HipHop/Rap", "Jazz/Funk/Soul", "Metal/Hardcore", "Punk/Rock",
    "Folk/Songwriter", "Global/World", "Indie/Pop", "Electro/IDM", "Ambient/Downtempo",
]


def assign_family(votes: Counter) -> str | None:
    """Family with the most votes; ties resolved by TIE_BREAK; None if no votes."""
    if not votes:
        return None
    top = max(votes.values())
    leaders = [fam for fam, n in votes.items() if n == top]
    if len(leaders) == 1:
        return leaders[0]
    for fam in TIE_BREAK:
        if fam in leaders:
            return fam
    return sorted(leaders)[0]


def normalize_tags(tags: list[str]) -> dict:
    """Map raw tags -> {genres_fine, genre_family, unmapped}.

    genres_fine: canonical genres + recognised generic tags (deduped, order kept).
    genre_family: family with the most non-generic votes (ties -> TIE_BREAK), else None.
    unmapped: raw tags not recognised at all -> review list to grow the taxonomy.
    """
    genres_fine: list[str] = []
    unmapped: list[str] = []
    seen: set[str] = set()
    votes: Counter = Counter()
    for raw in tags:
        canonical = TAG_ALIASES.get(raw, raw)
        if canonical in GENERIC_TAGS:
            if canonical not in seen:
                seen.add(canonical)
                genres_fine.append(canonical)
            continue
        family = SOUND_FAMILY.get(canonical)
        if family is None:
            unmapped.append(raw)
            continue
        if canonical not in seen:  # one vote per distinct canonical genre (alias pairs don't double-count)
            seen.add(canonical)
            genres_fine.append(canonical)
            votes[family] += 1
    return {"genres_fine": genres_fine, "genre_family": assign_family(votes), "unmapped": unmapped}


# Genre-typical BPM per family: (value, low, high). 0 -> reported as None.
FAMILY_BPM: dict[str, tuple[int, int, int]] = {
    "Techno": (132, 125, 140), "House": (124, 118, 128), "Trance/Psy": (140, 134, 145),
    "DnB/Breaks": (172, 160, 176), "Bass/Club": (140, 130, 150),
    "Dub/Reggae": (75, 60, 90), "Electro/IDM": (128, 118, 140),
    "Ambient/Downtempo": (0, 0, 0),
    "Punk/Rock": (0, 0, 0), "Indie/Pop": (0, 0, 0), "Metal/Hardcore": (0, 0, 0),
    "Jazz/Funk/Soul": (0, 0, 0), "HipHop/Rap": (90, 80, 100),
    "Folk/Songwriter": (0, 0, 0), "Global/World": (0, 0, 0),
}

FAMILY_ENERGY: dict[str, str] = {
    "Techno": "Driving", "House": "Driving", "Trance/Psy": "Euphoric",
    "DnB/Breaks": "Euphoric", "Bass/Club": "Euphoric", "Dub/Reggae": "Warm",
    "Electro/IDM": "Warm", "Ambient/Downtempo": "Deep",
    "Punk/Rock": "Driving", "Indie/Pop": "Warm", "Metal/Hardcore": "Euphoric",
    "Jazz/Funk/Soul": "Warm", "HipHop/Rap": "Warm",
    "Folk/Songwriter": "Deep", "Global/World": "Warm",
}

_BPM_TAG_RE = re.compile(r"\b(\d{2,3})\s*bpm\b")


def estimate_bpm(genre_family: str, genres_fine: list[str], tags: list[str]) -> dict:
    """Estimate BPM. An explicit '<n> bpm' tag wins (source=tag, high);
    otherwise a genre-typical value from the family (source=genre, mid);
    families without meaningful tempo (Ambient, band/acoustic families) -> None.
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


def estimate_energy(genre_family: str | None) -> str | None:
    return FAMILY_ENERGY.get(genre_family)


# The official Fusion feed (`musicGenre.genre1`) uses a clean 28-value
# vocabulary. Map it onto our existing sound families so the treemap, BPM and
# energy tables all keep working. "Others"/unknown -> None (shown via type/search,
# never bucketed).
OFFICIAL_GENRE_FAMILY: dict[str, str] = {
    "Techno": "Techno", "Minimal": "Techno",
    "House": "House", "Slow House": "House",
    "Psytrance": "Trance/Psy",
    "Drum and Bass": "DnB/Breaks", "Breakbeat & Electro": "DnB/Breaks",
    "Dubstep": "Bass/Club", "Bass Music": "Bass/Club",
    "Dub & Reggae": "Dub/Reggae",
    "Hip Hop & Rap": "HipHop/Rap",
    "Funk & Disco": "Jazz/Funk/Soul", "Jazz & Soul": "Jazz/Funk/Soul",
    "Punk & Hardcore": "Punk/Rock", "Alternativ Rock": "Punk/Rock",
    "Post-Punk & Wave": "Punk/Rock", "Psychedelic & Krautrock": "Punk/Rock",
    "Metal & Doom": "Metal/Hardcore",
    "Pop & Indie": "Indie/Pop",
    "Folk": "Folk/Songwriter",
    "Ambient & Soundscapes": "Ambient/Downtempo",
    "Experimental & Avantgarde": "Ambient/Downtempo",
    "Leftfield & Lo-Fi": "Electro/IDM", "Noise & Industrial": "Electro/IDM",
    "Afrobeat & Afrohouse": "Global/World", "Latin Bass & Cumbia": "Global/World",
    "Global Pop & Outernational": "Global/World",
    "Others": None,
}


def family_for_official(genre1: str | None) -> str | None:
    """Map an official `musicGenre.genre1` value to a sound family (or None)."""
    if not genre1:
        return None
    return OFFICIAL_GENRE_FAMILY.get(genre1)
