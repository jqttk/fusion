from fusion.models import Act
from fusion.parse import parse_acts


def test_parse_acts_merges_nav_and_links(program_html):
    acts = parse_acts(program_html)
    assert all(isinstance(a, Act) for a in acts)
    by_name = {a.name: a for a in acts}

    adi = by_name["Adi Scotheque"]
    assert adi.slug == "adi-scotheque"
    assert adi.type == "Live Act"
    assert adi.is_music is True
    assert adi.links["bandcamp"] == "https://adiscotheque.bandcamp.com/album/goes-dancing"


def test_non_music_flag_and_empty_links(program_html):
    by_name = {a.name: a for a in parse_acts(program_html)}
    cosmic = by_name["A Cosmic Threshold"]
    assert cosmic.is_music is False
    # Performance act has no detail block -> no links
    assert cosmic.links == {}
