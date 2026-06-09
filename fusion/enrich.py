from __future__ import annotations

from collections import Counter
from typing import Callable

from fusion.bandcamp import extract_tags, fetch_bandcamp
from fusion.models import Act
from fusion.taxonomy import estimate_bpm, estimate_energy, normalize_tags

Fetcher = Callable[..., "str | None"]


def enrich_acts(acts: list[Act], fetcher: Fetcher = fetch_bandcamp) -> dict:
    """Enrich music acts that have a Bandcamp link with genre/bpm/energy.

    Mutates each eligible Act in place. Returns a review summary:
    {enriched: int, unmapped_tag_counts: {tag: count}} so the caller can write a
    review list to grow the taxonomy. `fetcher(slug, url) -> html|None` is
    injectable for testing.
    """
    unmapped: Counter[str] = Counter()
    enriched = 0
    for act in acts:
        if not act.is_music:
            continue
        url = act.links.get("bandcamp")
        if not url:
            continue
        html = fetcher(act.slug, url)
        if not html:
            continue
        tags = extract_tags(html)
        if not tags:
            continue
        norm = normalize_tags(tags)
        act.genres_fine = norm["genres_fine"]
        act.genre_family = norm["genre_family"]
        act.bpm = estimate_bpm(norm["genre_family"], norm["genres_fine"], tags)
        act.energy = estimate_energy(norm["genre_family"])
        unmapped.update(norm["unmapped"])
        enriched += 1
    return {"enriched": enriched, "unmapped_tag_counts": dict(unmapped)}
