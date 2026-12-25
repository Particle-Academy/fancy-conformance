import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";

import { loadSuite } from "../src/index";

test("independent canonical byte vectors retain all ten awkward forms", () => {
  const { cases } = loadSuite("hash-chain/canonical");
  assert.equal(cases.length, 10);
  for (const row of cases) {
    const input = row.input as { previous: string };
    const expected = row.expected as { canonical: string; sha256: string; chain_hash: string };
    const bytes = Buffer.from(expected.canonical, "utf8");
    assert.equal(createHash("sha256").update(bytes).digest("hex"), expected.sha256, row.id);
    assert.equal(createHash("sha256").update(input.previous + "\n").update(bytes).digest("hex"), expected.chain_hash, row.id);
  }
});
