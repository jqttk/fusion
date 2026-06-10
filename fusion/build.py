from __future__ import annotations

import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from fusion.models import Act

DEFAULT_OUTPUT = Path("web/data.json")


def _read_timetable_meta(timetable_path: Path) -> tuple[bool, int | None]:
    try:
        tt = json.loads(Path(timetable_path).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return False, None
    available = tt.get("status") != "sample" and bool(tt.get("sets"))
    season: int | None = None
    days = tt.get("days") or []
    if available and days:
        try:
            season = int(str(days[0]["date"])[:4])
        except (KeyError, ValueError, TypeError):
            season = None
    return available, season


def build_dataset(acts: list[Act], timetable_path: Path | None = None) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    by_type = Counter(a.type for a in acts)
    by_family = Counter(a.genre_family for a in acts if a.genre_family)
    timetable_available, season = (False, None)
    if timetable_path is not None:
        timetable_available, season = _read_timetable_meta(timetable_path)
    return {
        "generated_at": now,
        "counts": {
            "total": len(acts),
            "music": sum(1 for a in acts if a.is_music),
            "by_type": dict(by_type),
            "by_family": dict(by_family),
            "with_genre": sum(1 for a in acts if a.genres_fine),
        },
        "meta": {
            "generated_at": now,
            "timetable_available": timetable_available,
            "season": season,
        },
        "acts": [a.to_dict() for a in acts],
    }


def write_dataset(data: dict, output_path: Path = DEFAULT_OUTPUT) -> None:
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
    )
