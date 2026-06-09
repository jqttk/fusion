from __future__ import annotations

import json
import re
import time
from pathlib import Path

from curl_cffi import requests

DEFAULT_CACHE_DIR = Path(__file__).resolve().parent.parent / "cache" / "bandcamp"
RATE_LIMIT_SECONDS = 1.2


def fetch_bandcamp(
    slug: str,
    url: str,
    cache_dir: Path = DEFAULT_CACHE_DIR,
    force: bool = False,
) -> str | None:
    """Return the Bandcamp page HTML for an act, cached per slug.

    Uses curl_cffi with Chrome TLS impersonation (Bandcamp's Fastly layer 403s
    plain clients). Reads cache unless force=True. Returns None if the url is
    blank or the fetch fails (act simply gets no genre). Rate-limited on live
    fetches.
    """
    if not url:
        return None
    cache_dir = Path(cache_dir)
    cache_path = cache_dir / f"{slug}.html"
    if cache_path.exists() and not force:
        return cache_path.read_text(encoding="utf-8")
    try:
        response = requests.get(url, impersonate="chrome", timeout=30)
        if response.status_code != 200:
            return None
        html = response.text
    except Exception:
        return None
    cache_dir.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(html, encoding="utf-8")
    time.sleep(RATE_LIMIT_SECONDS)
    return html


_KEYWORDS_RE = re.compile(r'"keywords"\s*:\s*(\[[^\]]*\])')


def extract_tags(html: str) -> list[str]:
    """Extract genre tags from a Bandcamp page's ld+json `keywords` array.

    Returns lowercased tags in page order, deduped. Empty if none found.
    (The last keyword is often a location, not a genre; the taxonomy step
    decides what is a real genre — here we just return the raw tags.)
    """
    match = _KEYWORDS_RE.search(html)
    if not match:
        return []
    try:
        raw = json.loads(match.group(1))
    except json.JSONDecodeError:
        return []
    seen: dict[str, None] = {}
    for tag in raw:
        if isinstance(tag, str) and tag.strip():
            seen.setdefault(tag.strip().lower(), None)
    return list(seen)
