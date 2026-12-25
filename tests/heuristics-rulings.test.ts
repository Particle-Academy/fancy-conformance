import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { loadSuite } from "../src/index";
import { probe, type Mutation } from "./heuristics-probe";

// wire: re-frozen in 0.69.0, when row 0005 alone changed: its UUID and long hex
// parts are now :token in the stored path. The other nineteen are as released.
const original = {"wire": {"count": 20, "sha256": "5a3fe77ef1cafa984fbbf31ba3d7b51fd49870140bd59d1cc30dc18e4379f99c"}, "collector": {"count": 17, "sha256": "cb2b24ecba24dbfb7b76fe0d0c12fc001f62d53ba3620a23043e49a919e9b7e8"}, "cors": {"count": 14, "sha256": "34178c114a87275120b35b629c620cd1a80c0e6c7c876d3036994ebc4800ac91"}, "heatmap": {"count": 7, "sha256": "343212d54655725896f207fe6e1f729524523b4eecd0720bf07e6f5a287e6f00"}, "sessions": {"count": 7, "sha256": "61613c9223c0ccd2ea4482d81b0b9f9b027b14da2cfaa6e9055ea9e9cd47faef"}};
for (const [surface, frozen] of Object.entries(original)) {
  test(`heuristics/${surface}: all released 0.67 rows remain unchanged`, () => {
    const rows = loadSuite(`heuristics/${surface}`).cases.slice(0, frozen.count);
    assert.equal(createHash("sha256").update(JSON.stringify(rows)).digest("hex"), frozen.sha256);
  });
}

function failing(surface: string, mutation = ""): string[] {
  return loadSuite(`heuristics/${surface}`).cases.filter(row => surface !== "wire" || Number(row.id.slice(0,4)) > 20)
    .filter(row => {
      try { assert.deepStrictEqual(probe(surface, row.input, mutation as Mutation), row.expected); return false; }
      catch { return true; }
    }).map(row => row.id.slice(0,4));
}
for (const surface of ["wire", "pixel", "prune", "paths"]) {
  test(`CONTROL: reviewed ${surface} contract`, () => assert.deepEqual(failing(surface), []));
}
const guards: [string,string,string[]][] = [
  ["wire","truncateEventId",["0021","0025","0026"]],
  ["wire","normalizeEventId",["0024"]],
  ["wire","utf16EventId",["0025","0026"]],
  ["wire","acceptInvalidEventId",["0021","0022","0025","0026"]],
  ["wire","keepEmptyEventId",["0023"]],
  ["wire","unboundedEnvelope",["0027"]],
  ["pixel","keepPixelQuery",["0001","0002","0003","0004","0005"]],
  ["pixel","noPixelRoot",["0003","0004"]],
  ["pixel","pixelLengthBeforeStrip",["0005"]],
  ["pixel","unboundedPixelPath",["0006","0007"]],
  ["pixel","noPixelSkew",["0010","0011"]],
  ["pixel","exclusivePixelSkew",["0009","0011"]],
  ["pixel","ignoreConfiguredPixelSkew",["0011"]],
  ["pixel","applyPixelSkewToTrusted",["0012"]],
  ["prune","doubleCountPointer",["0001","0002","0003","0005"]],
  ["prune","ignorePointerRetention",["0001","0002","0003","0005"]],
  ["prune","clampWindowOrder",["0002"]],
  ["prune","inclusivePrune",["0001","0002","0003"]],
  ["prune","dryRunWrites",["0001","0002","0003","0005"]],
  ["prune","skipOtherRetention",["0001","0005"]],
  ["wire","keepSecrets",["0028"]],
  ["pixel","keepSecrets",["0013"]],
  ["paths","keepSecrets",["0019","0020","0021","0022","0023","0025","0026","0027","0028","0029","0030","0031","0032","0033","0034","0035","0036","0037","0038","0039","0041","0044","0046","0047","0049","0050","0053","0054","0055","0056","0057","0059","0061","0062","0063","0064","0065","0072","0074","0081","0082","0083","0087"]],
  ["paths","noDecode",["0011","0012","0036","0054","0055","0057","0059","0070"]],
  ["paths","decodeOnce",["0057"]],
  ["paths","noSecretWords",["0021","0022","0023","0025","0026","0037","0038","0039","0041","0053","0054","0055","0057","0059","0061","0062","0063","0064","0065","0072","0081","0082","0083"]],
  ["paths","exactWords",["0026","0061","0062","0063","0072"]],
  ["paths","noPlainWords",["0024","0025","0053"]],
  ["paths","noRandom",["0019","0027","0028","0029","0030","0031","0032","0033","0034","0035","0036","0044","0046","0047","0049","0050","0056","0087"]],
  ["paths","replacePlaceholders",["0015","0016","0070"]],
  ["paths","keepUserinfo",["0075","0084"]],
  ["paths","keepReferrerQuery",["0076","0079"]],
];
for (const [surface, mutation, expected] of guards) {
  test(`${surface}: ${mutation} fails exactly ${expected.join(",")}`, () => assert.deepEqual(failing(surface, mutation), expected));
}
