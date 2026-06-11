from fusion.taxonomy import normalize_tags


def test_maps_tags_to_canonical_genres_and_family():
    result = normalize_tags(["electronic", "techno", "dub techno", "kampala"])
    assert "techno" in result["genres_fine"]
    assert "dub techno" in result["genres_fine"]
    assert result["genre_family"] == "Techno"
    # unknown / location tags are not genres, but are reported for review
    assert "kampala" in result["unmapped"]


def test_house_family():
    result = normalize_tags(["deep house", "house"])
    assert result["genre_family"] == "House"
    assert "house" in result["genres_fine"]


def test_no_known_genres():
    result = normalize_tags(["spoken word", "kampala"])
    assert result["genres_fine"] == []
    assert result["genre_family"] is None
    assert set(result["unmapped"]) == {"spoken word", "kampala"}


from fusion.taxonomy import SOUND_FAMILY, GENERIC_TAGS


def test_sound_family_has_band_side_families():
    fams = set(SOUND_FAMILY.values())
    for expected in {"Punk/Rock", "Indie/Pop", "Metal/Hardcore",
                     "Jazz/Funk/Soul", "HipHop/Rap", "Folk/Songwriter", "Global/World"}:
        assert expected in fams
    # the conflated form-family is gone
    assert "Band/Live" not in fams


def test_generic_tags_are_not_a_family():
    assert "electronic" in GENERIC_TAGS
    assert "club" in GENERIC_TAGS
    assert "electronic" not in SOUND_FAMILY


def test_majority_beats_single_electronic_tag():
    # Apéro: 2 band tags vs 1 electro tag -> Punk/Rock
    assert normalize_tags(["lo-fi", "punk", "rock"])["genre_family"] == "Punk/Rock"
    # Atom Atom: 3 punk-ish vs 1 wave -> Punk/Rock
    r = normalize_tags(["punk", "post-punk", "punk rock", "wave"])
    assert r["genre_family"] == "Punk/Rock"


def test_majority_bass_club():
    r = normalize_tags(["electronic", "gqom", "grime", "modular synth", "techno", "trap"])
    assert r["genre_family"] == "Bass/Club"  # 3 bass/club > techno 1, electro/idm 1


def test_hiphop_beats_house():
    r = normalize_tags(["club", "electronic", "hip hop", "hip-hop", "house", "rap"])
    assert r["genre_family"] == "HipHop/Rap"  # hip-hop(dedup)+rap=2 > house 1


def test_tie_breaks_toward_specific_family():
    # 1 jazz vs 1 experimental(Ambient) -> Jazz wins the tie (more specific)
    assert normalize_tags(["experimental", "jazz"])["genre_family"] == "Jazz/Funk/Soul"


def test_no_vote_returns_none():
    assert normalize_tags(["electronic"])["genre_family"] is None          # only generic
    assert normalize_tags(["berlin", "spoken word"])["genre_family"] is None  # only unmapped
    assert normalize_tags([])["genre_family"] is None
