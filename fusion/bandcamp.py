from __future__ import annotations

import json
import re
import time
from pathlib import Path
from urllib.parse import urljoin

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


_RELEASE_RE = re.compile(r'href="(/(?:album|track)/[^"#?]+)"')


def find_release_url(html: str, base_url: str) -> str | None:
    """First album/track URL linked from a Bandcamp artist page (absolute)."""
    match = _RELEASE_RE.search(html)
    if not match:
        return None
    return urljoin(base_url, match.group(1))


def act_tags(slug: str, url: str, fetcher=None) -> list[str]:
    """Genre tags for an act. If the linked page is an artist root with no tags,
    follow its first release and read tags there. `fetcher(slug, url) -> html|None`
    is injectable for tests; the followed release is cached under '<slug>__release'.
    """
    if fetcher is None:
        fetcher = fetch_bandcamp
    html = fetcher(slug, url)
    if not html:
        return []
    tags = extract_tags(html)
    if tags:
        return tags
    release = find_release_url(html, url)
    if not release:
        return []
    html2 = fetcher(f"{slug}__release", release)
    if not html2:
        return []
    return extract_tags(html2)
