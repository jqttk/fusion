from fusion.taxonomy import estimate_bpm, estimate_energy


def test_bpm_from_family():
    bpm = estimate_bpm(genre_family="Techno", genres_fine=["techno"], tags=["techno"])
    assert bpm["value"] == 132
    assert bpm["range"] == [125, 140]
    assert bpm["source"] == "genre"
    assert bpm["confidence"] == "mid"


def test_bpm_from_explicit_tag_overrides_genre():
    bpm = estimate_bpm(genre_family="Techno", genres_fine=["techno"], tags=["128 bpm", "techno"])
    assert bpm["value"] == 128
    assert bpm["source"] == "tag"
    assert bpm["confidence"] == "high"


def test_bpm_none_for_unknown_family():
    bpm = estimate_bpm(genre_family="Other", genres_fine=[], tags=["spoken word"])
    assert bpm["value"] is None
    assert bpm["source"] == "none"


def test_energy_levels():
    assert estimate_energy("Ambient/Downtempo") == "Deep"
    assert estimate_energy("Techno") == "Driving"
    assert estimate_energy("DnB/Breaks") == "Euphoric"
    assert estimate_energy("Punk/Rock") == "Driving"


from fusion.taxonomy import FAMILY_ENERGY, FAMILY_BPM, SOUND_FAMILY


def test_every_family_has_bpm_and_energy():
    for fam in set(SOUND_FAMILY.values()):
        assert fam in FAMILY_BPM, f"{fam} missing in FAMILY_BPM"
        assert fam in FAMILY_ENERGY, f"{fam} missing in FAMILY_ENERGY"


def test_band_families_have_no_bpm():
    for fam in ["Punk/Rock", "Jazz/Funk/Soul", "Folk/Songwriter"]:
        bpm = estimate_bpm(genre_family=fam, genres_fine=[], tags=[])
        assert bpm["value"] is None


def test_energy_none_for_unknown_family():
    assert estimate_energy(None) is None
