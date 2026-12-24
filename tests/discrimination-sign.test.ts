import assert from "node:assert/strict";
import { createHash, createHmac, createPrivateKey, createPublicKey, sign as edSign, verify as edVerify } from "node:crypto";
import { test } from "node:test";

import { fixtureBytes, loadSuite, type FileRef } from "../src/index";

/**
 * Do the `sign/*` tables actually CATCH a wrong port of fancy-sign?
 *
 * A faithful Node reading of `suites/sign/SPEC.md` sections 1 to 4, written with
 * `node:crypto` alone (the plan's claim for fancy-sign-js: standard library
 * only), and the mistakes a competent port would plausibly make. The control
 * must pass every row, or the mutants prove nothing; each mutant asserts the
 * EXACT rows that catch it, so deleting the row that catches one turns this
 * file red.
 *
 * sign/fields and the sign/otp scenarios are not probed here: they need a PDF
 * layout engine and the whole signing service. Their manifests say so.
 */

type M = {
  /** Sort object keys with JavaScript's default comparison (UTF-16 code units). */
  utf16Keys?: boolean;
  /** Escape "/" as "\/" (PHP's json_encode default). */
  escapeSlashes?: boolean;
  /** Print a float instead of refusing it. */
  allowFloats?: boolean;
  /** Hash empty event data as [] instead of {}. */
  emptyDataAsList?: boolean;
  /** Admit any type from any source. */
  noSourceRule?: boolean;
  /** verify() never checks prev_hash, so a bad link surfaces later or as a hash mismatch. */
  noLinkCheck?: boolean;
  /** The token hashes JSON.stringify of the record as given (unsorted, all keys). */
  naiveToken?: boolean;
  /** verify() skips the as-sent prefix check. */
  noPrefix?: boolean;
  /** verify() accepts an intact chain of ANY envelope. */
  anyEnvelope?: boolean;
  /** The code digest leaves the purpose out. */
  digestNoPurpose?: boolean;
  /** An object whose keys are exactly "0".."n-1" is written as a list (what PHP's assoc decode does). */
  indexKeysAsList?: boolean;
  /** Escape U+2028 / U+2029 (PHP's json_encode default). */
  escapeLineSep?: boolean;
  /** Sort keys that look like integers as numbers (what a PHP ksort without SORT_STRING does). */
  numericKeyOrder?: boolean;
  /** A 422 keeps its own code at the top level instead of validation_failed + one item. */
  flat422?: boolean;
  // ---- sign/data (fsig-data-1, SPEC section 6.1). utf16Keys and escapeSlashes apply there too.
  /** Numbers as PHP's json_encode prints them: 1.0e-7, and 12.0 / -0.0 / 100.0 for an integral float literal. */
  dataPhpFloat?: boolean;
  /** Refuse non-integral numbers, as sign/chain canonical JSON does. */
  dataRefuseFloats?: boolean;
  /** Decode as PHP's assoc mode does: {} becomes [], an object keyed "0".."n-1" becomes a list. */
  dataAssoc?: boolean;
  /** Print negative zero as -0. */
  dataNegZero?: boolean;
  /** Round to 15 significant digits, so 0.30000000000000004 prints 0.3. */
  dataRound?: boolean;
  /** Accept integers beyond 2^53 - 1. */
  dataUnsafe?: boolean;
  /** Escape U+2028 (PHP's json_encode default). */
  dataEscapeLineSep?: boolean;
  /** Refuse the empty object as data. */
  dataRefuseEmpty?: boolean;
};

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

const GENESIS = "0".repeat(64);
const TYPES = [
  "envelope.created", "envelope.sent", "email.sent", "link.opened", "otp.sent", "otp.verified", "otp.failed",
  "otp.locked", "consent.accepted", "document.opened", "page.viewed", "field.completed", "mark.adopted",
  "signer.signed", "signer.declined", "signer.requested_changes", "reminder.sent", "envelope.completed", "envelope.voided", "envelope.expired",
  "document.downloaded", "seal.applied", "document.rendered", "signature.sealed", "document.finalized",
];
/** The client-sourced claims; every other type is server-observed. */
const CLIENT_TYPES = ["page.viewed", "document.rendered"];
const KEYS = ["type", "version", "envelope_id", "as_sent_sha256", "as_sent_bytes", "final_sha256", "signers", "chain_head", "nonce", "key_id"];
const SIGNER_KEYS = ["id", "name", "email", "signed_at", "method", "otp_seq", "consent_seq"];

