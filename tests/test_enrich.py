from fusion.enrich import enrich_acts
from fusion.models import Act

AFRORACK_HTML = (
    '<html><head><script type="application/ld+json">'
    '{"keywords":["Electronic","techno","dub techno","Kampala"]}'
    "</script></head><body></body></html>"
)


def _fake_fetcher(slug, url, **kwargs):
    if slug == "afrorack":
        return AFRORACK_HTML
    return None  # act with no bandcamp / failed fetch


def test_enrich_sets_genre_bpm_energy():
    acts = [
        Act("Afrorack", "afrorack", "Live Act", True,
            {"bandcamp": "https://hakunakulala.bandcamp.com/album/the-afrorack"}),
        Act("No Links", "no-links", "Band", True, {}),
    ]
    review = enrich_acts(acts, fetcher=_fake_fetcher)

    afro = acts[0]
    assert "techno" in afro.genres_fine
    assert afro.genre_family == "Techno"
    assert afro.bpm["source"] == "genre"
    assert afro.energy == "treibend"

    # act without bandcamp link is left unenriched
    assert acts[1].genres_fine == []
    assert acts[1].genre_family is None
    assert acts[1].bpm is None

    # unmapped tags surfaced for taxonomy review
    assert "kampala" in review["unmapped_tag_counts"]


def test_enrich_skips_non_music_and_linkless():
    acts = [Act("Talk Show", "talk-show", "Talk", False, {"bandcamp": "https://x"})]
    enrich_acts(acts, fetcher=_fake_fetcher)
    # non-music acts are not enriched even if they have a bandcamp link
    assert acts[0].genres_fine == []
