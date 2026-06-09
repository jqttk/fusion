from fusion.bandcamp import act_tags, find_release_url

ARTIST_HTML = (
    '<html><body><ol id="music-grid">'
    '<li><a href="/album/first-record">First</a></li>'
    '<li><a href="/album/second">Second</a></li>'
    "</ol></body></html>"
)
RELEASE_HTML = (
    '<html><head><script type="application/ld+json">'
    '{"keywords":["house","deep house","Berlin"]}'
    "</script></head><body></body></html>"
)
DIRECT_ALBUM_HTML = (
    '<html><head><script type="application/ld+json">'
    '{"keywords":["techno"]}</script></head><body></body></html>'
)


def test_find_release_url_resolves_relative():
    assert find_release_url(ARTIST_HTML, "https://agplaste.bandcamp.com/") == \
        "https://agplaste.bandcamp.com/album/first-record"


def test_find_release_url_none_when_absent():
    assert find_release_url("<html><body>nothing</body></html>", "https://x.bandcamp.com/") is None


def test_act_tags_follows_artist_page_to_release():
    def fake(slug, url, **kw):
        if slug == "agplaste":
            return ARTIST_HTML
        if slug == "agplaste__release":
            return RELEASE_HTML
        return None
    tags = act_tags("agplaste", "https://agplaste.bandcamp.com/", fetcher=fake)
    assert tags == ["house", "deep house", "berlin"]


def test_act_tags_direct_when_page_has_tags():
    def fake(slug, url, **kw):
        return DIRECT_ALBUM_HTML  # page already has tags -> no follow needed
    tags = act_tags("x", "https://x.bandcamp.com/album/y", fetcher=fake)
    assert tags == ["techno"]
