from __future__ import annotations

from urllib.parse import urlparse

from selectolax.parser import HTMLParser


def parse_nav(html: str) -> list[dict]:
    """Extract one entry per act from the navigation list.

    Each nav entry is an <a href="#slug"> containing an <h4 class="ff-fix1">
    (the act name) and a type badge <div class="rounded-lg">.
    """
    tree = HTMLParser(html)
    entries: list[dict] = []
    for anchor in tree.css('a[href^="#"]'):
        heading = anchor.css_first("h4.ff-fix1")
        if heading is None:
            continue
        name = heading.text(strip=True)
        slug = anchor.attributes.get("href", "").lstrip("#")
        badge = anchor.css_first("div.rounded-lg")
        type_ = badge.text(strip=True) if badge is not None else ""
        entries.append({"name": name, "type": type_, "slug": slug})
    return entries


PLATFORM_BY_DOMAIN = {
    "bandcamp.com": "bandcamp",
    "soundcloud.com": "soundcloud",
    "spotify.com": "spotify",
    "youtube.com": "youtube",
    "youtu.be": "youtube",
    "instagram.com": "instagram",
    "vimeo.com": "vimeo",
}


def _platform_for(url: str) -> str:
    host = urlparse(url).netloc.lower()
    if host.startswith("www."):
        host = host[4:]
    for domain, platform in PLATFORM_BY_DOMAIN.items():
        if host == domain or host.endswith("." + domain):
            return platform
    return "website"


def parse_detail_links(html: str) -> dict[str, dict[str, str]]:
    """Map act name -> {platform: url} from the detail blocks.

    A detail block is an <h4 class="text-4xl-regular"> (act name) followed by
    <a target="_blank"> links until the next such <h4>. We walk siblings from
    each heading to collect its links, stopping at the next detail heading.

    Note: selectolax's grouped CSS selector (comma-separated) does NOT return
    nodes in document order in this version — it batches by selector. We use
    the sibling-walking fallback instead.
    """
    tree = HTMLParser(html)
    result: dict[str, dict[str, str]] = {}
    for heading in tree.css("h4.text-4xl-regular"):
        name = heading.text(strip=True)
        result.setdefault(name, {})
        sib = heading.next
        while sib is not None:
            # Stop at the next detail heading
            if sib.tag == "h4" and sib.css_matches(".text-4xl-regular"):
                break
            for anchor in sib.css('a[target="_blank"]'):
                href = anchor.attributes.get("href", "") or ""
                if not href.startswith("http"):
                    continue
                platform = _platform_for(href)
                result[name].setdefault(platform, href)
            # Also check if the sibling itself is an anchor
            if sib.tag == "a":
                try:
                    if sib.attributes.get("target") == "_blank":
                        href = sib.attributes.get("href", "") or ""
                        if href.startswith("http"):
                            platform = _platform_for(href)
                            result[name].setdefault(platform, href)
                except Exception:
                    pass
            sib = sib.next
    return result
