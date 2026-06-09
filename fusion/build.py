from __future__ import annotations

import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from fusion.models import Act

DEFAULT_OUTPUT = Path("web/data.json")


def build_dataset(acts: list[Act]) -> dict:
    by_type = Counter(a.type for a in acts)
    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "counts": {
            "total": len(acts),
            "music": sum(1 for a in acts if a.is_music),
            "by_type": dict(by_type),
        },
        "acts": [a.to_dict() for a in acts],
    }


def write_dataset(data: dict, output_path: Path = DEFAULT_OUTPUT) -> None:
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
    )
