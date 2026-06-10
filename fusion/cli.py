from __future__ import annotations

import json
from pathlib import Path

from fusion.build import build_dataset, write_dataset
from fusion.enrich import enrich_acts
from fusion.links import enrich_links
from fusion.fetch import fetch_program
from fusion.parse import parse_acts
from fusion.similar import compute_similar

REVIEW_PATH = Path(__file__).resolve().parent.parent / "cache" / "unmapped_tags.json"


def main(force: bool = False) -> None:
    html = fetch_program(force=force)
    acts = parse_acts(html)
    try:
        review = enrich_acts(acts)
    except Exception as e:  # noqa: BLE001 — CI darf an Bandcamp-Blocks nicht sterben
        print(f"WARN enrich skipped: {e}")
        review = {"enriched": 0, "unmapped_tag_counts": {}}
    try:
        links_added = enrich_links(acts)
    except Exception as e:  # noqa: BLE001
        print(f"WARN links skipped: {e}")
        links_added = {"added_spotify": 0, "added_soundcloud": 0}
    try:
        compute_similar(acts)
    except Exception as e:  # noqa: BLE001
        print(f"WARN similar skipped: {e}")
    data = build_dataset(acts, timetable_path=Path(__file__).resolve().parent.parent / "web" / "timetable.json")
    write_dataset(data)

    # Write the unmapped-tag review list (most common first) to grow the taxonomy.
    REVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    ranked = dict(
        sorted(review["unmapped_tag_counts"].items(), key=lambda kv: kv[1], reverse=True)
    )
    REVIEW_PATH.write_text(json.dumps(ranked, ensure_ascii=False, indent=2), encoding="utf-8")

    c = data["counts"]
    print(
        f"{c['total']} acts ({c['music']} music) | enriched {review['enriched']} "
        f"| with_genre {c['with_genre']} | similar {sum(1 for a in acts if a.similar)} -> web/data.json"
    )
    print(f"{len(ranked)} unmapped tags -> {REVIEW_PATH}")
    print(f"+links: spotify {links_added['added_spotify']} · soundcloud {links_added['added_soundcloud']}")


if __name__ == "__main__":
    import sys

    main(force="--force" in sys.argv)
