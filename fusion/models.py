from __future__ import annotations

from dataclasses import dataclass, field

MUSIC_TYPES: set[str] = {"Band", "Live Act", "DJ"}


@dataclass
class Act:
    name: str
    slug: str
    type: str
    is_music: bool
    links: dict[str, str] = field(default_factory=dict)

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "slug": self.slug,
            "type": self.type,
            "is_music": self.is_music,
            "links": self.links,
        }
