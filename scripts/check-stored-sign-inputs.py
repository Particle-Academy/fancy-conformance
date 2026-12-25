"""Independent stdlib check of frozen PHP signing inputs and sealed digests."""

import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "python" / "src"))

from fancy_conformance import cases, fixture_bytes


def refuse_float(value: str) -> None:
    raise ValueError(f"Signing hash inputs cannot contain floats: {value}")


def main() -> None:
    suite = "sign/stored-inputs"
    results = []
    for row in cases(suite):
        source = row["input"]
        preimage = json.loads(
            fixture_bytes(suite, source["preimage"]),
            parse_float=refuse_float,
            parse_constant=refuse_float,
        )
        # For valid Unicode scalar keys, code-point order equals UTF-8 byte order.
        # Python integers are exact and a dict remains distinct from an empty list.
        canonical = json.dumps(
            preimage, ensure_ascii=False, sort_keys=True, separators=(",", ":")
        ).encode("utf-8")
        assert canonical == fixture_bytes(suite, source["canonical"]), row["id"]
        digest = hashlib.sha256(canonical).hexdigest()
        assert digest == row["expected"]["sha256"], row["id"]
        binding = source["binding"]
        records = json.loads(fixture_bytes(suite, source["signatures"]))
        assert records[binding["index"]][binding["field"]] == digest, row["id"]
        results.append({"id": row["id"], "sha256": digest})
    assert len(results) == 3
    print(json.dumps({"ok": True, "independent_oracle": "Python stdlib", "cases": results}))


if __name__ == "__main__":
    main()
