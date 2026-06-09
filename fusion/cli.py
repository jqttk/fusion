from __future__ import annotations

from fusion.build import build_dataset, write_dataset
from fusion.fetch import fetch_program
from fusion.parse import parse_acts


def main(force: bool = False) -> None:
    html = fetch_program(force=force)
    acts = parse_acts(html)
    data = build_dataset(acts)
    write_dataset(data)
    c = data["counts"]
    print(f"{c['total']} acts ({c['music']} music) -> web/data.json")


if __name__ == "__main__":
    import sys

    main(force="--force" in sys.argv)
