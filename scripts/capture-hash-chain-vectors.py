"""One-time, language-neutral byte vectors from the documented signing contract.

Expected bytes and SHA-256 hashes come from Python's stdlib, not either PHP
implementation. This is independent interoperability data, not a new format.
"""

import hashlib
import json
from pathlib import Path


def main() -> None:
    output = Path(__file__).resolve().parents[1] / "suites/hash-chain/canonical"
    target = output / "cases.json"
    if target.exists():
        raise RuntimeError("Frozen hash-chain vectors already exist; append new cases instead")
    values = [
        ("empty-object", {}),
        ("empty-list", []),
        ("numeric-keys", {"1": "one", "0": "zero", "010": "leading", "10": "ten", "2": "two"}),
        ("nested-order", {"z": {"b": 2, "a": 1}, "a": [{"y": False, "x": None}, []]}),
        (
            "unicode",
            {"\U0001f511": "Zo\u00eb / \u898b\u672c\u2028\u2029\U0001f642", "\uff61": "a/b\\c"},
        ),
        ("null-and-bool", {"n": None, "true": True, "false": False}),
        ("integer-above-double", {"sign_count": 9007199254740993}),
        ("negative-integer", -9007199254740993),
        ("integer-max", 9223372036854775807),
        ("list-order", [3, 1, 2, {}, [], 'quote: " slash: / backslash: \\']),
    ]
    rows = []
    for index, (name, value) in enumerate(values, 1):
        canonical = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
        previous = "0" * 64 if index % 2 else "ab" * 32
        rows.append(
            {
                "id": f"{index:04d}-{name}",
                "title": name.replace("-", " "),
                "since": "0.69.0",
                "fn": "canonicalAndHash",
                "input": {"json": json.dumps(value, ensure_ascii=True), "previous": previous},
                "expected": {
                    "canonical": canonical,
                    "sha256": hashlib.sha256(canonical.encode("utf-8")).hexdigest(),
                    "chain_hash": hashlib.sha256(
                        (previous + "\n" + canonical).encode("utf-8")
                    ).hexdigest(),
                },
                "notes": (
                    "Expected bytes and hashes calculated independently "
                    "with Python json and hashlib."
                ),
            }
        )
    output.mkdir(parents=True, exist_ok=True)
    target.write_text(
        json.dumps(
            {
                "$schema": "../../../schema/case-table.schema.json",
                "suite": "hash-chain/canonical",
                "cases": rows,
            },
            ensure_ascii=True,
            indent=4,
        )
        + "\n",
        encoding="utf-8",
        newline="\n",
    )
    print(json.dumps({"cases": len(rows), "oracle": "Python stdlib json and hashlib"}))


if __name__ == "__main__":
    main()
