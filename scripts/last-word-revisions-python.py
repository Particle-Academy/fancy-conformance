"""Run the authored revision table against a real LastWord Python checkout."""

import json
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
if len(sys.argv) != 3:
    raise RuntimeError("usage: runtime-root expected-suite-version")
sys.path[:0] = [str(Path(sys.argv[1]) / "src"), str(root / "python/src")]
import last_word  # noqa: E402
from fancy_conformance import cases, fixture_bytes, run_table, version  # noqa: E402
from last_word.schema import revisions  # noqa: E402

suite = "last-word/revisions"
required = json.loads((root / "scripts/last-word-revisions-ids.json").read_text())
if len(required) != 18 or [row["id"] for row in cases(suite)] != required:
    raise RuntimeError("LastWord row inventory differs")
if version() != sys.argv[2]:
    raise RuntimeError("unexpected fixture version")


def summary_value(text):
    def number(key):
        found = re.search(rf"^{key}: (\d+)$", text, re.M)
        if not found:
            raise RuntimeError(f"missing {key} summary line")
        return int(found[1])

    found = re.search(r"^Block types: (.+)$", text, re.M)
    types = []
    if found:
        for part in found[1].split(", "):
            count = re.fullmatch(r"(\d+) (.+)", part)
            if not count:
                raise RuntimeError("malformed block type count")
            types.append([count[2], int(count[1])])
    found = re.search(r"^Tracked changes: (\d+)(?: \((.+)\))?$", text, re.M)
    pending = None
    if found:
        pending = {"total": int(found[1])}
        for kind, key in [
            ("insertion", "insertions"),
            ("deletion", "deletions"),
            ("move", "moves"),
            ("formatting change", "formatChanges"),
        ]:
            count = re.search(rf"(\d+) {kind}s?(?:,|$)", found[2] or "")
            pending[key] = int(count[1]) if count else 0
    return {
        "blocks": number("Blocks"),
        "types": types,
        "words": number("Words"),
        "pending": pending,
    }


def observe(value):
    bookmarks = []
    text = []

    def walk(one, path=()):
        if isinstance(one, list):
            for item in one:
                walk(item, path)
        elif isinstance(one, dict):
            if isinstance(one.get("text"), str):
                text.append(one["text"])
            if isinstance(one.get("bookmark"), str):
                bookmarks.append(one)
            bands = {"header", "footer", "firstHeader", "firstFooter", "evenHeader", "evenFooter"}
            for key in sorted(one):
                plain_band = len(path) >= 2 and path[-2] == "page" and path[-1] in bands
                if plain_band and key in {"left", "center", "right"} and isinstance(one[key], str):
                    text.append(one[key])
                else:
                    walk(one[key], (*path, key))

    walk(value)
    return {"bookmarks": bookmarks, "text": "".join(text)}


def execute(row):
    value = row["input"]
    match row["fn"]:
        case "summary":
            return summary_value(last_word.describe(value["doc"]))
        case "acceptedBlocks":
            return revisions.accepted_blocks(value["doc"]["blocks"])
        case "readBlocks":
            return last_word.read(last_word.to_bytes(value["doc"]))["blocks"]
        case "readMarkers":
            return observe(last_word.read(fixture_bytes(suite, value["file"])))
        case _:
            raise RuntimeError("unknown LastWord operation")


summary = run_table(suite, execute, language="python")
print(json.dumps(summary, ensure_ascii=False))
sys.exit(0 if summary["ok"] and summary["skipped"] == 0 else 1)
