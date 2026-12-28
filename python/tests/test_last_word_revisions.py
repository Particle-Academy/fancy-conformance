"""The Python loader must see the whole authored revision table and its files."""

import json
from pathlib import Path

from fancy_conformance import cases, fixture_bytes


def test_all_last_word_revision_rows_and_files_load():
    rows = cases("last-word/revisions")
    required = json.loads(
        (Path(__file__).resolve().parents[2] / "scripts/last-word-revisions-ids.json").read_text(
            encoding="utf-8"
        )
    )
    assert len(rows) == 18
    assert [row["id"] for row in rows] == required
    files = 0
    for row in rows:
        assert "skip" not in row
        if row["fn"] == "readMarkers":
            assert fixture_bytes("last-word/revisions", row["input"]["file"]).startswith(b"PK")
            files += 1
    assert files == 6
