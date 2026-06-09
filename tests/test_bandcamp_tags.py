from pathlib import Path

from fusion.bandcamp import extract_tags

FIXTURE = Path(__file__).parent / "fixtures" / "bandcamp_sample.html"


def test_extract_tags_from_ld_json_keywords():
    html = FIXTURE.read_text(encoding="utf-8")
    tags = extract_tags(html)
    # lowercased, order preserved, deduped
    assert tags == ["electronic", "gqom", "grime", "modular synth", "techno", "trap", "kampala"]


def test_extract_tags_empty_when_no_keywords():
    assert extract_tags("<html><body>no tags</body></html>") == []
