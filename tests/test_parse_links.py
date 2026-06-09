from fusion.parse import parse_detail_links


def test_links_bucketed_by_platform(program_html):
    links = parse_detail_links(program_html)
    assert links["Adi Scotheque"] == {
        "bandcamp": "https://adiscotheque.bandcamp.com/album/goes-dancing",
        "instagram": "https://www.instagram.com/adiscotheque/",
    }
    assert links["Afrorack"]["bandcamp"] == "https://hakunakulala.bandcamp.com/album/the-afrorack"
    assert links["Afrorack"]["youtube"] == "https://www.youtube.com/watch?v=abc123"


def test_acts_without_detail_block_absent(program_html):
    links = parse_detail_links(program_html)
    # Abgrund has a nav entry but no detail block in the fixture
    assert "Abgrund" not in links
