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
    assert result["genre_family"] == "Other"
    assert set(result["unmapped"]) == {"spoken word", "kampala"}
