import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";

import { fixtureBytes, listSuites, loadSuite, type FileRef } from "../src/index";

const SUITE = "sign/stored-inputs";
const IDS = ["0001-normalized-mark", "0002-field-definitions", "0003-step-up"];

function requiredSuite() {
  assert.ok(listSuites().includes(SUITE), "The released signing-input fixture suite is missing");
  return loadSuite(SUITE);
}

function object(value: unknown): Record<string, unknown> {
  assert.ok(value !== null && typeof value === "object" && !Array.isArray(value));
  return value as Record<string, unknown>;
}

const bytes = (value: unknown) => Buffer.from(fixtureBytes(SUITE, value as FileRef));
const json = (value: unknown): unknown => JSON.parse(bytes(value).toString("utf8"));

test("released signing inputs: all three stored hash-input forms are present", () => {
  const suite = requiredSuite();
  assert.deepEqual(suite.cases.map((row) => row.id), IDS);
  assert.deepEqual(suite.cases.map((row) => object(row.input).kind), ["mark", "fields", "step_up"]);
  for (const row of suite.cases) {
    const input = object(row.input);
    const provenance = object(json(object(row.artifacts).provenance));
    assert.equal(provenance.release, "v0.7.1");
    assert.equal(provenance.commit, "09fa38dc618d122e99307aae4b80129d8458f4ca");
    assert.equal(provenance.database, "sqlite");
    assert.equal(input.mode, "data");
    assert.equal(row.since, "0.69.0");
  }
});

test("released signing inputs: frozen canonical bytes match the stored sealed digest", () => {
  for (const row of requiredSuite().cases) {
    const input = object(row.input);
    const expected = object(row.expected);
    const canonical = bytes(input.canonical);
    assert.equal(createHash("sha256").update(canonical).digest("hex"), expected.sha256);
    assert.equal(canonical.at(-1) === 10, false, "Canonical bytes have no appended newline");
    const records = json(input.signatures);
    assert.ok(Array.isArray(records) && records.length === 1);
    const binding = object(input.binding);
    assert.equal(binding.record, "signatures");
    assert.equal(binding.index, 0);
    assert.equal(typeof binding.field, "string");
    assert.equal(object(records[0])[binding.field as string], expected.sha256);
    const events = json(input.events);
    assert.ok(Array.isArray(events));
    assert.equal(events.length, object(expected.chain).checked);
    for (const event of events) assert.equal(typeof object(event).data, "string");
    bytes(input.preimage);
    bytes(input.completion);
    bytes(input.document);
    bytes(input.final);
  }
});

// Frozen released capture: changing a manifest digest must not replace history.
const FROZEN = {
  "completion.json": "b8295b2df73ba3b52f31230033e37a03e7507e3d35120085c938f3c02e327c7d",
  "document.json": "fbcc8246d0e3933e172024a28f40e8cf71429d47032499eb95bf1fbba93c186f",
  "events.json": "b847d886302764cc8193a8e525041c87a5edffccb0e32684630b8ef6b8d821be",
  "fields-canonical.json": "c55b92f19eb1e78b4dcf904db43305dd1fbffe1b444055d1d36d50249da36123",
  "fields-input.json": "ffeb337428707c0942a8463872b3d0c983844c3b31222dad1b8e13c8f6f834f1",
  "final.json": "a98a76355b5cb82b6a465ceb13285c80a7f02fa36dae3300597cca0587b5aebd",
  "mark-canonical.json": "6c54512a647872bb950300e6a4a337bf94aacb8271a5ae4f89532d71ea4de88f",
  "mark-input.json": "b166ca5baeca1d98fb698e96540f5b3a50a2fe76626c37b53f66ec8a5db9922a",
  "provenance.json": "3ff88acb7e0ef2e859a426ac14648c21e6fea368cca11f99669e06957319651c",
  "signatures.json": "e7b5acfdeadfc319edd54846b4688df74ecc18158ebc87110bae5a86f979af6d",
  "step_up-canonical.json": "4993854fe799b9e6439320dd5684e3c6037d1cf8416786d020d1da8c4966733b",
  "step_up-input.json": "c66714742e3a0ba106b7047aad4231dd5313e0505cb5158442b6be988b348929"
};

test("released signing inputs: captured file bytes cannot drift with their manifests", () => {
  for (const [name, sha256] of Object.entries(FROZEN)) {
    const resolved = fixtureBytes(SUITE, { file: `fixtures/${name}`, sha256 });
    assert.equal(createHash("sha256").update(resolved).digest("hex"), sha256, name);
  }
});
