import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSuite } from "../src/index";
import type { Language } from "../src/types";

const surfaces = ["wire", "collector", "cors", "heatmap", "sessions", "pixel", "prune", "paths"];
for (const surface of surfaces) {
  test(`heuristics/${surface} declares authored, purposeful fixtures`, () => {
    const suite = loadSuite(`heuristics/${surface}`);
    assert.equal(suite.manifest.contract.reference, "authored");
    assert.ok(suite.manifest.contract.referenceNote?.includes("README"));
    assert.ok(suite.cases.length >= 5, "a single happy path is not a conformance surface");
    for (const row of suite.cases) {
      assert.ok(row.notes, `${row.id} lost its purpose`);
      const inapplicable: Language[] = surface === "collector" ? ["php", "python"] : surface === "paths" ? [] : ["node"];
      for (const language of inapplicable) assert.ok(row.skip?.[language], `${row.id} must explain ${language} applicability`);
    }
  });
}
