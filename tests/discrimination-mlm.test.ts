import assert from "node:assert/strict";
import { test } from "node:test";

import { loadSuite } from "../src/index";
import { ATTRIBUTION_FNS, attribution, compensation, correction, type Mutations } from "./mlm-probe";

/**
 * Do the `mlm/*` suites CATCH a wrong implementation?
 *
 * The control comes first: an unmutated probe passes every row it reads. Each
 * mutant is a mistake a competent port would make, and asserts the EXACT rows
 * it fails, so deleting the row that catches it turns this file red.
 */

const SUITES = {
  "mlm/compensation": { rows: 50, run: (c: any, m: Mutations) => compensation(c.fn, c.input, m) },
  "mlm/referral-attribution": { rows: 52, run: (c: any, m: Mutations) => attribution(c.fn, c.input, m) },
  "mlm/sponsor-correction": { rows: 23, run: (c: any, m: Mutations) => correction(c.input, m) },
};
type SuiteId = keyof typeof SUITES;

/** The four-digit ids this implementation FAILS. */
function failing(suite: SuiteId, m: Mutations = {}): string[] {
  const { rows, run } = SUITES[suite];
  const { cases } = loadSuite(suite);
  assert.equal(cases.length, rows, `${suite} lost or gained rows; re-derive every mutant's set`);
  return cases
    .filter((c) => suite !== "mlm/referral-attribution" || ATTRIBUTION_FNS.includes(c.fn!))
    .filter((c) => {
      try {
        assert.deepStrictEqual(run(c, m), c.expected);
        return false;
      } catch {
        return true;
      }
    })
    .map((c) => c.id.slice(0, 4));
}

for (const suite of Object.keys(SUITES) as SuiteId[]) {
  test(`THE CONTROL: the probe passes every row of ${suite} it reads`, () => {
    assert.deepEqual(failing(suite), [], "the control fails a row, so every mutant below proves nothing");
  });
}

const MUTANTS: Array<[SuiteId, keyof Mutations, string[]]> = [
  ["mlm/compensation", "zeroMultiplierFallsThrough", ["0012"]],
  ["mlm/compensation", "objectTierTakesDefault", ["0011"]],
  ["mlm/compensation", "inheritedTierFound", ["0014"]],
  ["mlm/compensation", "skippedUplineUsesALevel", ["0017", "0018"]],
  ["mlm/compensation", "compressionOffByDefault", ["0017", "0018", "0046", "0048", "0049", "0050"]],
  ["mlm/compensation", "zeroRewardKeepsLevel", ["0012", "0015", "0016"]],
  ["mlm/compensation", "paysNegative", ["0016", "0029"]],
  ["mlm/compensation", "noOriginInVisited", ["0022", "0025"]],
  ["mlm/compensation", "unilevelClimbsPlacement", ["0030", "0034"]],
  ["mlm/compensation", "noSponsorFallback", ["0032"]],
  ["mlm/compensation", "factorTimesMultiplierFirst", ["0036"]],
  ["mlm/compensation", "emptyFactorsTakeDefault", ["0005"]],
  ["mlm/compensation", "mathRound", ["0040", "0041"]],
  ["mlm/compensation", "halfToEven", ["0038", "0040", "0041"]],
  ["mlm/compensation", "floorPlusHalf", ["0042"]],
  ["mlm/compensation", "matrixUnlimited", ["0050"]],
  ["mlm/referral-attribution", "unicodeLowerAndTrim", ["0208", "0209"]],
  ["mlm/referral-attribution", "encodeURIComponentOnly", ["0103"]],
  ["mlm/referral-attribution", "scopeCountsCharacters", ["0109"]],
  ["mlm/referral-attribution", "windowExclusive", ["0305"]],
  ["mlm/referral-attribution", "acceptsScanAfterSignup", ["0306"]],
  ["mlm/referral-attribution", "expiryInclusive", ["0308"]],
  ["mlm/referral-attribution", "noFallThrough", ["0310", "0311"]],
  ["mlm/referral-attribution", "directCycleOnly", ["0314"]],
  ["mlm/referral-attribution", "lastTouchKeepsStoreOrderOnTies", ["0317"]],
  ["mlm/sponsor-correction", "reasonUnicodeTrim", ["0005"]],
  ["mlm/sponsor-correction", "reasonCountsCharacters", ["0007"]],
  ["mlm/sponsor-correction", "truthyAuthorizes", ["0012"]],
  ["mlm/sponsor-correction", "defaultAllows", ["0010"]],
  ["mlm/sponsor-correction", "existenceBeforeAuthorization", ["0014"]],
  ["mlm/sponsor-correction", "authorizationBeforeReason", ["0013"]],
  ["mlm/sponsor-correction", "correctsUnsetSponsor", ["0017"]],
  ["mlm/sponsor-correction", "auditsNoOp", ["0018", "0023"]],
  ["mlm/sponsor-correction", "storesReasonUntrimmed", ["0002"]],
];

for (const [suite, mutation, ids] of MUTANTS) {
  test(`${suite}: ${mutation} fails exactly ${ids.join(", ")}`, () => {
    assert.ok(ids.length > 0, "a mutant no row catches is a gap: add a row");
    assert.deepEqual(failing(suite, { [mutation]: true }), ids);
  });
}
