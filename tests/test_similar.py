from fusion.models import Act
from fusion.similar import compute_similar


def _act(name, slug, genres, family, bpm, energy):
    return Act(
        name=name, slug=slug, type="Live Act", is_music=True,
        genres_fine=genres, genre_family=family,
        bpm={"value": bpm} if bpm else None, energy=energy,
    )


def test_compute_similar_ranks_by_shared_genre_family_bpm():
    a = _act("Aaa", "aaa", ["techno", "dub techno"], "Techno", 130, "Driving")
    b = _act("Bbb", "bbb", ["techno"], "Techno", 132, "Driving")              # shares techno
    c = _act("Ccc", "ccc", ["dub techno", "hypnotic"], "Techno", 125, "Driving")  # shares dub techno
    d = _act("Ddd", "ddd", ["house"], "House", 124, "Driving")                # different family, no shared genre
    e = _act("Eee", "eee", ["ambient"], "Ambient/Downtempo", None, "Deep")    # unrelated
    acts = [a, b, c, d, e]

    compute_similar(acts, top_n=4)

    slugs = [s["slug"] for s in a.similar]
    assert "bbb" in slugs and "ccc" in slugs
    assert "ddd" not in slugs       # different family AND no shared genre -> excluded
    assert "eee" not in slugs
    # each entry carries the fields the UI needs
    assert set(a.similar[0].keys()) == {"slug", "name", "genre_family", "bpm"}


def test_compute_similar_skips_acts_without_genre():
    a = _act("NoGenre", "ng", [], None, None, None)
    b = _act("Bbb", "bbb", ["techno"], "Techno", 130, "Driving")
    compute_similar([a, b])
    assert a.similar == []          # no genres -> not a candidate
