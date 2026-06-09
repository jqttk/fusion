from fusion.links import normalize_name, pick_soundcloud_url, pick_spotify_url


def test_normalize_name_strips_suffix_and_punctuation():
    assert normalize_name("Adi Scotheque") == "adiscotheque"
    assert normalize_name("Abgrund (DE/EN)") == "abgrund"
    assert normalize_name("Ab-grund") == "abgrund"


def test_pick_spotify_url_on_name_match():
    items = [{"name": "Afrorack", "external_urls": {"spotify": "https://open.spotify.com/artist/3p"}}]
    assert pick_spotify_url("Afrorack", items) == "https://open.spotify.com/artist/3p"


def test_pick_spotify_url_rejects_mismatch():
    items = [{"name": "Totally Different", "external_urls": {"spotify": "https://x"}}]
    assert pick_spotify_url("Afrorack", items) is None


def test_pick_soundcloud_url_matches_and_strips_tracking_query():
    coll = [{"username": "Alarmsignal", "permalink_url": "https://soundcloud.com/alarmsignalofficial?utm_medium=x"}]
    assert pick_soundcloud_url("Alarmsignal", coll) == "https://soundcloud.com/alarmsignalofficial"


def test_pick_soundcloud_url_rejects_mismatch():
    coll = [{"username": "Ac", "permalink_url": "https://soundcloud.com/xyz"}]
    assert pick_soundcloud_url("AG Plaste", coll) is None
