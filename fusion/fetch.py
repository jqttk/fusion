from __future__ import annotations

from pathlib import Path

import httpx

PROGRAM_URL = "https://fusion-festival.de/de/program"
DEFAULT_CACHE = Path(__file__).resolve().parent.parent / "cache" / "program.html"
USER_AGENT = "fusion-sonic-companion/0.1 (personal, non-commercial)"


def fetch_program(
    cache_path: Path = DEFAULT_CACHE,
    url: str = PROGRAM_URL,
    force: bool = False,
) -> str:
    """Return the program page HTML, using an on-disk cache.

    Reads from cache unless force=True or the cache is missing. On a network
    fetch, the result is written to cache_path. Rate-friendly: one request.
    """
    cache_path = Path(cache_path)
    if cache_path.exists() and not force:
        return cache_path.read_text(encoding="utf-8")

    with httpx.Client(timeout=30.0, headers={"User-Agent": USER_AGENT}) as client:
        response = client.get(url, follow_redirects=True)
        response.raise_for_status()
        html = response.text

    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(html, encoding="utf-8")
    return html
