from fusion.models import Act, MUSIC_TYPES


def test_music_types_contains_core_music_labels():
    assert {"Band", "Live Act", "DJ"} <= MUSIC_TYPES


def test_act_to_dict_roundtrip():
    act = Act(
        name="Abgrund",
        slug="abgrund",
        type="Band",
        is_music=True,
        links={"bandcamp": "https://abgrund.bandcamp.com/"},
    )
    d = act.to_dict()
    assert d == {
        "name": "Abgrund",
        "slug": "abgrund",
        "type": "Band",
        "is_music": True,
        "links": {"bandcamp": "https://abgrund.bandcamp.com/"},
    }
