import assert from "node:assert/strict";
import { test } from "node:test";
import { listSuites, loadSuite } from "../src/index";

test("screens is an authored suite for all three template runtimes", () => {
  assert.ok(listSuites().includes("template/screens"));
  const suite = loadSuite("template/screens");
  assert.equal(suite.manifest.contract.reference, "authored");
  assert.deepEqual(suite.manifest.contract.implementations.map((leg) => leg.language).sort(), ["node", "php", "python"]);
  assert.equal(suite.cases.length, 249);
});

test("screens has a complete unique ordered inventory and never skips", () => {
  const rows = loadSuite("template/screens").cases;
  const ids = rows.map((row) => row.id);
  assert.deepEqual(ids, [...new Set(ids)].sort());
  assert.ok(rows.every((row) => !row.skip || Object.keys(row.skip).length === 0));
  assert.ok(rows.every((row) => row.notes && row.notes.includes("SPEC.md")));
});