const sha256 = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const byteOrder = (a: string, b: string) => Buffer.compare(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
const isObject = (v: unknown): v is Record<string, Json> => typeof v === "object" && v !== null && !Array.isArray(v);

class Refused extends Error {}

function canonical(value: unknown, m: M, objects: string[] = [], at = ""): string {
  if (objects.includes(at) && Array.isArray(value) && value.length === 0) return "{}";
  if (typeof value === "number") {
    if (!Number.isInteger(value) && !m.allowFloats) throw new Refused("float");
    return JSON.stringify(value);
  }
  if (typeof value === "string") {
    let s = JSON.stringify(value);
    if (m.escapeLineSep) s = s.replace(/[\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`);
    return m.escapeSlashes ? s.replace(/\//g, "\\/") : s;
  }
  if (typeof value === "bigint") return value.toString();
  if (value === null || typeof value === "boolean") return JSON.stringify(value);
  const path = (k: string | number) => (at === "" ? String(k) : `${at}.${k}`);
  if (Array.isArray(value)) return `[${value.map((v, i) => canonical(v, m, objects, path(i))).join(",")}]`;
  const keys = Object.keys(value as object);
  if (m.indexKeysAsList && keys.length > 0 && keys.every((k) => /^(0|[1-9][0-9]*)$/.test(k)) && keys.length === new Set(keys).size
    && keys.map(Number).sort((a, b) => a - b).every((n, i) => n === i)) {
    const list = keys.map(Number).sort((a, b) => a - b).map((n) => (value as Record<string, unknown>)[String(n)]);
    return canonical(list, m, [], at);
  }
  keys.sort(m.utf16Keys ? undefined : byteOrder);
  if (m.numericKeyOrder) keys.sort((a, b) => (/^\d+$/.test(a) && /^\d+$/.test(b) ? Number(a) - Number(b) : 0));
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical((value as Record<string, unknown>)[k], m, objects, path(k))}`).join(",")}}`;
}

type Event = Record<string, Json>;

function emptyData(data: Json | undefined, m: M): Json {
  const d = data ?? {};
  if (m.emptyDataAsList && isObject(d) && Object.keys(d).length === 0) return [];
  if (Array.isArray(d) && d.length === 0 && !m.emptyDataAsList) return {};
  return d;
}

function hashOf(prev: string, e: Event, m: M): string {
  const body = {
    seq: e.seq, envelope_id: e.envelope_id, at: e.at, type: e.type, actor: e.actor, source: e.source,
    ip: e.ip ?? null, user_agent: e.user_agent ?? null, data: emptyData(e.data, m),
  };
  return sha256(`${prev}\n${canonical(body, m)}`);
}

function append(last: Event | null, e: Event, m: M): unknown {
  if (!TYPES.includes(String(e.type))) return { error: "refused" };
  const client = e.source === "client";
  if (!m.noSourceRule && ((e.source !== "server" && !client) || client !== CLIENT_TYPES.includes(String(e.type)))) return { error: "refused" };
  const seq = last ? Number(last.seq) + 1 : 1;
  const prev = last ? String(last.hash) : GENESIS;
  const full: Event = { ip: null, user_agent: null, data: {}, ...e, seq };
  return {
    envelope_id: full.envelope_id, seq, at: full.at, type: full.type, actor: full.actor, source: full.source,
    ip: full.ip, user_agent: full.user_agent, data: emptyData(full.data, {}), prev_hash: prev, hash: hashOf(prev, full, m),
  };
}

function verifyChain(rows: Event[], m: M): Record<string, Json> {
  let prev = GENESIS;
  let expected = 1;
  let checked = 0;
  let envelope: Json | undefined;
  for (const row of rows) {
    const seq = Number(row.seq ?? 0);
    if (seq !== expected) return { ok: false, checked, head: prev, seq, problem: "sequence_gap" };
    if (!m.noLinkCheck && row.prev_hash !== prev) return { ok: false, checked, head: prev, seq, problem: "broken_link" };
    envelope ??= row.envelope_id;
    const data = typeof row.data === "string" ? (JSON.parse(row.data) as Json) : row.data;
    let ok = (isObject(data) || Array.isArray(data)) && row.envelope_id === envelope;
    try {
      ok = ok && hashOf(prev, { ...row, data: data ?? null }, m) === row.hash;
    } catch {
      ok = false;
    }
    if (!ok) return { ok: false, checked, head: prev, seq, problem: "hash_mismatch" };
    prev = String(row.hash);
    expected++;
    checked++;
  }
  return { ok: true, checked, head: prev };
}

// ------------------------------------------------------------ completion

const PKCS8_ED25519 = Buffer.from("302e020100300506032b657004220420", "hex");

function keyPair(seedHex: string) {
  const priv = createPrivateKey({ key: Buffer.concat([PKCS8_ED25519, Buffer.from(seedHex, "hex")]), format: "der", type: "pkcs8" });
  const raw = createPublicKey(priv).export({ format: "der", type: "spki" }).subarray(-32);
  return { priv, publicB64: raw.toString("base64") };
}

const keyId = (publicB64: string) => sha256(Buffer.from(publicB64, "base64")).slice(0, 16);

function recordCanonical(record: Record<string, Json>, m: M): string {
  if (m.naiveToken) return JSON.stringify(record);
  const picked: Record<string, Json> = {};
  for (const k of KEYS) if (k in record) picked[k] = record[k]!;
  return canonical(picked, m);
}

const tokenFor = (record: Record<string, Json>, m: M) => `fsig_v1_${sha256(recordCanonical(record, m))}`;

function wellFormed(record: unknown): boolean {
  if (!isObject(record) || record.type !== "fancy-sign.completion" || record.version !== 1) return false;
  const keys = Object.keys(record);
  if (keys.some((k) => !KEYS.includes(k) && k !== "token" && k !== "seal")) return false;
  if (KEYS.some((k) => !keys.includes(k))) return false;
  for (const k of ["as_sent_sha256", "final_sha256", "chain_head"]) {
    if (typeof record[k] !== "string" || !/^[0-9a-f]{64}$/.test(record[k] as string)) return false;
  }
  if (!Number.isInteger(record.as_sent_bytes) || (record.as_sent_bytes as number) < 1 || !Array.isArray(record.signers)) return false;
  if (typeof record.token !== "string" || typeof record.seal !== "string" || typeof record.key_id !== "string") return false;
  return record.signers.every((s) => isObject(s) && Object.keys(s).every((k) => SIGNER_KEYS.includes(k)));
}

function verifyCompletion(input: Record<string, Json>, m: M): Json {
  const pdf = Buffer.from(String(input.pdf_base64), "base64");
  const c = input.completion as Record<string, Json>;
  const events = (input.events ?? null) as Event[] | null;
  const checks: Record<string, boolean | null> = { seal: null, token: null, final_hash: null, prefix: null, chain: null };
  const fail = (reason: string, check: string) => ({ ok: false, reason, checks: { ...checks, [check]: false } });
  if (!wellFormed(c)) return { ok: false, reason: "completion_invalid", checks };
  if (tokenFor(c, m) !== c.token) return fail("token_mismatch", "token");
  checks.token = true;
  const pk = (input.public_keys as Record<string, string>)[String(c.key_id)];
  let sealOk = false;
  if (typeof pk === "string") {
    const spki = Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), Buffer.from(pk, "base64")]);
    sealOk = edVerify(null, Buffer.from(recordCanonical(c, m)), createPublicKey({ key: spki, format: "der", type: "spki" }), Buffer.from(String(c.seal), "base64"));
  }
  if (!sealOk) return fail("seal_invalid", "seal");
  checks.seal = true;
  if (sha256(pdf) !== c.final_sha256) return fail("final_hash_mismatch", "final_hash");
  checks.final_hash = true;
  const n = Number(c.as_sent_bytes);
  if (!m.noPrefix && (pdf.length < n || sha256(pdf.subarray(0, n)) !== c.as_sent_sha256)) return fail("prefix_mismatch", "prefix");
  checks.prefix = true;
  if (events !== null) {
    const chain = verifyChain(events, m);
    const ours = m.anyEnvelope || events.every((e) => e.envelope_id === c.envelope_id);
    if (!chain.ok || !ours) return fail("chain_broken", "chain");
    if (!events.some((e) => e.hash === c.chain_head)) return fail("chain_head_mismatch", "chain");
    checks.chain = true;
  }
  return { ok: true, reason: null, checks };
}

function codeDigest(i: Record<string, Json>, m: M): string {
  const message = m.digestNoPurpose
    ? `${i.envelope_id}|${i.signer_id}|${i.code}`
    : `${i.envelope_id}|${i.signer_id}|${i.purpose}|${i.code}`;
  return createHmac("sha256", String(i.app_key)).update(message).digest("hex");
}

const STATUS: Record<string, number> = {
  invalid_request: 422, not_found: 404, forbidden: 403, link_invalid: 404, otp_invalid: 422, otp_locked: 423,
  otp_rate_limited: 429, session_required: 401, consent_required: 409, not_viewed: 409, fields_incomplete: 422,
  mark_invalid: 422, envelope_not_open: 409, envelope_not_draft: 409, already_signed: 409, already_declined: 409,
  step_up_required: 401, limit_exceeded: 429,
};

/** The kit-wide error envelope (suites/http/SPEC.md section 1) for one fancy-sign refusal. */
function envelope(i: Record<string, Json>, m: M): Json {
  const code = String(i.code);
  const message = String(i.message);
  if (STATUS[code] === 422 && !m.flat422) {
    return { error: "validation_failed", message, errors: [{ error: code, message }], requestId: String(i.request_id) };
  }
  return { error: code, message, requestId: String(i.request_id) };
}

// ------------------------------------------------------------ sign/data: fsig-data-1

const MAX_SAFE = 9007199254740991;

/** A number with the source text it was written as (JSON.parse source text access). */
class Num {
  constructor(readonly v: number, readonly src: string) {}
}

/** PHP's json_encode (serialize_precision -1, PRESERVE_ZERO_FRACTION) for a double: the mutant. */
function phpNumber(x: number, src: string): string {
  if (Number.isInteger(x)) return /[.eE]/.test(src) ? `${Object.is(x, -0) ? "-0" : String(x)}.0` : String(x);
  if (Math.abs(x) < 1e-4) {
    const [mant, exp] = x.toExponential().split("e");
    return `${mant!.includes(".") ? mant : `${mant}.0`}e${exp!.replace("+", "")}`;
  }
  return String(x);
}

function dataEncode(v: unknown, m: M): string {
  if (v instanceof Num) {
    const x = v.v;
    if (Number.isInteger(x)) {
      if (Math.abs(x) > MAX_SAFE && !m.dataUnsafe) throw new Refused("unsafe integer");
      if (m.dataPhpFloat) return phpNumber(x, v.src);
      if (m.dataNegZero && Object.is(x, -0)) return "-0";
      return Math.abs(x) > MAX_SAFE ? BigInt(x).toString() : String(x === 0 ? 0 : x);
    }
    if (m.dataRefuseFloats) throw new Refused("float");
    if (m.dataPhpFloat) return phpNumber(x, v.src);
    if (m.dataRound) return String(Number(x.toPrecision(15)));
    return String(x);
  }
  if (typeof v === "string") {
    if (!(v as unknown as { isWellFormed(): boolean }).isWellFormed()) throw new Refused("lone surrogate");
    let s = JSON.stringify(v);
    if (m.escapeSlashes) s = s.replace(/\//g, "\\/");
    if (m.dataEscapeLineSep) s = s.split(String.fromCharCode(0x2028)).join("\\u2028");
    return s;
  }
  if (v === null || typeof v === "boolean") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map((x) => dataEncode(x, m)).join(",")}]`;
  const obj = v as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (m.dataAssoc) {
    if (keys.length === 0) return "[]";
    if (keys.every((k, i) => k === String(i))) return dataEncode(keys.map((k) => obj[k]), m);
  }
  keys.sort(m.utf16Keys ? undefined : byteOrder);
  return `{${keys.map((k) => `${dataEncode(k, m)}:${dataEncode(obj[k], m)}`).join(",")}}`;
}

/** canonical({text}) -> {canonical, sha256, bytes} | {error: "refused"}: SPEC section 6.1. */
function dataCanonical(text: string, m: M): Json {
  try {
    const value: unknown = JSON.parse(text, (_k, v: unknown, ctx?: { source?: string }) =>
      typeof v === "number" ? new Num(v, String(ctx?.source ?? v)) : v);
    if (value === null || typeof value !== "object" || Array.isArray(value) || value instanceof Num) throw new Refused("top level");
    if (m.dataRefuseEmpty && Object.keys(value).length === 0) throw new Refused("empty");
    const canonical = dataEncode(value, m);
    return { canonical, sha256: sha256(canonical), bytes: Buffer.byteLength(canonical, "utf8") };
  } catch (e) {
    if (e instanceof Refused || e instanceof SyntaxError) return { error: "refused" };
    throw e;
  }
}

// ------------------------------------------------------------ the runner

function run(suite: string, fn: string, input: Record<string, Json>, m: M): unknown {
  switch (`${suite} ${fn}`) {
    case "sign/chain canonical":
      try {
        return canonical(input.value, m, (input.objects as string[] | undefined) ?? []);
      } catch (e) {
        if (e instanceof Refused) return { error: "refused" };
        throw e;
      }
    case "sign/chain hash":
      return hashOf(String(input.prev_hash), input.event as Event, m);
    case "sign/chain append":
      return append((input.last ?? null) as Event | null, input.event as Event, m);
    case "sign/chain verify":
      return verifyChain(input.rows as Event[], m);
    case "sign/completion publicKey":
      return keyPair(String(input.seed)).publicB64;
    case "sign/completion keyId":
      return keyId(String(input.public_key));
    case "sign/completion canonical":
      return recordCanonical(input.record as Record<string, Json>, m);
    case "sign/completion token":
      return tokenFor(input.record as Record<string, Json>, m);
    case "sign/completion seal":
      return edSign(null, Buffer.from(recordCanonical(input.record as Record<string, Json>, m)), keyPair(String(input.seed)).priv).toString("base64");
    case "sign/completion wellFormed":
      return wellFormed(input.record);
    case "sign/completion verify":
      return verifyCompletion(input, m);
    case "sign/otp codeDigest":
      return codeDigest(input, m);
    case "sign/otp envelope":
      return envelope(input, m);
    case "sign/data canonical":
      return dataCanonical(String(input.text), m);
    default:
      return undefined;
  }
}

const PROBED: Record<string, number> = { "sign/chain": 39, "sign/completion": 20, "sign/data": 13, "sign/otp": 24 };

/** The ids (suite/NNNN) this implementation FAILS, over the probed functions. */
function failing(m: M = {}): string[] {
  const out: string[] = [];
  for (const [suite, rows] of Object.entries(PROBED)) {
    const { cases } = loadSuite(suite);
    assert.equal(cases.length, rows, `${suite} lost or gained rows; re-derive every mutant's set`);
    for (const c of cases) {
      const actual = run(suite, String(c.fn), c.input as Record<string, Json>, m);
      if (actual === undefined) continue;
      try {
        assert.deepStrictEqual(actual, c.expected);
      } catch {
        out.push(`${suite.slice(5)}/${c.id.slice(0, 4)}`);
      }
    }
  }
  return out;
}

test("THE CONTROL: a faithful Node reading passes every probed row", () => {
  assert.deepEqual(failing(), [], "the control fails a row, so every mutant below proves nothing");
});

test("the control probes every row of sign/chain, sign/completion and sign/data, and sign/otp's codeDigest and envelope rows", () => {
  let probed = 0;
  for (const suite of Object.keys(PROBED)) {
    for (const c of loadSuite(suite).cases) {
      if (run(suite, String(c.fn), c.input as Record<string, Json>, {}) !== undefined) probed++;
    }
  }
  assert.equal(probed, 39 + 20 + 13 + 2 + 3);
});

test("sorting keys by UTF-16 code units fails exactly the two byte-order rows", () => {
  assert.deepEqual(failing({ utf16Keys: true }), ["chain/0005", "data/0006"]);
});

test("escaping slashes fails the no-escapes row and every hash over a user agent with a slash in it", () => {
  // Every real user agent has a slash ("Mozilla/5.0"), so this mistake breaks
  // most real chains, not just one canonical row.
  assert.deepEqual(failing({ escapeSlashes: true }), [
    "chain/0002", "chain/0011", "chain/0018", "chain/0023", "chain/0024", "completion/0010", "completion/0020", "data/0006",
  ]);
});

test("printing floats fails exactly the float row", () => {
  assert.deepEqual(failing({ allowFloats: true }), ["chain/0006"]);
});

test("hashing empty data as [] fails every row whose chain holds an event with no data", () => {
  assert.deepEqual(failing({ emptyDataAsList: true }), MUTANT_EMPTY_DATA);
});

test("admitting any source fails exactly the six source-rule rows", () => {
  // 0035 and 0037 (0.57.0): a server document.rendered, a client signature.sealed.
  // 0039 (0.58.0): a client document.finalized.
  assert.deepEqual(failing({ noSourceRule: true }), ["chain/0016", "chain/0017", "chain/0033", "chain/0035", "chain/0037", "chain/0039"]);
});

test("skipping the link check fails exactly the broken-link rows", () => {
  assert.deepEqual(failing({ noLinkCheck: true }), MUTANT_NO_LINK);
});

test("a token over JSON.stringify of the record fails exactly the canonical, token, seal and verify rows that hash it", () => {
  assert.deepEqual(failing({ naiveToken: true }), MUTANT_NAIVE_TOKEN);
});

test("skipping the prefix check fails exactly the prefix row", () => {
  assert.deepEqual(failing({ noPrefix: true }), ["completion/0017"]);
});

test("accepting another envelope's intact chain fails exactly the other-envelope row", () => {
  assert.deepEqual(failing({ anyEnvelope: true }), ["completion/0019"]);
});

test("a code digest without the purpose fails exactly the two digest rows", () => {
  assert.deepEqual(failing({ digestNoPurpose: true }), ["otp/0002", "otp/0003"]);
});

test("writing index-keyed objects as lists fails exactly the index-key rows", () => {
  // The defect a PHP port reading JSON with assoc=true has; the 0.52.0 rows exist for it.
  assert.deepEqual(failing({ indexKeysAsList: true }), ["chain/0027", "chain/0029", "chain/0030", "chain/0031"]);
});

test("a flat 422 fails exactly the 422 envelope row", () => {
  assert.deepEqual(failing({ flat422: true }), ["otp/0017"]);
});

// ---- sign/data (fsig-data-1): the mutants of the CC-fancy-0052 plan, section 2.4.

test("the data probe reads JSON source text (JSON.parse source access), or the PHP-float mutant proves nothing", () => {
  let seen = "";
  JSON.parse("[12.0]", (_k, v: unknown, ctx?: { source?: string }) => {
    if (typeof v === "number") seen = String(ctx?.source);
    return v;
  });
  assert.equal(seen, "12.0");
});

test("PHP's own float form (1.0e-7; 12.0 under PRESERVE_ZERO_FRACTION) fails the integral and exponent rows", () => {
  assert.deepEqual(failing({ dataPhpFloat: true }), ["data/0003", "data/0004"]);
});

test("refusing floats (sign/chain canonical JSON as is) fails every row with a non-integral number", () => {
  assert.deepEqual(failing({ dataRefuseFloats: true }), ["data/0002", "data/0004", "data/0007", "data/0012"]);
});

test("an assoc decode fails every row with an empty or index-keyed object", () => {
  assert.deepEqual(failing({ dataAssoc: true }), ["data/0005", "data/0007", "data/0012", "data/0013"]);
});

test("printing -0 fails exactly the integral-number row", () => {
  assert.deepEqual(failing({ dataNegZero: true }), ["data/0003"]);
});

test("rounding float noise away fails the nested-arrays row", () => {
  assert.deepEqual(failing({ dataRound: true }), ["data/0002", "data/0012"]);
});

test("accepting unsafe integers fails exactly the two unsafe-integer rows", () => {
  assert.deepEqual(failing({ dataUnsafe: true }), ["data/0008", "data/0009"]);
});

test("escaping U+2028 fails exactly the escapes row", () => {
  assert.deepEqual(failing({ dataEscapeLineSep: true }), ["data/0006"]);
});

test("refusing the empty object fails exactly the empty-object row", () => {
  assert.deepEqual(failing({ dataRefuseEmpty: true }), ["data/0013"]);
});

// Sets derived by running each mutant once and reading every id against its
// row's title; each is a row that tests what the mutant breaks.
const MUTANT_EMPTY_DATA = [
  "chain/0010", "chain/0013", "chain/0018", "chain/0020", "chain/0021", "chain/0022", "chain/0023", "chain/0024",
  "chain/0025", "chain/0026", "completion/0010", "completion/0020",
];
const MUTANT_NO_LINK = ["chain/0021", "chain/0025", "chain/0026"];
const MUTANT_NAIVE_TOKEN = [
  "completion/0003", "completion/0004", "completion/0005", "completion/0010", "completion/0011", "completion/0014",
  "completion/0015", "completion/0016", "completion/0017", "completion/0018", "completion/0019", "completion/0020",
];

// ---- sign/stored-chain (0.66.0): rows a RELEASED fancy-sign stored. Never regenerated.

const STORED = "sign/stored-chain";

/**
 * The digest of every stored file, typed here on purpose. The rows carry the
 * same digests, but someone who re-captured the files would rewrite both
 * together. This list is the copy that a re-capture does not touch.
 *
 * RED HERE MEANS A STORED FILE CHANGED. Put the file back. Never edit the list,
 * except to add the files of a new capture.
 */
const STORED_FILES: Record<string, string> = {
  "0001-events.json": "cf4359cfcded0d740fa139123a3fb48658db79d7a46ec145e7d206492fbaa9b1",
  "0001-completion.json": "2d0d0f6aa6aebf2f034bb26ebf206a86ac5f91788affdb2beffeff4c927d5578",
  "0001-final.pdf.gz": "6a3cb7d42dfce073fb0a15e375aa72dc2a7d98d261038317e840136935a75e2b",
  "provenance.json": "94f02e737d40b827ad5e411ada7d1dca68cdf4d4caeb20af191adf46f7c07b55",
  "0002-events.json": "071b252973c89a7341da8538dea0180a4e862ee0c48f502072c72d338dde17d6",
  "0002-completion.json": "4b7c0e8bc191a30a0ce84e64187d077670723a70277ec46f1830b379e4552fc5",
  "0002-data.json": "a73b89b6aa815c9add22e5391e51245a452fadd1eb4dfeee6364789714742f43",
  "0002-signatures.json": "04a8f8cc407055c54603319e70f709aae9877804d7cce98f5289df484f1a887a",
  "0002-final.json": "719e85f7801142e88cd9b651005ae5e0c5603463ef3fca9a67888529abe1fa0f",
  "0003-events.json": "05d8e8acb87397e63116bc125d0c56178e0793a24f09d2285eb63f8bb5c7b2b6",
  "0003-completion.json": "3e0a924a7c0eccbe351524a7a5420cb632c6b9cb5495ed2c15b70a4a1ba37221",
  "0003-data.json": "a73b89b6aa815c9add22e5391e51245a452fadd1eb4dfeee6364789714742f43",
  "0003-signatures.json": "752c6a089578c196a8554c3ab1d351b442d727b9a757dbbb077308926052866f",
  "0003-final.json": "d731cb9b296e4295194ecdfb0b27d0f2a3647a1f50ab0e38fc38535b34e1324c",
};

/** The head hash and row count of each chain, typed for the same reason. */
const STORED_HEADS: Record<string, [number, string]> = {
  "0001": [33, "dee80d7224cdb1ad2fa4de75b2374440168967549d3a8006dee11608dad4a02b"],
  "0002": [19, "67d8071bfdcbbf03f164bc89b96f9565a61625c0446a0e29494ee9e243d98526"],
  "0003": [19, "4ce0b09f18ec30ed9cd0c3af8d895b67bc41f4e1ce9748a9b95d39733147f95b"],
};

const storedFile = (ref: unknown) => Buffer.from(fixtureBytes(STORED, ref as FileRef));

/** The raw rows, `data` parsed with integers above 2^53 kept exact unless `doubles`. */
function storedRows(ref: unknown, doubles = false): Event[] {
  const keep = (_k: string, v: unknown, ctx?: { source?: string }) =>
    typeof v === "number" && Number.isInteger(v) && !Number.isSafeInteger(v) ? BigInt(ctx!.source!) : v;
  const rows = JSON.parse(storedFile(ref).toString("utf8")) as Event[];
  return rows.map((r) => {
    assert.equal(typeof r.data, "string", "data is kept as the stored text");
    return { ...r, data: JSON.parse(String(r.data), doubles ? undefined : (keep as (k: string, v: unknown) => unknown)) as Json };
  });
}

/** The rows of sign/stored-chain (NNNN) whose chain this implementation does not verify to the stored head. */
function storedFailing(m: M = {}, doubles = false): string[] {
  return loadSuite(STORED).cases.filter((c) => {
    const got = verifyChain(storedRows((c.input as Record<string, unknown>).events, doubles), m);
    try {
      assert.deepStrictEqual(got, (c.expected as Record<string, unknown>).chain);
      return false;
    } catch {
      return true;
    }
  }).map((c) => c.id.slice(0, 4));
}

test("stored chains: no stored file, head hash or row count has changed since the capture", () => {
  const files: Record<string, string> = {};
  const heads: Record<string, unknown> = {};
  for (const c of loadSuite(STORED).cases) {
    for (const ref of Object.values({ ...c.input, ...(c.artifacts as object) }) as FileRef[]) {
      if (typeof ref?.file === "string") files[ref.file.slice("fixtures/".length)] = sha256(storedFile(ref));
    }
    const chain = (c.expected as { chain: Record<string, unknown> }).chain;
    assert.equal(chain.ok, true);
    heads[c.id.slice(0, 4)] = [chain.checked, chain.head];
  }
  assert.deepEqual(files, STORED_FILES);
  assert.deepEqual(heads, STORED_HEADS);
});

test("stored chains: the Node reading reaches every stored head, and verifies the pdf evidence", () => {
  assert.deepEqual(storedFailing(), []);
  const c = loadSuite(STORED).cases.find((x) => x.id.startsWith("0001"))!;
  const input = c.input as Record<string, Json>;
  assert.deepEqual(verifyCompletion({
    pdf_base64: storedFile(input.document).toString("base64"),
    completion: JSON.parse(storedFile(input.completion).toString("utf8")) as Json,
    events: storedRows(input.events),
    public_keys: input.public_keys!,
  }, {}), (c.expected as Record<string, unknown>).evidence);
});

test("stored chains: each canonical JSON mistake is caught by exactly these rows", () => {
  assert.deepEqual(storedFailing({ escapeSlashes: true }), ["0001", "0002", "0003"]);
  assert.deepEqual(storedFailing({ escapeLineSep: true }), ["0001", "0002", "0003"]);
  assert.deepEqual(storedFailing({ emptyDataAsList: true }), ["0001", "0002", "0003"]);
  assert.deepEqual(storedFailing({ utf16Keys: true }), ["0001"]);
  assert.deepEqual(storedFailing({ numericKeyOrder: true }), ["0001"]);
});

test("stored chains: reading integers as doubles fails exactly the 2^53 row", () => {
  assert.deepEqual(storedFailing({}, true), ["0003"]);
});
