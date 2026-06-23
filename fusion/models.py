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
    genres_fine: list[str] = field(default_factory=list)
    genre_family: str | None = None
    bpm: dict | None = None
    energy: str | None = None
    similar: list = field(default_factory=list)
    description: str | None = None

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "slug": self.slug,
            "type": self.type,
            "is_music": self.is_music,
            "links": self.links,
            "genres_fine": self.genres_fine,
            "genre_family": self.genre_family,
            "bpm": self.bpm,
            "energy": self.energy,
            "similar": self.similar,
            "description": self.description,
        }
