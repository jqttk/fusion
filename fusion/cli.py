from __future__ import annotations

from pathlib import Path

from fusion.build import build_dataset, write_dataset
from fusion.official import build_acts, build_timetable, fetch_official, write_timetable
from fusion.similar import compute_similar

ROOT = Path(__file__).resolve().parent.parent
TIMETABLE_PATH = ROOT / "web" / "timetable.json"


def main(force: bool = False) -> None:
    # Official Fusion timetable app is the backbone: every act + DJ set, with
    # official genres and real set times.
    records = fetch_official(force=force)
    acts = build_acts(records)

    timetable = build_timetable(records, acts)
    write_timetable(timetable, TIMETABLE_PATH)

    try:
        compute_similar(acts)
    except Exception as e:  # noqa: BLE001 — similarity is a nice-to-have, never fatal
        print(f"WARN similar skipped: {e}")

    data = build_dataset(acts, timetable_path=TIMETABLE_PATH)
    write_dataset(data)

    c = data["counts"]
    tt = timetable
    print(
        f"{c['total']} acts ({c['music']} music) | with_genre {c['with_genre']} "
        f"| similar {sum(1 for a in acts if a.similar)} -> web/data.json"
    )
    print(
        f"timetable: {len(tt['sets'])} sets · {len(tt['floors'])} floors · "
        f"{len(tt['days'])} days ({tt['status']}) -> web/timetable.json"
    )


if __name__ == "__main__":
    import sys

    main(force="--force" in sys.argv)
