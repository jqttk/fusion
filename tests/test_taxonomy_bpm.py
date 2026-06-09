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
    assert estimate_energy("Ambient/Downtempo") == "ruhig"
    assert estimate_energy("Techno") == "treibend"
    assert estimate_energy("DnB/Breaks") == "ekstatisch"
    assert estimate_energy("Other") == "mittel"
