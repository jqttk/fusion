from fusion.models import Act, MUSIC_TYPES


def test_music_types_contains_core_music_labels():
    assert {"Band", "Live Act", "DJ"} <= MUSIC_TYPES


def test_act_defaults_for_enrichment_fields():
    act = Act(name="X", slug="x", type="Band", is_music=True)
    assert act.genres_fine == []
    assert act.genre_family is None
    assert act.bpm is None
    assert act.energy is None
    assert act.similar == []
    assert act.description is None


def test_act_to_dict_roundtrip_with_enrichment():
    act = Act(
        name="Abgrund",
        slug="abgrund",
        type="Band",
        is_music=True,
        links={"bandcamp": "https://abgrund.bandcamp.com/"},
        genres_fine=["dub techno", "techno"],
        genre_family="Techno",
        bpm={"value": 132, "range": [125, 140], "confidence": "mid", "source": "genre"},
        energy="treibend",
        similar=[{"slug": "rrose", "name": "Rrose", "genre_family": "Techno", "bpm": 130}],
    )
    d = act.to_dict()
    assert d == {
        "name": "Abgrund",
        "slug": "abgrund",
        "type": "Band",
        "is_music": True,
        "links": {"bandcamp": "https://abgrund.bandcamp.com/"},
        "genres_fine": ["dub techno", "techno"],
        "genre_family": "Techno",
        "bpm": {"value": 132, "range": [125, 140], "confidence": "mid", "source": "genre"},
        "energy": "treibend",
        "similar": [{"slug": "rrose", "name": "Rrose", "genre_family": "Techno", "bpm": 130}],
        "description": None,
    }
