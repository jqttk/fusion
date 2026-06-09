from pathlib import Path

from fusion.bandcamp import fetch_bandcamp


def test_fetch_bandcamp_uses_cache_without_network(tmp_path: Path):
    cache_dir = tmp_path / "bc"
    cache_dir.mkdir()
    (cache_dir / "afrorack.html").write_text("<html>cached</html>", encoding="utf-8")
    html = fetch_bandcamp(
        "afrorack",
        "https://example.invalid/",
        cache_dir=cache_dir,
        force=False,
    )
    assert html == "<html>cached</html>"


def test_fetch_bandcamp_returns_none_for_blank_url(tmp_path: Path):
    assert fetch_bandcamp("x", "", cache_dir=tmp_path, force=False) is None
