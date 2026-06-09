from __future__ import annotations

from urllib.parse import urlparse

from selectolax.parser import HTMLParser

from fusion.models import Act, MUSIC_TYPES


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
        slug = anchor.attributes.get("href", "").removeprefix("#")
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

    A detail block is an <h4 class="text-4xl-regular"> (the act name) sitting in
    a header row; its platform links are <a target="_blank"> elements that appear
    later in document order, until the next detail <h4>. We walk the whole tree in
    document order (selectolax's grouped CSS selector does NOT preserve document
    order in this version) and attribute each link to the most recent heading.
    """
    tree = HTMLParser(html)
    result: dict[str, dict[str, str]] = {}
    current: str | None = None
    for node in tree.root.traverse(include_text=False):
        if node.tag == "h4" and node.css_matches(".text-4xl-regular"):
            current = node.text(strip=True)
            result.setdefault(current, {})
        elif node.tag == "a" and current is not None:
            if node.attributes.get("target") != "_blank":
                continue
            href = node.attributes.get("href", "") or ""
            if not href.startswith("http"):
                continue
            platform = _platform_for(href)
            result[current].setdefault(platform, href)
    return result


def parse_acts(html: str) -> list[Act]:
    nav = parse_nav(html)
    links_by_name = parse_detail_links(html)
    acts: list[Act] = []
    for entry in nav:
        name = entry["name"]
        acts.append(
            Act(
                name=name,
                slug=entry["slug"],
                type=entry["type"],
                is_music=entry["type"] in MUSIC_TYPES,
                links=links_by_name.get(name, {}),
            )
        )
    return acts
