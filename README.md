# fancy-conformance

[![Fancified](art/fancified.svg)](https://particle.academy)

Shared cross-language conformance fixtures for the [Fancy](https://ui.particle.academy) suite.

One contract, N implementations, and a single fixture table that **every**
implementation asserts in **its own CI, on every push** — so "parity" is a test
result rather than a claim.

```bash
npm install --save-dev @particle-academy/fancy-conformance
composer require --dev particle-academy/fancy-conformance
```

For a language with no package yet, every release attaches a plain
`fancy-conformance-<version>.tar.gz` containing just the fixtures — no npm, no
Composer, no JavaScript toolchain.

<!-- fancy-agents-note:start -->
> **For agents.** This package is listed on the Fancy MCP catalog server at
> `https://ui.particle.academy/mcp` (streamable HTTP, no API key; MCP id `fancy-ui`),
> with install commands and docs, alongside the rest of the kit. How an agent
> installs and uses this package is in [AGENTS.md](https://github.com/Particle-Academy/fancy-conformance/blob/main/AGENTS.md).
<!-- fancy-agents-note:end -->

## The policy

> **N implementations of one contract are acceptable if and only if a shared
> fixture table is asserted by every implementation, in that implementation's
> own CI, on every push.**

Anything less is not parity. It is a transliteration with a README.

## Why this exists

Most Fancy server capabilities ship as a matched PHP + Node pair, so the same
feature works behind the same UI whichever backend runs it. Keeping two
implementations honest by hand does not work, and we have the receipts:

- `mcp-relay-client` ships four single-file clients. All four were
  hand-transliterated in one commit and none was touched again while the
  TypeScript source took four substantive changes. Result: **9 divergences**,
  including a wrong default relay path in all four. CI never compiled the Go
  one, never imported the Python one, never executed the shell one.
- `holy-sheet`'s PHP↔JS parity suite — the strongest guarantee in that pair —
  **never ran in CI**. `describe.skipIf(!HAS_PHP)` skipped silently and the
  workflow installed Node only. It also hard-coded `../../holy-sheet/src/`, so
  it worked in exactly one directory layout.
- `dark-slide`'s harness had the same shape, with the same green-on-zero-coverage
  outcome.
- The `FeatureSource` contract is byte-identical in two packages and maintained
  by hand. It survives only because TypeScript's structural typing does the
  checking — a mechanism that does not exist in Rust or Go.

**The counter-example is in the same org and is the whole argument.**
`satisfiesRange` is *also* a three-way duplicate — `fancy-ui-cli`, `fancy-flow`,
`fancy-flow-php` — and it has **not** drifted. The only thing it does
differently: each repo carries the identical case table in its own CI, the PHP
one literally titled *"matches the TypeScript satisfiesRange, clause for
clause."*

Same organisation, same problem shape, opposite outcome. The variable is the
shared table. That table is now `suites/shared/satisfies-range/`, promoted here
verbatim.

## What is in here

| Suite | Cases | Pins |
|---|---|---|
| `template/screens` | 249 | App-owned schema field rules, typed chart values, unsafe paths and repeated node ids |
| `last-word/revisions` | 18 | Accepted summary counts, exact deletion/move bookmark points and default-reader region exclusions |
| `shared/satisfies-range` | 17 | Minimal semver range matching, including **two rows that deliberately disagree with standard semver** |
| `shared/decimal` | 18 | Float formatting, numeric-string coercion, and money rounding |
| `shared/money-minor-units` | 34 | Minor-unit conversion across zero-decimal and three-decimal currencies |
| `shared/strings` | 14 | Inline-markdown segmentation across CJK, emoji, combining marks and accented Latin, and CommonMark backslash escapes |
| `shared/expr` | 20 | `{{ }}` dot-path resolution and branch truthiness for fancy-flow node config |
| `shared/image-header` | 16 | Image dimensions read from the header bytes, without an image library |
| `shared/flow-run-identity` | 25 | fancy-flow's run/step identity: the idempotency key a retrying connector sends, and when a retry may still reuse it |
| `spreadsheet/number-format` | 53 | A number format code in a file: which codes are a plain number, percentage or currency, which come back as they are, and which currency a sign names |
| `spreadsheet/date-value` | 32 | A number under a date format: the time of day, the layout of the file, text in a date cell, and numbers no date can hold |
| `spreadsheet/formula-result` | 11 | The stored result of a formula keeps its type |
| `spreadsheet/round-trip` | 49 | A cell written to .xlsx and read back, with a reason on every row that does not come back as it was |
| `spreadsheet/from-csv` | 31 | CSV text to typed columns and rows, where an id stays the id it was |
| `spreadsheet/open-csv` | 27 | The values a CSV opens to, the same in the workbook grid and in a file |
| `spreadsheet/shown-number` | 27 | The text of a formatted number, the same in the workbook grid and in portable content |
| `flow/graph-runs` | 23 | Whole-graph execution: the same `WorkflowSchema` in, the same `RunResult.outputs` out |
| `flow/run-diagnostics` | 14 | The run-time warnings for a graph that delivers nothing: an edge naming a port its source can never publish, and a route taken on a path that did not resolve. Half the rows pin when to stay silent |
| `flow/port-activation` | 12 | Which output ports a node lights and what each carries: a chosen SUBSET via `__ports`, one port via `__port` / `branch`, and the declared-port fallbacks. One row records a real disagreement as a skip rather than omitting it |
| `flow/durable-dispatch` | 14 | How a queued run hands out nodes: one at a time by default, in declaration order, with a paused gate keeping its slot; a cap and the whole frontier only when a host asks |
| `shared/subscription-lease` | 13 | A subscription that expires: when a renewal is due, when the lease has expired, and why a missed lease is a resync rather than a quiet re-create |
| `fun-lab/strings` | 21 | The slug and default display name a gamification catalog entity gets, as Laravel's `Str` computes them |
| `fun-lab/progression` | 17 | XP awards and their guards, levels claimed once in ascending order with their achievements, weighted group XP, and progress from the level floor |
| `fun-lab/grants` | 10 | Achievements held once, prizes until their inventory runs out, refusals as results, and prize redemption |
| `fun-lab/leaderboard` | 11 | Boards by XP, achievements or prizes, per metric, paged, with ties on profile id, and period boards on the XP earned in the period |
| `fun-lab/analytics` | 8 | The event log's rows and the aggregates, series and breakdowns read over it |
| `fun-lab/events` | 9 | The broadcast payloads of `xp.awarded`, `metric.level-reached`, `achievement.unlocked` and `prize.awarded`, key for key, as Echo delivers them |
| `sign/chain` | 39 | fancy-sign's canonical JSON (UTF-8 byte-order keys, floats refused) and the per-envelope hash chain: hash, append (closed event set, client only for `page.viewed` and `document.rendered`), verify |
| `sign/completion` | 20 | The `fsig_v1_` completion record: closed key set, token, deterministic Ed25519 seal, key id, and `verify()`'s seven named failures |
| `sign/data` | 13 | `fsig-data-1`, the canonical bytes of a data-mode envelope's data: sign/chain canonical JSON with non-integral numbers printed as ECMAScript does, unsafe integers, lone surrogates and non-objects refused |
| `sign/fields` | 11 | The fields an envelope carries (document nodes, final page, per-page marks, the organisation's setting) and the page each lands on, never the final page for a per-page mark |
| `sign/otp` | 24 | One-time codes: the stored digest, purpose binding, expiry, consumption, replacement, locking, rate limits, the ceremony order, the closed error-code set, refusals as the kit-wide error envelope, and requests for changes |
| `sign/stored-chain` | 3 | Event chains a RELEASED fancy-sign (v0.7.1) stored on SQLite, with their sealed records: the exact head hash and row count must still verify. Never regenerated |
| `mlm/compensation` | 50 | What each upline member is paid: levels, tiers, compression past inactive members, cycles, which tree is climbed, and whole-unit rounding |
| `mlm/referral-attribution` | 52 | Which scan gets credit for a signup: code normalisation, scope keys, session hashing, policies, deduplication and stats |
| `mlm/sponsor-correction` | 23 | Moving a member to another sponsor: who may, which moves are refused, and the audit record left |
| `heuristics/wire` | 28 | Public v1/v2 ingestion: taxonomy, exact bounded identities, replay, indexed rejection and path privacy |
| `heuristics/cors` | 14 | Credentialed JSON beacons: reflected origins, preflight, error responses and cache variation |
| `heuristics/heatmap` | 7 | Sparse viewport-normalized cells, filtering, edge clamping and count/max weights |
| `heuristics/sessions` | 7 | Chronological landing/exit, late beacons, counters, first-seen context and bounce |
| `heuristics/pixel` | 13 | Pathname privacy and bounds, public timestamp windows and trusted imports |
| `heuristics/prune` | 5 | Disjoint retention counts, unchanged dry runs and matching deletions in either window order |
| `heuristics/collector` | 17 | Released JS producer helpers, stable retries, explicit consent and bounded control labels |
| `heuristics/paths` | 87 | Secrets in page addresses and referrers replaced before sending or storing, including encoded ones |

Every case carries an `id`, a `title`, the suite version it arrived in, and —
where it exists to catch something specific — a `notes` field saying what.

## Using it

```ts
import { runTable, formatSummary } from "@particle-academy/fancy-conformance";
import { satisfiesRange } from "../src/marketplace/manifest";

const summary = runTable(
  "shared/satisfies-range",
  (c) => satisfiesRange(c.input.version, c.input.range),
  { language: "node" },
);

console.log(formatSummary(summary));   // always — see rule 3
if (!summary.ok) process.exit(1);
```

```php
use ParticleAcademy\Conformance\Conformance;

$summary = Conformance::runTable(
    'shared/satisfies-range',
    fn (array $c) => NodeManifest::satisfiesRange($c['input']['version'], $c['input']['range']),
);

echo Conformance::formatSummary($summary), "\n";
exit($summary['ok'] ? 0 : 1);
```

Full runner contract, including the subprocess CLI for suites that emit
documents rather than return values: [`runners/README.md`](./runners/README.md).

## The four rules for a consuming repo

Each one is traceable to a suite in this org that reported green while covering
nothing.

1. **Run the suite on every push and PR.** Not nightly, not at release.
2. **A missing toolchain is a FAILURE, not a skip.** `skipIf(!HAS_PHP)`
   returning green is the specific mechanism that hid two-way drift for months.
   If the suite cannot run, the job goes red.
3. **Print the summary unconditionally, including every skip and its reason.**
   A bare "3 skipped" reads identically to full coverage at a glance.
4. **Print and assert the pinned suite version**, so "we're on an old fixture
   set" is visible rather than inferred.

## Skipping a case

`skip` is the only sanctioned way not to run a case, it is keyed by language,
and **the reason may not be empty** — an empty one is a load error, in both
loaders, asserted on both sides:

```json
{
  "id": "0014-round-negative-half",
  "skip": { "go": "no decimal type yet — tracking Particle-Academy/…#12" }
}
```

Every runner prints every skip. A silent skip is what turned two existing parity
suites into decoration, so it is not representable here.

## This repository holds itself to the same standard

It ships four loaders for one fixture format, which is itself a duplicated
contract. So:

- Each language's test suite proves that language reads the fixtures correctly.
- `npm run cross-check` runs **both** loaders over the same suites and requires
  identical verdicts case by case — the claim neither suite can make about
  itself. It is a required CI job, and it exits non-zero if zero cases were
  compared.
- `tests/discrimination.test.ts` runs deliberately **wrong** implementations and
  requires each to fail the exact cases that exist to catch it. A golden table
  that every plausible implementation passes is decoration; this is what proves
  it is not.

## Adding a case

A new case lands **here first, red**, then in each implementation. Where an
implementation cannot pass it yet, it gets a `skip` with a real reason and a
tracking issue — and that skip appears in that repo's CI log every run until it
is gone.

Never renumber an id. Ids appear in changelogs and in other repos' skip lists.

## Versioning

`VERSION` is the fixture set's own semver, and the publish workflow refuses a
tag unless the tag, `VERSION` and `package.json` all agree. Every implementation
pins a version and states it in its README; raising the pin is a deliberate act
with a changelog entry.

Pre-1.0, breaking changes land in minor releases.

## License

MIT
