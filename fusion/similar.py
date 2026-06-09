from __future__ import annotations

from fusion.models import Act


def _bpm_value(act: Act) -> int | None:
    return act.bpm.get("value") if isinstance(act.bpm, dict) else None


def _score(a: Act, b: Act) -> int:
    """Similarity score between two enriched acts.

    Requires at least a shared canonical genre OR the same family — otherwise 0
    (no spurious matches). Shared genres dominate; family, energy and BPM
    proximity add smaller bonuses.
    """
    shared = len(set(a.genres_fine) & set(b.genres_fine))
    same_family = bool(a.genre_family and a.genre_family == b.genre_family)
    if shared == 0 and not same_family:
        return 0
    score = shared * 10
    if same_family:
        score += 3
    if a.energy and a.energy == b.energy:
        score += 2
    av, bv = _bpm_value(a), _bpm_value(b)
    if av and bv:
        delta = abs(av - bv)
        if delta <= 8:
            score += 2
        elif delta <= 20:
            score += 1
    return score


def compute_similar(acts: list[Act], top_n: int = 4) -> None:
    """Fill `act.similar` with the top-N most similar other acts in the line-up.

    Considers only music acts that have genres. Each entry is
    {slug, name, genre_family, bpm}. Deterministic (ties broken by name).
    Mutates the acts in place.
    """
    candidates = [a for a in acts if a.is_music and a.genres_fine]
    for a in candidates:
        scored: list[tuple[int, Act]] = []
        for b in candidates:
            if b is a:
                continue
            s = _score(a, b)
            if s > 0:
                scored.append((s, b))
        scored.sort(key=lambda sb: (-sb[0], sb[1].name))
        a.similar = [
            {
                "slug": b.slug,
                "name": b.name,
                "genre_family": b.genre_family,
                "bpm": _bpm_value(b),
            }
            for _, b in scored[:top_n]
        ]
