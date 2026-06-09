from __future__ import annotations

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
