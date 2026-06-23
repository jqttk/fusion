from datetime import datetime

from fusion.official import (
    _extract_records,
    _festival_day,
    build_acts,
    build_timetable,
    clean_url,
    slugify,
)
from fusion.taxonomy import family_for_official


def test_clean_url_normalises_messy_feed_urls():
    # uppercase host -> lowercased (SC oEmbed/widget rejects uppercase hosts)
    assert clean_url("https://SoundCloud.com/0x525252") == "https://soundcloud.com/0x525252"
    # trailing junk quote stripped
    assert clean_url('https://soundcloud.com/heimlich-muller"') == "https://soundcloud.com/heimlich-muller"
    # missing scheme gets https
    assert clean_url("soundcloud.com/foo") == "https://soundcloud.com/foo"
    # path case preserved (SoundCloud slugs are case-sensitive)
    assert clean_url("https://soundcloud.com/Some-Artist/Track-Name") == "https://soundcloud.com/Some-Artist/Track-Name"
    # empty / junk -> None
    assert clean_url("") is None
    assert clean_url(None) is None
    assert clean_url("   ") is None


def test_extract_records_pulls_json_parse_payload():
    chunk = 'const e=JSON.parse(`[{"id":1,"artist":"Foo"}]`),x=1;export{e};'
    recs = _extract_records(chunk)
    assert recs == [{"id": 1, "artist": "Foo"}]


def test_slugify_strips_accents_and_punctuation():
    assert slugify("Tanzwüste") == "tanzwuste"
    assert slugify("Räuberhöhle") == "rauberhohle"
    assert slugify("0x52") == "0x52"
    assert slugify("  ") == "act"


def test_family_for_official_maps_known_and_unknown():
    assert family_for_official("Techno") == "Techno"
    assert family_for_official("House") == "House"
    assert family_for_official("Others") is None
    assert family_for_official(None) is None
    assert family_for_official("Totally Unknown Genre") is None


def test_festival_day_rolls_predawn_to_previous_night():
    # 02:00 belongs to the previous festival night
    assert _festival_day(datetime.fromisoformat("2026-06-26T02:00:00+02:00")).date().isoformat() == "2026-06-25"
    # 23:30 stays on its own day
    assert _festival_day(datetime.fromisoformat("2026-06-25T23:30:00+02:00")).date().isoformat() == "2026-06-25"
    # 14:00 stays on its own day
    assert _festival_day(datetime.fromisoformat("2026-06-25T14:00:00+02:00")).date().isoformat() == "2026-06-25"


RECORDS = [
    {
        "id": 16905,
        "genre": "DJ",
        "musicGenre": {"genre1": "Techno"},
        "artist": "0x52",
        "website": "SoundCloud.com/0x525252",
        "soundsample": "https://soundcloud.com/0x52/track",
        "descDe": "Beschreibung",
        "shows": [
            {"start": "2026-06-25T23:30:00.000+02:00", "end": "2026-06-26T01:30:00.000+02:00", "floor": "Tanzwüste"},
            {"start": "2026-06-27T02:00:00.000+02:00", "end": "2026-06-27T04:00:00.000+02:00", "floor": "Turmbühne"},
        ],
    },
    {
        "id": 2,
        "genre": "Workshop",
        "musicGenre": {},
        "artist": "Macramé 101",
        "shows": [{"start": "2026-06-25T14:00:00.000+02:00", "end": "2026-06-25T15:00:00.000+02:00", "floor": "Tanzwüste"}],
    },
]


def test_build_acts_maps_fields():
    acts = build_acts(RECORDS)
    by_slug = {a.slug: a for a in acts}
    dj = by_slug["0x52"]
    assert dj.type == "DJ" and dj.is_music
    assert dj.genre_family == "Techno"
    assert dj.genres_fine == ["Techno"]
    assert dj.bpm and dj.bpm["value"] == 132
    assert dj.energy == "Driving"
    assert dj.description == "Beschreibung"
    # sound sample (specific track) wins the soundcloud slot for a better embed
    assert dj.links["soundcloud"] == "https://soundcloud.com/0x52/track"
    ws = by_slug["macrame-101"]
    assert ws.type == "Workshop" and not ws.is_music
    assert ws.genre_family is None


def test_build_timetable_sets_floors_days():
    acts = build_acts(RECORDS)
    tt = build_timetable(RECORDS, acts)
    assert tt["status"] == "official"
    assert tt["season"] == 2026
    # every set joins to a real act slug and a real floor id
    slugs = {a.slug for a in acts}
    fids = {f["id"] for f in tt["floors"]}
    assert all(s["slug"] in slugs for s in tt["sets"])
    assert all(s["floor"] in fids for s in tt["sets"])
    # the post-midnight Turmbühne set (02:00 Sat) folds into the Friday night (Fr)
    turm = [s for s in tt["sets"] if s["floor"] == "turmbuhne"][0]
    assert turm["day"] == "Fr" and turm["date"] == "2026-06-26" and turm["start"] == "02:00"
    # floors carry human-readable names
    assert {f["name"] for f in tt["floors"]} == {"Tanzwüste", "Turmbühne"}
