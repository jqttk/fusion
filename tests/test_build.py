from fusion.build import build_dataset
from fusion.models import Act


def _acts():
    return [
        Act("Abgrund", "abgrund", "Band", True, {"bandcamp": "https://x"}),
        Act("Adi Scotheque", "adi-scotheque", "Live Act", True, {}),
        Act("A Cosmic Threshold", "a-cosmic-threshold", "Performance", False, {}),
    ]


def test_build_dataset_counts():
    data = build_dataset(_acts())
    assert data["counts"]["total"] == 3
    assert data["counts"]["music"] == 2
    assert data["counts"]["by_type"]["Band"] == 1
    assert data["counts"]["by_type"]["Performance"] == 1


def test_build_dataset_serializes_acts():
    data = build_dataset(_acts())
    assert len(data["acts"]) == 3
    assert data["acts"][0]["name"] == "Abgrund"
    assert "generated_at" in data


def test_build_dataset_genre_counts():
    from fusion.build import build_dataset
    from fusion.models import Act

    acts = [
        Act("A", "a", "Live Act", True, {}, genres_fine=["techno"], genre_family="Techno"),
        Act("B", "b", "Live Act", True, {}, genres_fine=["house"], genre_family="House"),
        Act("C", "c", "Band", True, {}, genres_fine=["techno"], genre_family="Techno"),
    ]
    data = build_dataset(acts)
    assert data["counts"]["by_family"]["Techno"] == 2
    assert data["counts"]["by_family"]["House"] == 1
    assert data["counts"]["with_genre"] == 3


import json
from datetime import datetime


def test_build_dataset_meta_defaults():
    data = build_dataset(_acts())
    meta = data["meta"]
    assert meta["timetable_available"] is False
    assert meta["season"] is None
    # generated_at parses as ISO datetime
    datetime.fromisoformat(meta["generated_at"])


def test_build_dataset_meta_sample_timetable(tmp_path):
    tt = tmp_path / "timetable.json"
    tt.write_text(json.dumps({"status": "sample", "sets": [], "days": [{"date": "2026-06-24"}]}), encoding="utf-8")
    data = build_dataset(_acts(), timetable_path=tt)
    assert data["meta"]["timetable_available"] is False
    assert data["meta"]["season"] is None


def test_build_dataset_meta_official_timetable(tmp_path):
    tt = tmp_path / "timetable.json"
    tt.write_text(json.dumps({
        "status": "official",
        "sets": [{"slug": "x", "day": "Mi", "start": "14:00", "end": "15:30", "floor": "turmbuehne", "date": "2026-06-24"}],
        "days": [{"key": "Mi", "date": "2026-06-24"}],
    }), encoding="utf-8")
    data = build_dataset(_acts(), timetable_path=tt)
    assert data["meta"]["timetable_available"] is True
    assert data["meta"]["season"] == 2026
