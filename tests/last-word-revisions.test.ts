import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureBytes, loadSuite, type FileRef } from "../src/index";
import { checkInventory, observeRead, requiredIds, semanticSummary, SUITE } from "../scripts/last-word-revisions-common";

test("LastWord revisions has exactly the required 18 authored rows and no skips", () => {
  const { manifest, cases } = loadSuite(SUITE);
  checkInventory(cases.map((row) => row.id));
  assert.equal(manifest.contract.reference, "authored");
  assert.match(manifest.contract.referenceNote!, /No expected answer is captured/);
  const counts: Record<string, number> = {};
  for (const row of cases) {
    assert.equal(row.skip, undefined, row.id);
    assert.ok(row.notes, row.id);
    counts[row.fn!] = (counts[row.fn!] ?? 0) + 1;
  }
  assert.deepEqual(counts, { summary: 2, acceptedBlocks: 5, readBlocks: 5, readMarkers: 6 });
});

test("a missing, additional, duplicated or reordered revision row fails inventory", () => {
  for (const ids of [requiredIds.slice(1), [...requiredIds, "extra"], [...requiredIds.slice(0, -1), requiredIds[0]!], [...requiredIds].reverse()]) {
    assert.throws(() => checkInventory(ids), /revision rows/);
  }
});

test("all six authored Word files resolve through the real fixture loader", () => {
  let files = 0;
  for (const row of loadSuite(SUITE).cases) {
    if (row.fn !== "readMarkers") continue;
    const bytes = fixtureBytes(SUITE, row.input.file as FileRef);
    assert.equal(Buffer.from(bytes).subarray(0, 2).toString(), "PK", row.id);
    files++;
  }
  assert.equal(files, 6);
});

test("summary extraction preserves a wrong count instead of repairing it", () => {
  for (const label of ["Kinds", "Block types"]) {
    assert.deepEqual(semanticSummary(`Document: T\nBlocks: 3\n${label}: 2 paragraph, 1 heading\nWords: 4\nTracked changes: 1 (1 deletion)`), {
      blocks: 3, types: [["paragraph", 2], ["heading", 1]], words: 4,
      pending: { total: 1, insertions: 0, deletions: 1, moves: 0, formatChanges: 0 },
    });
  }
  assert.throws(() => semanticSummary("Words: 4"), /missing Blocks/);
});

test("reader observation exposes non-body bookmarks and one-line band text", () => {
  const leaked = { text: "", bookmark: "outside_body", bold: true };
  assert.deepEqual(observeRead({ page: { header: { left: "visible", blocks: [{ runs: [leaked] }] } }, blocks: [{ runs: [{ text: "body" }] }] }), {
    bookmarks: [leaked], text: "bodyvisible",
  });
});
