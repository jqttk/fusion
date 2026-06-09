from pathlib import Path

import pytest

FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture
def program_html() -> str:
    return (FIXTURES / "program_sample.html").read_text(encoding="utf-8")
