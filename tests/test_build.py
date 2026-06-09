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
