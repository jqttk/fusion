from fusion.parse import parse_nav


def test_parse_nav_extracts_all_entries(program_html):
    entries = parse_nav(program_html)
    names = [e["name"] for e in entries]
    assert names == ["Abgrund", "A Cosmic Threshold", "Adi Scotheque", "Afrorack"]


def test_parse_nav_extracts_type_and_slug(program_html):
    entries = parse_nav(program_html)
    by_name = {e["name"]: e for e in entries}
    assert by_name["Abgrund"]["type"] == "Band"
    assert by_name["Abgrund"]["slug"] == "abgrund"
    assert by_name["A Cosmic Threshold"]["type"] == "Performance"
    assert by_name["A Cosmic Threshold"]["slug"] == "a-cosmic-threshold"
    assert by_name["Adi Scotheque"]["type"] == "Live Act"
