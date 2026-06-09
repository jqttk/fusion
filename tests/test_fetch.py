from pathlib import Path

from fusion.fetch import fetch_program


def test_fetch_returns_cached_html_without_network(tmp_path: Path):
    cache = tmp_path / "program.html"
    cache.write_text("<html>cached</html>", encoding="utf-8")
    # force=False and an existing cache file -> no network call is made
    html = fetch_program(cache_path=cache, url="https://example.invalid/", force=False)
    assert html == "<html>cached</html>"
