# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

**Pre-1.0, breaking changes land in MINOR releases.** The version number is not
promising otherwise until 1.0.

## [Unreleased]

## [0.76.0] - 2026-12-30

### Changed

- `doc-model/shared` 0001-document lists `styles` in `lastWordOnly`: the sizes and spacing a last-word document sets
  for itself, from last-word 0.24.0 (Node 0.20.0, Python 0.15.0). **What to do:** nothing, unless you maintain
  last-word; its older versions fail this row.

### Fixed

- The note on `merge-unread` said dark-slide's pptx reader cannot read merged cells
  "today". It now says what the kind is for: a file reader that cannot read merges.
  Wording only. No row changed.

## [0.75.0] - 2026-12-30

### Added

- Seven `spreadsheet/*` suites, 230 rows: `number-format`, `date-value`,
  `formula-result`, `round-trip`, `from-csv`, `open-csv` and `shown-number`. They pin
  what is kept when a spreadsheet or a .csv is read, opened in the grid and written
  again. holy-sheet runs them in PHP, Node and Python, except `shown-number`, which is
  PHP and fancy-sheets; fancy-sheets also runs `open-csv`. **What to do:** nothing, unless
  you maintain one of those packages.
- 25 `exchange/from-holy-sheet` rows (0033-0057) and SPEC section 6.3, for a number shown
  by a raw format code and for dates with a layout or a time of their own.
- Six `shared/trading-pnl` rows for average cost when the average price does not
  divide evenly, and for an inverse position opened at two prices. Buying 1,000 at
  10.00 and 2,000 at 10.01 and selling all of it at 10.01 is a profit of `10.00`; a
  rounded average reports `0.00`. The expected values are worked out by hand in each
  row's note. fancy-trading-js 0.3.0 passes them and 0.2.1 fails five; the sixth is a
  FIFO control. The 11 earlier rows are unchanged. **What to do:** if you run this
  suite, keep an average-cost lot's exact total cost and round only the result.

### Changed

- **BREAKING:** `exchange/*` content from holy-sheet: a number with a `formatCode` is
  no longer always `{kind: "number"}` with its plain value as text. It gets the closest
  portable format, with decimals, percentage and currency, and `text` is what the file
  shows. `format-approximated` is reported only where the portable format alone would
  show something else, and is now also reported for a date whose own layout is not
  carried. A code with no portable form (an exponent, a fraction) is as before. **What to
  do:** a consumer that prints `text`, or the plain value when there is none, needs no
  change. An implementation must pass rows 0033-0057.

## [0.74.0] - 2026-12-28

### Added

- Eight `shared/money-minor-units` rows for UGX, ISK, HUF and TWD, from the special
  cases on Stripe's currency page: 5 UGX is `500`, not `5`. They use two functions
  the suite did not have, `currencyExponent` and `toMinorUnitsFor`. The 26 earlier rows
  are unchanged. **What to do:** if you run this suite, map both functions when you
  move to this version. A package that treats UGX as zero-decimal fails rows 0027
  and 0031.

## [0.73.0] - 2026-12-28

### Added

- 249 authored `template/screens` rows for app-owned field lists, node scoping,
  typed chart values, unsafe paths and repeated schema ids. Expected values
  come from fancy-template's approved contract, before its three implementations.
  **What to do:** nothing unless you maintain a template engine.
- Eighteen authored `last-word/revisions` rows for semantic accepted-summary
  counts, exact bookmark points after deletion/move acceptance, and default
  reads of nested deletions, hidden bookmarks, bands, footnotes and text boxes.
  Expected answers are hand-written from the contract. Repository adapters and
  CI run the real PHP, JavaScript and Python engines; the two old port commits
  must fail exactly the twelve bug rows while retaining six passing controls.
  **What to do:** add the suite to each LastWord consumer's conformance gate
  when moving to the fixture release that includes it. No runtime change here.

### Changed

- Formatted four PHP reference/capture scripts with Pint. Their executable
  token streams and reference outputs are unchanged; stored signing captures
  are not regenerated. No consumer action is needed.

## [0.72.0] - 2026-12-26

### Added

- Five `flow/graph-runs` rows for object routing, a deterministic injected decision and subflows without an input mapping in output, stream and both modes. Expected outputs are captured from PHP; original rows are unchanged. The routing scripts check the new rows through the real PHP, Node and Python engines without model calls.

## [0.71.0] - 2026-12-26

### Added

- `heuristics/heatmap` row 0008: cells come back sorted by row, then column, whatever order the samples
  arrived in. SPEC.md always said so and no row checked it. **What to do:** a server port that returns cells
  in arrival order sorts them.

### Fixed

- Formula captures E-0122, P-0007 and E-0012 keep their recorded values and
  declare half a unit in the tenth significant digit, which is the precision
  their export retained. The builder verifies these three with independent
  Decimal arithmetic at precision 50 and refuses inconsistent captures or
  provably truncated copies without an audited entry. Other rows are unchanged.
  Consumers should update their fixture pin; formula implementations must not
  round their answers to fit the truncated export.

## [0.70.0] - 2026-12-26

### Added

- `mlm/compensation` (50 rows), `mlm/referral-attribution` (52) and
  `mlm/sponsor-correction` (23): how a referral or network-marketing plan pays,
  who gets credit for a signup, and who may move a member to another sponsor.
  The last two were files copied between the PHP and Node packages. Exported from
  PHP by `scripts/build-mlm-cases.php`, with a probe and mutants in
  `tests/discrimination-mlm.test.ts`. **What to do:** a `fancy-mlm` port runs all
  three and deletes its copies.

### Changed

- `http/error-envelope`: Python runs the 62 `normalise` rows it used to skip. No
  expected value changed. **What to do:** a Python runner that asserts the number
  of skips expects 0 and needs a `normalise` implementation. Other languages: nothing.
- `shared/money-minor-units` names its PHP (`particle-academy/laravel-catalog`)
  and Node (`@particle-academy/fancy-catalog`) implementations. No row changed.
- The `exchange` and `shared/decimal` manifests name the Node package by its real
  npm name, `@particle-academy/holy-sheet`. No row changed.

## [0.69.0] - 2026-12-25

### Added

- Ten language-neutral canonical JSON and SHA-256 vectors, independently
  calculated with Python's stdlib from the released byte contract. Object/list
  distinctions, key order, Unicode, line separators and exact large integers
  are explicit.

- Append-only released signing hash inputs: normalized mark, ordered field
  definitions and step-up evidence, bound to real v0.7.1 signature digests.
  Compatibility proofs cover released 0.7.1 and 0.7.3, all four sealed record
  types across both stored suites, damaged chains, and an independent Python
  canonical-byte check. Original stored-chain fixtures stay unchanged.
  SQLite only; PostgreSQL and MySQL are not covered.

### Changed

- `heuristics/wire` row 0005: the UUID and the long hex part of the stored paths
  are now `:token`. The derived patterns stay `:id`. An implementation passes it
  once it follows the address rule (`particle-academy/fancy-heuristics` 0.9.0 does).

### Security

- `heuristics/paths`: 87 rows for taking secrets out of page addresses and
  referrers, for the collector and every server. One row each in
  `heuristics/wire` and `heuristics/pixel` holds a server to it when storing.
  **What to do:** a runner that covers heuristics adds this suite. Percent
  decoding is bounded to three layers; deeper encodings are outside that rule.

## [0.68.0] - 2026-12-24

### Added

- 24 append-only heuristics cases for the reviewed 0.68 contracts: seven
  exact bounded event-identity rows, twelve pixel privacy/time rows and five
  disjoint retention rows. All 65 released rows stay unchanged. PHP and both
  Python stores share 72 server cases; the 17 JS producer cases remain
  explicitly inapplicable to servers. Twenty new semantic mutants supplement
  the existing eighteen, with exact failing-case inventories.
- Document direct PHP wire ingestion separately from host middleware string
  normalization, and the public/trusted pixel and dry-run projections.

## [0.67.0] - 2026-12-24

### Added

- Five authored heuristics suites (65 cases): v1/v2 ingestion and replay
  identities, credentialed collector CORS, sparse heatmap weights, chronological
  session rollups, and the JS collector's builders, retry, consent and labels.
  Server and producer applicability is explicit on every row. Independent
  controls and 18 semantic mutants pin the contract; pixel HMAC, retention and
  concurrent database locking are explicitly outside this first set.

## [0.66.0] - 2026-12-24

### Added

- New suite `sign/stored-chain`, 3 rows, each `since: 0.66.0`: event chains
  that the released fancy-sign v0.7.1 stored on SQLite, with `data` kept as the
  stored text, and the sealed records that name them. A later version must verify
  them to the same head hash and row count. The files are never regenerated.
  SQLite only; MySQL and PostgreSQL are not covered. **A runner that lists the
  `sign/*` suites it runs must add this one when it moves its pin.** No existing
  row changed.

## [0.65.0] - 2026-12-24

### Added

- `http/request-guards` pins `bodyTooLargeMessage`, an app's own fixed message
  for the guard's 413 `body_too_large` answer, as 35 NEW rows `0099` to `0133`
  (appended; no existing id moved), each `since: 0.65.0`. SPEC 3.1 adds the
  setting (absent by default, so nothing changes for an app that does not set
  it) and writes down the precedence every limit already followed: the app's
  `limits`, overridden key by key by what the route declares, or by its name's
  `routes` entry only when it declares nothing.
- **A new envelope member, `customMessage`** (SPEC section 1): `true` on a 413
  whose `message` is the app's own, absent everywhere else. It tells a client to
  show `message` instead of rebuilding the sentence from `limit`. A client that
  does not read it behaves as before.
- `http/error-envelope` rows `0083` to `0091`: the normaliser shows a custom
  message for `body_too_large` only, only when `customMessage` is exactly
  `true`, cleaned and cut at the client's own limit, and never on a 5xx.
- A `configure` fn in `http/request-guards` (which bad settings are refused when
  the app is built), and `profiles`, `routes` and `route` inputs on `guard`
  rows. **A runner must handle both before it moves its pin to this version.**
- 19 discrimination mutants for the new rows.

### Changed

- `envelope.schema.json` allows `customMessage: true`. **Packages that ship a
  byte copy of the schema must take the new copy when they move their pin.** The
  schema refuses unknown members, so anything that validates responses with the
  0.64.0 copy refuses a 413 that carries the new member: take the new copy before
  a server you validate sets `bodyTooLargeMessage`.

## [0.64.0] - 2026-11-24

### Added

- `http/request-guards` pins a configurable length for public error messages
  (CC-fancy-0063), as 10 NEW render rows `0089` to `0098` (appended; no existing
  id moved), each `since: 0.64.0`. SPEC section 3.1 adds the `maxMessageLength`
  setting (default 300, so nothing changes for an app that does not set it; a
  value over 4000 is refused when the settings are built), and new section 4.0
  says which limit a message gets: the error's own `maxMessageLength` on a
  `public` error or a `failed` item, capped at 4000, else the route's setting.
  The rows cover the unchanged default, the setting on a 4xx and on framework
  validation, the per-error override larger and smaller than the setting, the
  4000 cap on an override, an item's override not reaching its sibling, and, at
  the 4000 bound, control characters still stripped, a crash still the fixed
  500 and a non-public 5xx still never using its message.
- A `failed` render kind (SPEC 4.7): the package's own `ValidationFailed`, whose
  items carry their own codes, in both the Laravel and the Python guard.
  `render` rows may now carry `input.limits`.
- Discrimination mutants for the new rows: a fixed 300 that ignores the setting
  and the override (fails 0090 to 0096), an uncapped override (0094), an item's
  override leaking to the items after it (0095), and skipping the control
  characters when the limit is raised (0096). `echoCrash` and `echoHttp5xx` also
  fail the new 0097 and 0098.

### Changed

- `envelope.schema.json`: `message` (top level and in `errors` items) may be up
  to 4000 characters, was 300. **Packages that ship a byte copy of the schema
  must take the new copy when they move their pin**; their pin tests fail until
  they do. Nothing else in the schema moved, and a 300-character message still
  validates.

## [0.63.0] - 2026-11-24

### Added

- `doc-model/shared` pins last-word's text boxes and shapes and the shared
  anchor model (Particle-Academy/last-word#13), as 14 NEW rows (appended; no
  existing id moved), each `since: 0.63.0`:
  - compare rows `0017-shape`, `0018-anchor`, `0019-anchor-horizontal`,
    `0020-anchor-vertical` and `0021-shape-outline`. Every field is
    `lastWordOnly`: fine-print has no shape and no anchor yet, so its half of
    each is empty.
  - constraint rows `0107` to `0115`: the agreed names and units, so anchored
    pictures (CC-fancy-0055) cannot drift from them. `anchor.wrap` names
    `inFront` (not `front`); `anchor.horizontal` / `vertical` `offset` is points
    within -1584 to 1584; both `relativeTo` and `align` enums; `shape.widthPx` /
    `heightPx` are px at 96 dpi, 0 to 2112. fine-print's half of each is `{}`.
- `suites/exchange/SPEC.md` section 15 lists the shape and anchor deltas and the
  renderer contract both packages agreed with the anchor model: a renderer that
  cannot place a floating drawing draws it inline and reports
  `layout-not-preserved`; one that cannot draw a `shape` draws its `blocks` and
  reports `shape`; dropping the text is a bug. No row exercises a renderer
  against that contract yet.
- Discrimination mutants for the new rows: fine-print accepting `shape` (fails
  0005), last-word before shapes (fails 0005, 0017 to 0021 and 0107 to 0115), an
  anchor with no `allowOverlap` (0018), the wrap named `front` (0107), and offsets
  in EMU (0108, 0109).

### Changed

- **BREAKING for pins (last-word, fine-print, last-word-py):** `doc-model/shared`
  0005-block-types lists `shape` in `lastWordOnly` beside `chart`,
  `columnBreak` and `toc`. And every consumer resolves a row's `def` through a
  closed lookup (PHP `match`, a Python dict), so the new rows throw
  `UnhandledMatchError` / `KeyError` until it learns the new names. **What to
  do:** in the change that bumps the pin, add arms for the compare defs `shape`,
  `shapeOutline`, `anchor`, `anchorHorizontal`, `anchorVertical` and the
  constraint paths `anchor.wrap`, `anchor.{horizontal,vertical}.{offset,relativeTo,align}`,
  `shape.widthPx`, `shape.heightPx`. last-word reads them from its schema
  (`$defs.anchor`, the `shape` block and its `outline`); fine-print, which has
  neither, maps each compare def to an empty property set and each constraint
  to `[]`. A consumer staying on 0.62.0 keeps passing. The four loaders' pinned
  row count for `doc-model/shared` moves from 22 to 36.

## [0.62.0] - 2026-11-22

### Changed

- **BREAKING for last-word pins:** `doc-model/shared` 0002-page lists `columns`
  in `lastWordOnly`, and 0005-block-types adds `columnBreak`. Both come from
  last-word's columns release (Particle-Academy/last-word#12); fine-print draws
  a single column, so these are deliberate deltas. `last-word/docx-constructs`
  0092-read-file-section-starts has a new golden, produced by running that
  branch's `Agent::read` on `fixtures/section-starts.docx`. Continuous section
  breaks and column changes now read as a `pageBreak` with `page.start` or
  `page.columns`, where 0.61.0 left them out. **What to do:** last-word bumps
  its pin to 0.62.0 in the change that ships columns. A last-word on 0.61.0
  keeps passing.

## [0.61.0] - 2026-11-22

### Changed

- **BREAKING for pins:** `exchange/report-kinds` adds the closed-list kind
  `tracked-change`, classified as `approximated`, as the NEW row
  `0033-tracked-change` (appended; no existing id moved). It is what a reader
  files when a tracked insertion or deletion is not carried as a revision.
  **What to do:** every implementation of the report-kinds closed list
  (last-word, holy-sheet, dark-slide, fine-print and their ports) adds
  `tracked-change` to its approximated kinds in the change that bumps its pin to
  0.61.0. An implementation staying on 0.60.0 keeps passing. `suites/exchange/SPEC.md`
  section 5.1 lists it.
- **BREAKING for last-word pins:** `doc-model/shared` 0006-run adds `revision`
  to `lastWordOnly` beside `bookmark`, `comments` and `field`, and
  0007-paragraph, 0008-heading and 0009-list-item each gain `lastWordOnly:
  ["revision"]`. These come from last-word's tracked-changes release
  (Particle-Academy/last-word#9). They are deliberate deltas: fine-print does
  not render revisions; it refuses one with `revision_unsupported`, or accepts
  it in `validateAndRepair`. **What to do:** last-word bumps its pin to 0.61.0
  in the change that ships tracked changes; on 0.60.0 it keeps passing.
  fine-print's field sets are unchanged. The faithful probe and the generator
  moved together, and every mutant keeps its exact failing set.

## [0.60.0] - 2026-11-22

### Changed

- **BREAKING for last-word pins:** `doc-model/shared` 0001-document lists
  `comments` in `lastWordOnly` (top-level review comments), and 0006-run adds
  `comments` beside `bookmark` and `field` (the ids of comments anchored on a
  run). Both come from last-word's comments release
  (Particle-Academy/last-word#8). fine-print has no comments, so these are
  deliberate deltas. **What to do:** last-word bumps its pin to 0.60.0 in the
  change that ships comments. A last-word on 0.59.0 keeps passing.

## [0.59.0] - 2026-11-22

### Changed

- **BREAKING for last-word pins:** `doc-model/shared` 0005-block-types now lists
  `toc` in `lastWordOnly`, and 0006-run lists `bookmark` and `field` in
  `lastWordOnly`. These are last-word's table-of-contents block and its Word
  bookmark and body-field run properties, from its bookmarks/fields release
  (Particle-Academy/last-word#7, a docx-parity row). fine-print has none of
  them yet, so both are deliberate deltas. **What to do:** last-word bumps its
  pin to 0.59.0 in the same change that ships those fields. A last-word still
  on 0.58.0 keeps passing, and fine-print is unaffected. The faithful probe
  (`tests/exchange-probe.ts`) and the generator (`scripts/build-exchange-cases.py`)
  moved together, and every doc-model mutant keeps its exact failing set.

## [0.58.0] - 2026-11-19

### Added

- `sign/chain` 0038-0039 (2 rows): `document.finalized` joins the closed event
  set as a SERVER event, `{final_sha256, final_bytes}`, the hash and length of
  the final PDF a data-mode host registers once after completion
  (fancy-sign 0.7.0, `Signing::attachFinal`, CC-fancy-0052). A client
  `document.finalized` is refused. SPEC sections 2 and 6.2. Goldens are
  fancy-sign-php's own export at `89a412a`.

### Changed

- `sign/otp` `0001-error-codes`: the closed set gains `envelope_not_completed`
  and `final_already_attached` (both 409). SPEC section 6.2.
- `tests/discrimination-sign.test.ts`: the faithful reading knows
  `document.finalized`, and the any-source mutant is now pinned to six rows
  (0039 added).
- **Consumer action:** a fancy-sign port adds `document.finalized`
  (server only) to its closed event set and the two error codes. No existing
  row changed.

## [0.57.0] - 2026-11-19

### Added

- **`sign/data`** (13 rows, new suite): `fsig-data-1`, the canonical byte form
  of the data a fancy-sign data-mode envelope signs (CC-fancy-0052,
  fancy-sign 0.7.0). It is `sign/chain` canonical JSON with one change: a
  non-integral number prints as ECMAScript `Number::toString` (RFC 8785 section
  3.2.2.3) instead of being refused. Unsafe integers, lone surrogates and a
  non-object top level are refused. Inputs are JSON text. SPEC section 6.1.
  The thirteen hashes were computed by two independent design sketches before
  the package existed; the goldens are the package's own output and reproduce
  every one.
- `sign/chain` 0034-0037 (4 rows): `document.rendered` joins the closed event
  set as a CLIENT claim (accepted from the client, refused from the server),
  and `signature.sealed` as a server event (refused from the client). SPEC
  section 2 and 6.2. The SPEC's event list also gains `signer.requested_changes`,
  which the rows had carried since 0.53.0 but the list had not.
- `tests/discrimination-sign.test.ts`: a Node reading of section 6.1 and nine
  mutants (PHP's float form, floats refused, an assoc decode, `-0`, rounded
  float noise, unsafe integers accepted, an escaped U+2028, `{}` refused, and
  the existing UTF-16 key order and escaped slashes), each pinned to the exact
  rows that catch it.

### Changed

- `sign/otp` `0001-error-codes`: the closed set gains `data_hash_mismatch` and
  `data_external_reference` (both 422). SPEC section 6.2.
- **Consumer action:** a fancy-sign port adds the two event types to its closed
  set (`document.rendered` client-only) and the two error codes. No other
  existing row changed.

## [0.56.0] - 2026-11-19

### Added

- `sign/otp` `0001-error-codes`: the closed set gains `not_your_turn` (409),
  a signer opening a link before their group is invited under fancy-sign's
  `settings.order: sequential` (CC-fancy-0051). SPEC section 4c. A port must
  add the code; no other row changed.

### Changed

- CI: re-pin org third-party allowlist to 2614224

## [0.55.1] - 2026-11-18

### Added

- **The Python loader publishes to PyPI** as `fancy-conformance` (import `fancy_conformance`), with attestations, via OIDC trusted publishing on the `pypi` environment. Owner-approved in q_46d6a7bb, reversing the 2026-09-13 ruling that removed the PyPI job. The wheel carries the fixtures; CI refuses a wheel that does not, and installs it into a clean venv to prove `suites_root()` resolves `suites/http` from site-packages. No fixture or API change.
- **Consumer action:** none for npm and Packagist consumers. A Python consumer may replace its pinned checkout with `pip install fancy-conformance`.

## [0.55.0] - 2026-11-18

### Added

- **The `editor` envelope key for fancy-template** (document builder, owner-approved q_b83ac35f). An optional object holding a visual builder's own source, opaque to `inspect` and `render`, bounded on its own by the new `limits.editorBytes` (default 262144) with `TEMPLATE_EDITOR_TOO_LARGE` at `/editor`. fancy-template SPEC.md sections 2 and 10.
  - `template/inspect` 0032-0034 (3 rows): tokens, filters, `$`-keys and undeclared names inside `editor` raise nothing; a list or a string is `TEMPLATE_SHAPE` at `/editor`.
  - `template/limits` 0036-0042 (7 rows): `editorBytes` at and over the limit, `templateBytes` excludes the `editor` entry, the order (templateBytes, then editorBytes, then tokens), a non-object over the limit is still the size code, and `depth` applies inside it.
- **Consumer action:** none. No existing row changed. A runner's `options.limits` must accept `editorBytes`.

## [0.54.0] - 2026-11-18

### Added

- **`$spread` for fancy-template: a group of siblings per item, spliced flat** (document builder, owner-approved q_52d2323e, "repeating sections"). `{ "$each": ..., "$spread": true, "$value": [ ... ] }` splices every element of `$value` into the parent array per item, so a quote can repeat a page break, a heading, a lines table and a subtotal per pricing model. fancy-template SPEC.md section 8.
  - `template/directives` 0025-0033 (9 rows): flat order, `"!$first"` on an element reads the spread's `$first`, `$if` on the spread in any key order, empty arrays, a spread inside a spread, holy-sheet rows, the error path through `$value`, and **0033, an end-to-end quote** (two models, a page per model) that fancy-template's PHP leg also writes through fine-print. 0026 pins the nesting a plain array splice still produces.
  - `template/limits` 0030-0035 (6 rows): iterations count items, not spliced elements; neither the spread object nor its `$value` array is an output node; an element's own directive counts toward `directiveDepth`.
  - `template/inspect` 0026-0031 (6 rows): `$spread` without `$value` and `$spread` other than `true` are `DIRECTIVE_INVALID`, a non-array `$value` is the new `DIRECTIVE_SPREAD_NOT_ARRAY`, elements are matched at the spread's own path, a `$`-key on an element is a directive, and issue order.
- **Consumer action:** none. No existing row changed. A template runner that does not implement `$spread` fails the new rows rather than skipping them.

## [0.53.0] - 2026-11-18

### Added

- **Requests for changes (fancy-sign 0.3.0, owner-approved q_8c180eab).** `signer.requested_changes` joins the closed event set: `sign/chain` 0032-0033 (accepted from the server with its text, refused from the client), and `sign/otp` scenarios 0020-0024 with a new step, `changes {text}`: a request keeps the envelope open and the signer still signs, it needs the view code, the cap is a setting (`max_change_requests`, `limit_exceeded` over it), the text is required, and after the last signature it is `envelope_not_open`. `suites/sign/SPEC.md` section 4b. The node:crypto probe knows the new type.
- **Consumer action:** none. No existing row changed; a runner without the `changes` step should run it or name it as not run.

### Changed

- **CI: the lab-certificate gate verifies against the lab's rotated key list.**
  The lab's first signing key is retired: certificates it already issued still
  verify, and nothing new it signs ever can. Consumers do nothing.

## [0.52.0] - 2026-11-18

### Added

- **`sign/chain`, 5 rows (0027-0031): an object is an object whatever its keys.** Canonical JSON writes `{"0":"a","1":"b"}`, never `["a","b"]`, nested or at the top, and event data with index-like keys hashes as an object, including when a store hands it over as raw JSON text. PHP's `json_decode(assoc: true)` loses that difference and fancy-sign hashed the list until its pre-release fix; a Node port keeps it for free. The rows' `objects` paths name each object for a PHP runner. A new probe mutant (index-keyed objects written as lists) fails exactly these four of them.
- **`sign/otp`, 3 rows (0017-0019) and a function, `envelope`: fancy-sign refusals are the kit-wide error envelope** (`suites/http/SPEC.md` section 1, CC-fancy-0031). A 422 code is `validation_failed` with the fancy-sign code as its one item; every other code is the top-level `error`; `requestId` always. `suites/sign/SPEC.md` section 4a.
- **Consumer action:** none. No existing row changed; a runner that does not implement `envelope` should run it or name it as not run.

## [0.51.0] - 2026-11-18

### Added

- **Four `sign/*` suites, 73 rows: fancy-sign, simple electronic signatures** (CC-fancy-0036 phase 1). Normative text in `suites/sign/SPEC.md`.
  - `sign/chain` (26): canonical JSON (keys in UTF-8 byte order, slashes and non-ASCII raw, U+2028/U+2029 raw, floats refused, empty data as `{}`), the chain hash, `append` with the closed event set and the source rule (only `page.viewed` may come from the client), and `verify` naming `sequence_gap`, `broken_link` or `hash_mismatch`.
  - `sign/completion` (20): the `fsig_v1_` completion record's closed key set, its token, the deterministic Ed25519 seal of a fixed test seed, the key id, and `verify()` with each of its seven named failures.
  - `sign/fields` (11): the field list an envelope carries (document nodes, the final-page signature and date per signer, one per-page mark per signer, an organisation's per-page setting winning over a sender's) and the page each field lands on. A per-page mark is never on the final page, including on a one-page document.
  - `sign/otp` (16): the stored code digest, the closed `SignErrorCode` set with HTTP statuses, and scenarios pinning one wire code (`otp_invalid`) over three recorded reasons, purpose binding, consumption, replacement, locking, rate limits, and the ceremony order.
  - **Goldens are particle-academy/fancy-sign's output**, written by `fancy-sign-php/tests/Conformance/Export.php`; its DriftTest fails if a re-export moves a byte. Only page numbers are pinned for placement, never rects or PDF bytes.
  - `tests/discrimination-sign.test.ts`: a Node reading of the SPEC with `node:crypto` only, which passes every chain, completion and digest row, and ten mutants a port would plausibly be (UTF-16 key order, escaped slashes, printed floats, `[]` for empty data, no source rule, no link check, a token over unsorted JSON, no prefix check, any envelope's chain, a digest without the purpose), each failing an exact set of rows.
  - **Consumer action:** none. Existing suites are unchanged.

## [0.50.0] - 2026-11-17

### Added

- **`fun-lab/events`, 9 rows: the broadcast payloads.** What laravel-fun-lab's `broadcastWith()` returns for `xp.awarded`, `metric.level-reached`, `achievement.unlocked` and `prize.awarded`, the JSON an Echo listener receives and `@particle-academy/fancy-fun-lab-ui` reads. New function `broadcasts`: the same scenario input as `fun-lab/progression`, and each step reports `{event, payload}` for every broadcastable event, in emission order.
  - **Why:** the Node and Python twins' 0.1.0 events carried raw rows (`{profile, profileMetric, metric, ...}`), so the UI rendered `+5 XP in {metric}` against a twin. `fun-lab/progression` pinned which events fire and in what order, never what they carry, so every table stayed green.
  - The rows pin: `xp.awarded`'s `id` is the profile's row for that metric (repeats on a second award, so an event-log id or a counter fails); `reason` / `source` present and null; `achievements` as `{id, slug, name, icon}` and an empty list when nothing was granted; the payloads unchanged with the event log off; nothing with dispatch off; `occurred_at` / `granted_at` in Carbon's `+00:00` form at the clock.
  - Goldens exported from the PHP event classes through `laravel-fun-lab/tests/Conformance/ExportFixturesTest.php`, which now records `broadcastWith()` for this suite. The other five suites re-exported byte-identical.
  - **Consumer action:** none. Existing suites are unchanged; a runner that does not implement `broadcasts` should run the new suite or name it as not run.

## [0.49.0] - 2026-11-17

### Added

- **Five `fun-lab/*` suites, 67 rows: the gamification engine, for laravel-fun-lab and its Node and Python twins** (`@particle-academy/fancy-fun-lab`, `fancy-fun-lab`). Owner-approved 2026-11-17 (q_571dafd9); design in the envelope's `.ai/plans/fun-lab-twins.md`.
  - `fun-lab/strings` (21): `slug()` and `headline()` as Laravel's `Str` does them, including the surprises a twin would otherwise "fix" on its own: `'@'` spelled `at`, CJK slugging to the empty string, and `headline('Combat XP')` being `'Combat Xp'`.
  - `fun-lab/progression` (17), `fun-lab/grants` (10), `fun-lab/leaderboard` (11), `fun-lab/analytics` (8): scenarios. A frozen clock, named subjects and a list of steps go in; each step's result or refusal and the events it emitted, in order, come out. They pin levels claimed once and ascending, weighted group XP truncated per metric, progress from the level floor, prize inventory, the period boards on XP earned in the period, and the event log's rows and aggregates.
  - **Goldens are the PHP engine's output, never typed.** `laravel-fun-lab/tests/Conformance/ExportFixturesTest.php` runs each input from `scripts/fun-lab/*.input.json` through `ScenarioRunner` (the public API only) and writes the table. Running the export found five defects in the engine, which laravel-fun-lab 0.8.0 fixes before any golden was taken: period boards ranked on lifetime XP, group levels could be claimed twice, progress went negative below level 1's threshold, `forAwardable()` ignored the id, and `export()` ties had no order.
  - Keyed results (groups, the `by*` breakdowns) are lists sorted by key, because PHP encodes an empty map as `[]`.
  - No discrimination probes: the implementation under test is a whole engine. The manifests say so, as `flow/graph-runs` does.

### Changed

- Rebranded the display name to Fancy Dev Kit (README and package description). Package names, the npm scope, URLs and the `fancy-ui` MCP id are unchanged.
- **Docs:** `AGENTS.md` is now the guide to using this package (install, its entries on the Fancy MCP catalog server, API essentials, traps), and it ships in the package. The contributor notes it held moved to `CONTRIBUTING.md`, and `CLAUDE.md` is now a symlink to it. The README points to the MCP server and to `AGENTS.md`. No code changed; nothing to do.

## [0.48.0] - 2026-11-12

### Added

- **`http/error-envelope`, 82 rows, and `http/request-guards`, 88 rows: request
  guards and one error envelope (CC-fancy-0031).** Normative text:
  `suites/http/SPEC.md`. The goldens are authored from it, because no
  implementation existed yet. The exception is the workbook rows: holy-sheet's
  counts there were measured by running fancy-holy-sheet.
  - `error-envelope` pins the sentences every server and the UI share
    (`formatBytes`, `formatDuration`, `sanitise`), plus the normaliser that
    turns ANY error response into one sentence. It covers our envelope, FastAPI's
    `detail` sentence and 422 list, Laravel's validation map and `message`, an
    HTML proxy page and no response at all. A 5xx never shows server text.
  - `request-guards` pins:
    - the guard: Content-Length refused UNREAD, a lying length caught by
      counting, NaN/Infinity/1e400 refused with the field path, and depth and
      list bombs that stop the scan early;
    - the renderer: exception text is never echoed, and Inertia's 409s pass
      through;
    - the request id;
    - the holy-sheet workbook pairing.
- **`envelope.schema.json`** beside `error-envelope`: the JSON Schema of the
  envelope. Each package ships a byte copy pinned by sha256.
- **The probe and the schema check:**
  - `tests/http-probe.ts`, a reading of the spec;
  - `tests/discrimination-http.test.ts`: the control passes every row it can
    run, and 17 mutants each fail an exact set;
  - `tests/schema-subset.ts`, a first-party validator for the subset the
    envelope schema uses, so no third-party JSON Schema validator is needed.

  Rows come from `scripts/build-http-cases.py`.
- **Consumer action:** none. Nothing existing changed. The implementations are
  `@particle-academy/fancy-http-errors`, `particle-academy/fancy-http-guard` and
  `fancy-http-guard` (PyPI).

### Changed

- **Releases need a lab-run certificate.** `publish.yml` gains a read-only
  `lab-certificate` job that every publishing job needs: a tag is published only
  when the fancy-labs lab has certified that exact version and commit. Consumers
  do nothing; this changes how releases are cut, not what the package does.

## [0.47.0] - 2026-11-10

### Changed

- **`fine-print/writer-model` row `0057-guide` carries the new guide hash**
  (`a066d164…`), re-exported from fine-print 0.7.1, whose agent guide gained a
  reading section (`Agent::read`, the 0.7.0 word boxes) and the exchange
  methods. It is the only row that moved; the export of all three fine-print
  suites was otherwise byte-for-byte unchanged. **Consumer action:** fine-print
  and its ports take 0.47.0 together with fine-print 0.7.1. A fine-print older
  than 0.7.1 fails this row against 0.47.0, so move both at once.

## [0.46.0] - 2026-11-04

### Added

- **`flow/template-references`, 25 rows: a `{{ in.field }}` naming a field its upstream
  step does not declare is found without running it.** Null shapes are unknown and refuse
  nothing. Goldens from running fancy-flow-php's `TemplateReferences`, via
  `scripts/build-flow-template-references-cases.py`. **Consumer action:** none to keep
  working. PHP asserts the table from fancy-flow-php's next release. The TypeScript and
  Python engines have no such check yet, and their implementations are not listed in the
  manifest until they do.

## [0.45.0] - 2026-11-04

### Added

- **`last-word/docx-constructs` 0080-0092: mixed pages.** New functions `sections` and
  `readFile`. Goldens from running `last-word` (its `tests/Support/export-constructs.php`,
  which appends and refuses to change an existing row). `0091` and `0092` are file
  references to files this package did not write, one of them the deferred two-section
  reader row.
- `doc-model/shared` `0016-page-margins`: `pageMargins` had no row.
- `doc-model/page-refusal` `0033`-`0035`: a nested `page`, a background on a break, and a
  `page` that is not an object.

### Changed

- **BREAKING: `doc-model/shared` `0015-page-break` has no delta any more**: `page` is in
  `both`. **Consumer action:** `last-word` must honour `pageBreak.page`; move the pin with
  `last-word` 0.20.0 (PHP), 0.16.0 (JS), 0.12.0 (Python) and no earlier.
- **BREAKING: `doc-model/page-refusal`: the `lastWord` half of every row now says what the
  `finePrint` half does.** **Consumer action:** as above. A package's runner should also
  read `pageKept` from `lastWord`, on `0003`.
- `writer-bytes` and `writer-model` are untouched.

## [0.44.0] - 2026-11-03

**What a consumer must do:** a harness that counts rows moves: `fine-print/writer-model`
57 to 109, `doc-model/shared` 20 to 21, `template/profiles` by nine, and there is a new
suite, `doc-model/page-refusal` (18 rows). A harness compares with `match`/`switch` over
`doc-model/shared`'s `def` needs an arm for `pageBreak`. `fine-print/writer-bytes` did not
move, not a byte, and `0001`-`0055` of `writer-model` did not move. A fine-print port must
take the new guide and schema (`0056`, `0057`) when it takes this version.

### Added

- **`doc-model/page-refusal`** (mixed page orientation, stage 1): `pageBreak.page`, the
  near-miss keys and `sections` as messages, the same bytes in both packages, plus
  `validateAndRepair`'s `ok`. Row `0003` is the trap: an unrelated repair must not delete
  `page` and report success. Paths are left out because Node's are JSON Pointers. Each
  package runs its own half; stage 2 moves last-word's half to what fine-print's says.
- **`doc-model/shared` `0015-page-break`**: `page` is fine-print's alone until DOCX stage 2.
- **`fine-print/writer-model` `0058`-`0109`**, exported, never hand-written: validate, repair,
  describe and lint for mixed pages, blocks bands, footnotes and `keepNext`.
- **`template/profiles` `0207`-`0215`**: a band value holding any band field is refused, for
  both writers, in a one-line slot, on a break and in a blocks band's run text.

### Changed

- **`doc-model/shared`**: `meta` (`0001`), the first and even bands (`0002`) and `run.footnote`
  (`0006`) move from last-word-only to both: fine-print draws them. `keepNext` joins `table`
  (`0010`) and `image` (`0013`) as fine-print-only until stage 2.
- **`fine-print/writer-model` `0056` and `0057`**: the JSON Schema and the guide hash, by the
  exporter.

## [0.43.0] - 2026-11-01

**What a consumer must do:** a fancy-flow runtime that bumps to 0.43.0 gets
three new `flow/config-admission` rows and one new `flow/graph-runs` row, and
must judge a `transform` key's blankness TRIMMED in its validator, as its
executor already does, to pass them. The releases that do are
`@particle-academy/fancy-flow` 0.82.1, `particle-academy/fancy-flow-php` 0.65.1
and `fancy-flow` (Python) 0.30.1; `fancy-flow-rs` carries it unreleased. Rust
now RUNS `flow/config-admission` 0006 (its skip is gone) and the new rows. A
harness that counts rows moves from 41 to 42 (`flow/graph-runs`) and 9 to 12
(`flow/config-admission`). Every earlier row's golden is unchanged.

### Added

- **`flow/config-admission` 0010-0012: a whitespace-only key** (Maipa,
  2026-11-01, against the published TS 0.82.0 and PHP 0.65.0). `{key: "   ",
  value: "Configured synthetic value"}` was admitted by every validator (an
  exact `""` comparison) and its value silently dropped at run time (every
  executor trims the key and skips a blank one). 0010 refuses it, 0011 keeps a
  whitespace key with an empty value a blank row, 0012 admits a padded
  non-blank key. ASCII spaces only; the manifest records where the runtimes'
  trims differ at the edges of Unicode.
- **`flow/graph-runs` 0042: a padded key keeps its value under the trimmed
  key**, spaces and a tab around `name`, and `age` keeping its number type.
- **Two discrimination mutants** in `tests/discrimination-config-admission.test.ts`:
  judging the key untrimmed fails exactly 0010 and 0011, and an overreaching fix
  that treats a padded key as blank fails exactly 0012. The existing
  `refuseBlankRows` and `blankMeansKeyBlank` mutants now also fail 0011 and 0010
  respectively.

### Changed

- **`flow/config-admission` 0006 no longer skips Rust.** fancy-flow-rs's
  `validate_config` now walks a repeater row's required cells; the type rows
  0007-0009 still skip Rust, with the reason reworded to say so.

Goldens from running `@particle-academy/fancy-flow` 0.82.1 through
`scripts/build-flow-transform-cases.mjs`; rows 0037-0041 and config-admission
0001-0009 re-ran byte-identical.

## [0.42.0] - 2026-11-01

**What a consumer must do:** a fancy-flow runtime (Node, PHP, Python, Rust) that
bumps to 0.42.0 gets five new `flow/graph-runs` rows and a new suite,
`flow/config-admission`, and must implement `transform`'s fields mode and admit
the editor's default config to pass them. The releases that do are
`@particle-academy/fancy-flow` 0.82.0, `particle-academy/fancy-flow-php` 0.65.0
and `fancy-flow` (Python) 0.30.0; `fancy-flow-rs` carries it unreleased. A
harness that counts `flow/graph-runs` rows moves from 36 to 41. Every other
suite is untouched.

### Added

- **`flow/config-admission`: which config keys a runtime's validator reports**
  (Maipa, 2026-11-01). Nine `transform` rows: the editor's own defaults
  (`{mode: "fields", fields: [{key: "", value: ""}]}`) admitted, a stale blank
  row in expression mode admitted, real rows admitted, an empty row object
  admitted; an unknown mode, a value with no key, `fields` that is not a list, a
  non-object row and a non-string `expression` refused. Keys are asserted, never
  messages. The four type rows skip Rust with the reason stated:
  fancy-flow-rs's `validate_config` is deliberately shallow. Goldens from
  running `@particle-academy/fancy-flow` 0.82.0's `validateConfig`; a
  discrimination probe with seven mutants
  (`tests/discrimination-config-admission.test.ts`) proves every row catches
  something.
- **`flow/graph-runs` rows 0037-0041: `transform`'s two authoring modes.** The
  editor's untouched default passes its input through; fields mode builds the
  object (typed whole expressions, interpolation, literals, trimmed keys,
  skipped blank rows, a repeated key keeping the later value at the first
  position); expression mode; expression mode ignoring stale `fields`; and an
  unknown `mode` taking the fields path at run time. Generated from the Node
  runtime, the reference for this kind, by
  `scripts/build-flow-transform-cases.mjs`; the published 0.81.0 produces
  byte-identical goldens.

## [0.41.0] - 2026-11-01

**What a consumer must do:** a last-word engine (PHP, Node, Python) that bumps to
0.41.0 gets 26 new `last-word/docx-constructs` rows (0054-0079) and two changed
`doc-model/shared` rows, and must implement the first-page letterhead option,
first/even bands, header/footer field tokens and `meta.author` to pass them. Its
harness must also pass a row's WHOLE input to the extractor (`input.template` and
`input.options`, below), and implement three new functions: `bandParts`,
`bandFields`, `coreProps`. fine-print needs nothing: its half of
`doc-model/shared` is unchanged. Every other suite is untouched.

### Added

- **`last-word/docx-constructs` rows 0054-0079** (MOIC, 2026-11-01). Goldens from
  running particle-academy/last-word 0.16.0.
  - 0054-0060, the letterhead on the first page only: the write option
    `templateFirstPageOnly` carries the template's header and footer as Word's
    FIRST-page parts (`word/{kind}4.xml`, `rIdTpl{Kind}4`, `w:titlePg` on), its
    own first-page part when it has one; later pages get the document's own
    bands or nothing; `false` equals absent.
  - 0061-0066, a document's own `page.firstHeader` / `firstFooter` /
    `evenHeader` / `evenFooter`: parts numbered by slot (`{kind}1` default, `2`
    first, `3` even), `w:titlePg` / `w:evenAndOddHeaders`, the default
    referenced for a page a kind has no variant for, a blank first page, read
    back and fixpoints.
  - 0067-0074, field tokens in header/footer text: `{section}`,
    `{sectionpages}`, `{author}`, `{title}`, `{filename}`, `{date}`, `{time}`,
    `{date:FORMAT}`, `{time:FORMAT}` beside `{page}` / `{pages}`, each a complex
    field with a pinned instruction and a deterministic cached result; literal
    braces; read back.
  - 0075-0079, `meta.author` as `docProps/core.xml` `dc:creator` after
    `dc:title`, and read back.
- **The row-input convention** (`runShape.rowInput` in the manifest): every
  function takes `{doc, template?, options?}`. `template` is a DOCUMENT MODEL the
  engine writes with toBytes() and passes as the template option, so a template
  row needs no binary fixture; `options` are further write options. Rows before
  0054 carry `doc` alone, as before.
- New functions `bandParts`, `bandFields`, `coreProps`, defined in the manifest.

### Changed

- **`doc-model/shared` 0001-document: `meta` is last-word-only; 0002-page:
  `firstHeader`, `firstFooter`, `evenHeader`, `evenFooter` are last-word-only.**
  Deliberate deltas (fine-print has no document properties and one band per
  kind). Generated by `scripts/build-exchange-cases.py`; the probe gains the
  matching mutants (`lastWordNoMeta` fails exactly 0001,
  `lastWordNoPageVariants` exactly 0002).

## [0.40.0] - 2026-11-01

**What a consumer must do:** a last-word engine (PHP, Node, Python) that bumps to
0.40.0 gets nine new `last-word/docx-constructs` rows and one changed
`doc-model/shared` row, and must implement footnotes and the header/footer
distances to pass them, plus one new extractor, `footnotesPart` (declared in the
manifest). fine-print needs nothing: its half of `doc-model/shared` is
unchanged. Every other suite is untouched.

### Added

- **`last-word/docx-constructs` rows 0045-0053: footnotes and page geometry**
  (MOIC, 2026-11-01). Goldens from running particle-academy/last-word 0.15.0.
  - 0045-0050, footnotes: a footnote is a RUN, `{"text": "", "footnote":
    {"blocks": [...]}}`. Pinned: the FootnoteReference-styled reference run;
    `word/footnotes.xml` with the separator (`w:id` -1) and continuation
    separator (0) Word requires, settings `w:footnotePr`, the content type and
    the relationship; the mark that opens each footnote (and the paragraph a
    footnote opening with a table gets for it); nothing at all without a
    footnote; read-back in a heading, paragraph, list item, table cell and two
    in a row; a rich footnote (link, list, table) as a round-trip fixpoint.
  - 0051-0053, page geometry: `page.margins.header` / `.footer` are `w:pgMar`'s
    `header` / `footer`; a non-default bottom margin and both distances read
    back; and the margin rule, that a value equal to the writer's default
    (72pt a side, 36pt a distance) is omitted on read.
  - New function `footnotesPart`, defined in the manifest.

### Changed

- **`doc-model/shared` 0006-run: `footnote` is a last-word-only run property**,
  a deliberate delta (fine-print draws no footnotes). Generated, as before, by
  `scripts/build-exchange-cases.py`; the probe gains the matching mutant
  (`lastWordNoFootnote`, fails exactly 0006).

## [0.39.0] - 2026-10-29

**What a consumer must do: nothing.** No existing suite changed. The manifest
schema only gains a value; every existing manifest still validates. Thirteen
NEW `formula/*` suites appear, which only fancy-formula reads.

### Added

- **The first Google Sheets goldens: 687 rows in 13 `formula/*` suites**
  (coerce, dates, float, eval-date, eval-info, eval-logical, eval-lookup,
  eval-math, eval-operators, eval-stat, eval-text, pricing, security), from
  capture v1 of fancy-formula's workbook, recalculated by Google Sheets on
  2026-10-29 in locale en_US and time zone UTC. The raw export, `request.json`
  and `provenance.json` are under `suites/formula/captures/v1/`. Every guard
  passed, including the new literal-survival check: all input cells came back
  unchanged. The export kept 15 significant digits (canary K-0002 read `0.3`),
  so every non-zero numeric row declares a tolerance of half a unit in the 15th
  digit. A row whose golden is exactly `0` cannot tell "Sheets snapped a tiny
  result to zero" from "the export rounded it"; F-0002 is one, and is not
  evidence for that hypothesis.
- **`build-formula-cases.py` reads Sheets' BLANK result**, which its xlsx
  download stores as `t="str"` with an empty value (capture v2, row E-0186,
  `=IFERROR(NA())`). It is read as empty only when TYPE says 1 AND LEN says 0;
  `=""` (TYPE 2) stays a zero-length string, and a disagreeing LEN refuses.

- **`google-sheets` in the manifest's `contract.reference` enum** (fancy-formula
  decision D4), for goldens CAPTURED from Google Sheets. `authored` would be
  false for such a suite. With it, `referenceNote` is REQUIRED and non-empty:
  it must name the capture artifact, its date and who captured it.
  `tests/manifest-reference.test.ts` pins the schema rule and checks every
  shipped manifest that uses it.
- **`scripts/build-formula-cases.py`**: turns a Google Sheets export of the
  fancy-formula capture workbook into `formula/*` suites, and REFUSES the export
  (writing nothing) when a formula cell has no cached value, a case formula was
  replaced by a value, a canary is wrong, the case ids or rows differ from
  `request.json`, a TYPE probe disagrees with its value, or `provenance.json` is
  incomplete or records the wrong locale, time zone or file digests. A 15-digit
  export puts a declared tolerance on every numeric row. Each guard has a test,
  run against a SYNTHETIC workbook the test writes itself; no capture exists
  yet, so no `formula/*` suite ships in this release.
- **`build-formula-cases.py --workbook <uploaded.xlsx>` (required): every
  literal cell of the uploaded workbook must survive the round trip through
  Sheets.** The digest must match `request.json`. Learned from capture v1, the
  first real one: holy-sheet wrote a row's cells out of column order, Google
  Sheets kept only the first and silently dropped the other **184** input
  cells, and every formula reading them computed over blanks. Each such row
  was still internally consistent (TYPE agreed with its value), so no per-row
  guard could see it; the generator refused v1 only by luck, on one blank
  lookup. This guard names the loss directly.
- **Google Sheets' encoding of a formula ERROR is read correctly.** Its xlsx
  download stores the result as `t="str"` holding the literal (`#NUM!`), never
  `t="e"`. It is read as the error only when TYPE says 16 AND ERROR.TYPE gives
  exactly that literal's code; text that merely looks like an error (TYPE 2)
  stays text, and a missing or disagreeing ERROR.TYPE refuses the export.

### Fixed

- `SuiteContract.reference` in the TypeScript types now admits `authored`,
  which the schema has always allowed and the type did not.

## [0.38.0] - 2026-10-27

**What a consumer must do: nothing.** No existing suite changed, and the new
load-time check only looks at objects whose `file` is a string starting
`fixtures/`, which no existing row contains. A runner that moves its pin to
0.38.0 sees the same verdicts on every suite it already runs. Rust only: `Error`
gains a `Fixture` variant, so an exhaustive `match` on it needs an arm.

### Added

- **File references.** `{"file": "fixtures/<name>", "sha256": "<hex>"}`
  anywhere in a row's `input`, `expected` or the new `artifacts`, for bytes that
  do not fit a JSON cell. A `.gz` name resolves to its decompressed bytes, and
  `sha256` is the digest of the resolved bytes. All four loaders check the shape
  and that the file exists when the suite loads. They return the bytes, after
  checking the digest, from `fixtureBytes()` (TS, PHP) / `fixture_bytes()`
  (Python, Rust), and expose `isFileRef` / `is_file_ref`. The Rust loader adds
  `sha256_hex` and carries its own gunzip and SHA-256, since std has neither
  and it takes no third-party code.
- **`testdata/file-refs/`: one set of trees for all four loaders' tests**,
  written by `scripts/build-file-ref-testdata.py`, with `expected.json` stating
  every verdict: 6 resolving references across stored, fixed-Huffman and
  dynamic-Huffman gzip; 9 malformed; 5 `file` members that are DATA, not
  references; a digest mismatch; a `.gz` that is not gzip.
- **`artifacts`** on a case: named data that is never compared, such as the
  reference implementation's own output for diffing a failure. In the schema,
  with `$defs.fileRef`.
- **`fine-print/*`, the contract for the fine-print ports** (TypeScript,
  Python), exported from PHP fine-print 0.5.0 by its
  `tests/Conformance/Export.php`:
  `fine-print/php-semantics` (90 rows), `fine-print/writer-model` (57) and
  `fine-print/writer-bytes` (51, with 55 file references, about 0.9 MB on disk).
  `suites/fine-print/SPEC.md` is the normative text: file references, `canon()`
  (inflate every FlateDecode stream, rewrite its `/Length`, drop the xref, blank
  the md5 `/ID`), the raw and canon tiers, the PHP empty-object rule, and the
  per-row pixel tolerance the renderer suites will use.
- `tests/fine-print-canon.test.ts`: `canon()` written from SPEC independently
  of the exporter, and checked against every writer-bytes row. Each canon-tier
  artifact is re-deflated by Node's zlib, at two levels, and must come back
  byte-identical. Three mutants are pinned to exact failing sets.
- `npm run cross-check` now also requires Node and PHP to find the same file
  references in every suite and to resolve each to the same sha256 (55 today).
- `.gitattributes` marks `suites/**/fixtures/**` and `testdata/**` binary, so a
  `core.autocrlf` checkout cannot rewrite fixture bytes.

## [0.37.0] - 2026-10-27

**What a consumer must do: nothing yet.** Every row added here is for code
that does not exist. No existing suite changed, so a runner that moves its pin
to 0.37.0 sees the same verdicts on every suite it already runs. holy-sheet,
last-word, dark-slide and fine-print pick these suites up as they build the
exchange layer (plan steps 2-8), and run them red-first.

### Added

- **`suites/exchange/SPEC.md`: the normative text for portable content
  (`fancyContent: 1`)**, step 1 of the approved document exchange plan
  (`.ai/plans/document-exchange-and-export.md`; the owner accepted every
  section 10 recommendation on 2026-10-27). It covers the envelope, cells,
  table/text/list/image items and the `images` map; the report and its CLOSED
  list of 32 kinds; validation order and codes; the selector and A1 range
  grammar; the limits and their codes; English-only number display; each
  reader's mapping into portable content and each writer's mapping out of it;
  CSV with formula-injection escaping; the export policy, its refusal codes
  and their check order; and the security rules. Section 17 lists every
  judgement the plan left open and how it was decided.
- **15 `exchange/*` suites and `doc-model/shared`, 405 rows**, all hand-written
  from the spec before any implementation (measurements alone are computed),
  by `scripts/build-exchange-cases.py`:
  `exchange/content` (56), `limits` (32), `range` (51), `number-display` (44),
  `from-holy-sheet` (32), `from-last-word` (22), `from-dark-slide` (18),
  `from-fine-print` (9), `to-holy-sheet` (9), `to-last-word` (11),
  `to-fine-print` (11), `to-dark-slide` (13), `report-kinds` (40),
  `policy` (25), `csv` (12), and `doc-model/shared` (20). Model JSON in and
  out; no binary fixtures. The named security rows: holy-sheet strings as
  `{value: s}` so `=` never promotes (`to-holy-sheet/0002`); formulas never
  written (`to-holy-sheet/0003`) nor evaluated (`from-holy-sheet/0003`,
  `0032`); dark-slide images as data URIs only (`to-dark-slide/0008`,
  `from-dark-slide/0006`); links limited to http, https and mailto
  (`content/0018`-`0021`, `from-last-word/0003`); hidden sheets, rows,
  columns, slides, elements and values under a merge skipped and reported;
  `export_unavailable` with an injected-absent optional module
  (`policy/0006`, `0104`).
- **`doc-model/shared` fails for last-word on purpose** (rows 0002 and 0003):
  it is written to owner decision 11's target state, where last-word gains
  `page.background` and `page.border`. Two model deltas the plan did not list
  (the run/band/default size minimums) are pinned as deliberate alongside the
  chart and link-scheme deltas.
- **Discrimination probes for all 16 suites**
  (`tests/discrimination-exchange.test.ts`, probe in
  `tests/exchange-probe.ts`): a faithful control passes every row of every
  suite, and 94 mutants each fail an exact set of ids. Writing them found
  four hazards no row caught, each now has one: a stale `value` trusted on an
  uncached formula (`from-holy-sheet/0032`), invisible characters counted per
  character rather than per run (`from-last-word/0022`), a slide-frame capacity
  floored without its epsilon (`to-dark-slide/0012`: 0.6 / 3 x 20 is
  3.9999999999999996), and frame arithmetic in the wrong order
  (`to-dark-slide/0013`).
- **`npm run cross-check` compares `exchange/number-display` and
  `exchange/report-kinds`** between the probe and an independent PHP leg
  written on `number_format`. It found that PHP's `number_format(0.145 * 100, 0)`
  is `14`, where the spec shows `15%`: a PHP implementation must scale a
  percent on the decimal string, never multiply (`number-display/0203`,
  SPEC 17.10). 119 cases, identical verdicts.
- Every loader (Node, PHP, Python, Rust) asserts the 16 new suites load with
  their exact row counts and that every row names a declared function.

### Fixed

- **The "no unsafe integer golden" guard read the fraction of a float as an
  integer.** It matched bare digit runs, so `0.30000000000000004` reported
  `30000000000000004` as an integer JavaScript cannot hold. It now reads whole
  JSON number tokens and judges only integer literals (a fraction or exponent
  form is a double literal, which every runtime parses identically). The
  scanner is asserted both ways in the test itself. Found because the first
  float golden with 17 fractional digits failed it.
- A compiled `python/tests/__pycache__/*.pyc` was tracked again despite the
  `.gitignore` entry that untracked bytecode on 2026-08-23; it is untracked.

## [0.36.0] - 2026-10-27

**What a consumer must do.** fancy-template moves its pin with the fix for each
item below; nobody else runs `template/*`. A `shared/strings` runner must take
dark-slide's backslash-escape fix with this pin (first entry under Added).

### Added

- **`template/*`: the `$value` splice, 23 rows** (owner ruling 2026-10-27,
  "Agent: add $value splice"). `{"$each": "<path>", "$as": "<name>", "$value":
  <any JSON>}` may stand as an item of any array and is replaced in place by one
  rendered copy of `$value` per element, so a holy-sheet ROW, a cell or a string
  in a list can now repeat; before it, a directive could only sit on an object.
  Specified in fancy-template `SPEC.md` section 8.
  - `template/directives` 0016-0024: one copy per element, `0`/`false`/`null`
    copied rather than read as missing, empty array produces nothing, `$if` per
    element and in any key order, `$value` as an object, a splice inside
    `$value` (directives are allowed there, under the same nesting bound), an
    absent array, and an error path that points through `$value` into the
    template.
  - `template/limits` 0023-0029: the same bounds as `$each` -- iterations (at,
    over, and shared with every other loop), output nodes (at and over: the
    splice object itself counts nothing), and `directiveDepth` (8 nested
    splices render, 9 do not).
  - `template/inspect` 0022-0025: `$value` without `$each` is
    `DIRECTIVE_INVALID` at `$value` (as `$as` without `$each` is); a key not
    starting with `$` beside `$value` is the new code `DIRECTIVE_SPLICE_KEY`;
    the issue order of a splice; a `$`-key on the top of `$value` is
    `DIRECTIVE_MISPLACED`; and the profile matches `$value` at the ELEMENT's
    path.
  - `template/profiles` 0107 (a dark-slide list of strings), 0205 (one
    holy-sheet row per invoice line: typed cells, and every string result --
    including a hostile `=HYPERLINK(...)` -- still written `{value: s}`) and
    0206 (a splice of cells inside a row).
- **`shared/strings` 0009-0014: CommonMark backslash escapes.** A backslash
  before any ASCII punctuation character makes that character literal and is
  removed; before anything else (a letter, a space, non-ASCII, the end of the
  text) it is a literal backslash; inside a code span it is always literal.
  Goldens were taken by running the PHP reference (`dark-slide`'s
  `Helpers\MarkdownInline::tokenize`) after its fix. Two new discrimination
  mutants pin the exact rows that catch a tokenizer with no escapes (0009,
  0010, 0011, 0013, 0014) and one that escapes non-punctuation (0012).
  **What a consumer must do:** a runner that pins this release runs six new
  rows. dark-slide, dark-slide-js and fancy-dark-slide pass them only with
  their backslash-escape fix; an older engine fails 0009-0011, 0013 and 0014.
  Move the pin together with that fix. The suite manifest now also lists the
  Python implementation, which already ran these rows.

### Changed

- **BREAKING for fancy-template only: `template/profiles` 0104 now expects
  dark-slide speaker notes as plain text** (owner ruling 2026-10-27, "Agent:
  notes are plain"). It expected the markdown escape; dark-slide's PPTX writer
  writes notes as plain text in all three of its languages and fancy-slides
  edits them in a plain textarea, so the backslashes showed in both. Edited in
  place: the id keeps its number AND its old slug
  (`0104-dark-slide-notes-are-markdown`), because ids are never renumbered or
  renamed; the title and notes state the current claim. fancy-template's
  dark-slide profile changes `slides.*.notes` from `markdown` to `text` to
  match.

### Removed

- **The 11 `skip.php` markers on the dark-slide and holy-sheet template rows**
  (`template/profiles` 0101-0106 and 0201-0204, `template/inspect` 0021). They
  were written before phase 6 built those profiles; fancy-template's PHP leg
  passes every one, and ran them explicitly against 0.35.0 to prove it. No
  `template/*` row is skipped for any language.

## [0.35.0] - 2026-10-27

### Added

- **`template/*`: seven new suites, 180 rows, the specification of document
  templates** (fancy-template, plan `document-writer-templates.md`), written
  BEFORE any implementation: `template/tokenize` (32), `resolve` (29, including
  `validateData` and `preview`), `filters` (37), `directives` (15), `limits` (22),
  `profiles` (24) and `inspect` (21). Each case maps (template, data) to a writer
  document or an error code with a template path -- never a data value.

  The plan's named security rows are `profiles` 0201 (a holy-sheet string
  starting with `=` is written `{value: s}`, so data never becomes a formula),
  0101/0102 (dark-slide markdown and html values escaped, never parsed), 0009,
  0014 and 0105 (forbidden image `src`, including dark-slide's local-path file
  read), and 0002, 0003 and 0013 (`{page}` in a band VALUE is refused, because
  neither fine-print nor last-word has an escape for it).

  The dark-slide and holy-sheet rows (11) are skipped for PHP with the reason
  stated: those profiles are phase 6, and the rows exist now so that phase is
  built against them. Generated by `scripts/build-template-cases.py`; no
  discrimination probes here (an engine this package does not carry), which
  each manifest says.

- **`expr/limits`: a new suite of 27 rows pinning fancy-expr's input bounds** --
  length at most 8192 UTF-8 bytes (`EXPR_TOO_LONG`), nesting depth at most 64
  (`EXPR_TOO_DEEP`), and a stable `EXPR_SYNTAX` code on every other parse
  failure. fancy-expr's parser is plain recursive descent with no bound, so
  `((((...` from an end user or an agent overflowed the stack: measured on
  fancy-expr 0.1.1, 4000 nested parentheses (8001 bytes) threw `RangeError` in
  Node and `RecursionError` in Python, neither of which is the package's own
  error type. All 15 out-of-limit rows fail on 0.1.1 in all three runtimes; all
  12 within-limit rows pass, which is how their goldens were checked.

  Each bound has an at-the-limit partner that must still evaluate, and rows
  pinning what does NOT count (dot-segments 0801, list width 0802), because
  "refuse anything long or nested" passes every out-of-limit row. 0004 pins
  bytes rather than characters -- JavaScript, Python and PHP each count a
  different native unit. 0303 pins that a 4000-term sum, which PARSES in a loop
  and only overflows while being evaluated, is refused too.

  Generated by `scripts/build-expr-limits-cases.py`. Discrimination probes in
  `tests/discrimination-expr-limits.test.ts`: a faithful control plus eleven
  mutants, each asserting the exact ids it fails.

  This is a NEW suite rather than rows in `expr/evaluate`, whose contract
  returns a bare `{ ok: false }` -- adding a code there would have changed the
  expected value of every existing malformed row. Nothing to do for a consumer
  that does not run it.

## [0.34.0] - 2026-10-07

### Added

- **`dark-slide/table-cell-model`: five rows pinning a POSITIONAL table row** (0029
  through 0033). `rows: [["Starter", "$49"]]` -- values in column order rather than
  an object keyed by each column's `key` -- was answered three ways by three engines
  held to byte-identical OOXML, and nothing here covered it: PHP kept the row and
  resolved every cell to nothing, while Node and Python dropped the row from the deck
  outright. One deck, a different ROW COUNT per engine, no error anywhere.

  It is the shape an author guesses whenever the published schema shows a column list
  and no row shape, which is what dark-slide published until 0.10.4 (PHP), 0.8.3 (Node)
  and 0.3.3 (Python).
  The grid still draws at full size either way -- its geometry comes from the columns
  and the row count -- so the output never says the data is missing. Reported as
  fancy-slides#14 after reaching a customer as a table whose rows were empty.

  The rows pin the whole rule, not just the happy path: a short row leaves the
  remaining columns empty rather than repeating (0031), `cells` holding a list is
  positional too and the row keeps its own `height` (0032), and surplus values past
  the last column are dropped rather than widening the grid past its `<a:tblGrid>`
  (0033). Goldens generated by running the reference, as every golden in this suite is.

### Fixed

- **The Rust loader's `flow/graph-runs` row count was left at 31** when 0.33.0 added
  rows 0032-0036, so `cargo test` has been red since that release while the suite
  shipped. The count is exact on purpose -- a row quietly LOST is what it catches --
  which means it has to move with the suite, and now says so at the assertion.

## [0.33.0] - 2026-10-06

### Added

- **`flow/graph-runs`: five rows pinning a RAW (non-string) `branch.condition`.**
  `{"kind":"branch","config":{"condition":true}}` routed `false` in TypeScript
  and `true` in PHP, Python and Rust — the same `WorkflowSchema` taking different
  routes, which is the one thing these suites exist to prevent. TypeScript was
  fixed in `@particle-academy/fancy-flow` 0.80.0, so all four agree today;
  nothing pinned that agreement until now.

  - `0032-branch-raw-boolean-true` — a raw `true` is a CONFIGURED condition
  - `0033-branch-raw-boolean-false`
  - `0034-branch-raw-number-truthy` / `0035-branch-raw-number-zero`
  - `0036-branch-unconfigured-is-false` — no `condition` at all stays falsy

  The last one is not padding. Honouring a configured `true` while keeping an
  unconfigured branch falsy is ONE rule, and rows for only the first half would
  pass against an implementation that routes everything `true`.

  Routing was verified against the TypeScript engine before release, and the
  goldens follow the suite's existing PHP-reference output shape.

### Fixed

- **`CHANGELOG.md` is now in the published tarball.** `files` did not whitelist it, so npm never shipped it — and this package puts breaking changes in MINOR releases and tells you in the README to read the entry before taking one. The instruction existed for the author, who has the file, and not for the consumer, who is the only one being instructed. Nothing for you to do; the file simply arrives from this release on.

## [0.32.0] - 2026-09-22

### Added

- `flow/graph-runs` rows 0024–0029: bare branch paths, `$props`, the literal
  `false`, padded paths, bare switch paths and literal case keys must abort.
  Exact errors name the node, field, and the trimmed `{{ }}` replacement.
  Goldens verified against PHP; all six fail with each runtime guard removed.
- Rows 0030–0031 refuse unmatched `{{` in either field, including an unclosed
  second interpolation after a completed first one. Close every `{{` with `}}`;
  properly closed mixed interpolation remains valid.

### Changed

- **BREAKING:** Bare or unclosed routing expressions are refused. Wrap bare values in
  `{{ }}`; bare branch strings previously selected a constant route (normally
  `true`) regardless of data, while switches selected a literal case key.
  Close every opening `{{`; unclosed templates previously survived as literals.

## [0.31.0] - 2026-09-17

### Changed

- **BREAKING:** `flow/kind-declaration-surface` row
  `0106-for_each-declares-its-fields` now requires `failures`. Iterating
  runtimes continue after a genuine per-item error and report it beside the
  ordered results instead of dropping the remaining items.

## [0.30.0] - 2026-09-17

### Changed

- **BREAKING:** `flow/kind-declaration-surface` row
  `0106-for_each-declares-its-fields` now requires `results` alongside `items`
  and `count`. A wired `for_each` lane executes per item and exposes each
  iteration's node results in item order; runtimes that have not implemented
  iteration must now fail or carry an explicit, reasoned skip instead of
  reporting surface parity.

## [0.29.0] - 2026-09-16

**Fixes a row 0.28.0 made unanswerable. `flow/graph-runs` 0003 now declares its
ports on the NODE, so it stops depending on something this suite deliberately
leaves to each runtime.**

### Fixed

- **`flow/graph-runs` row `0003-branch-false-log`: the `lg` node now carries an
  explicit `"outputs": []`.**

  0.28.0 changed that row's golden so the `o` node no longer runs, on the
  strict-but-loud ruling. But `lg` is a `log` node and `log`'s empty port list
  lives on the **kind** — so the row was really asking *does the runner hold a
  kind catalogue?*, and this suite's own contract leaves that to the runtime.
  fancy-flow-php's runner always has one; fancy-flow-rs' `flow/graph-runs`
  harness deliberately has none, because handing it over gives `for_each` its
  `item` / `done` ports and breaks a different row.

  So the identical document had two defensible answers for a reason that had
  nothing to do with the rule under test, and 0.28.0 would have passed on PHP
  and failed on Rust. Measured on both before this fix.

  Declaring the ports on the NODE removes the ambiguity rather than picking a
  side: every runtime reads them from the document, catalogue or not. The
  golden is unchanged from 0.28.0 — `o` still does not run — and the row now
  gives one answer everywhere.

  **What you must DO:** nothing beyond taking 0.29.0, if you were already on
  0.28.0 and had not yet reconciled this row. The kind-level half of the same
  rule is pinned by each runtime's own suite, where the catalogue is not in
  question.

### A note for whoever touches this suite next

`flow/graph-runs`' contract says the kind registry is NOT handed to the runner,
and three of the four runtimes hold a catalogue anyway — PHP falls back to a
default registry, TypeScript's is module-global, and Python's harness passes one
explicitly. Only Rust can genuinely run without. **A row whose answer turns on
that difference is not testing the engine**, and this one did for exactly one
release. Prefer declaring on the node whatever a row means to assert.

## [0.28.0] - 2026-09-16

**A declared-empty output port list now means "this node publishes NOTHING" in
every runtime, and a chain it cuts must say so. One golden changes and one skip
is removed — both because a real disagreement was settled rather than papered
over.**

### Changed

- **`flow/graph-runs` row `0003-branch-false-log`: the `o` node no longer runs,
  and its output is gone from the golden.** BREAKING for any runtime that has
  not taken the ruling below — which is the point of a shared table.

  The graph is `trigger -> branch -> log -> output`. `lg` is a `log` node, a
  terminal kind, which declares an **empty** output port list. Every runtime
  refused that empty list and published `out` instead, so the chain continued
  straight through a node that had declared it publishes nothing.

  That refusal was defensible while the alternative was a silent cut. It is not
  any more, so it is gone: `lg` terminates, `o` never runs, and the run raises
  the undelivered-edge warning naming edge `e3`.

  **What a runtime must DO:** honour an empty declaration from a node AND from a
  kind, and make sure the undelivered-edge lookup honours it too. If this row
  still reports `o`, that runtime has not taken the change.

- **`flow/port-activation` row `0303` is no longer skipped for `node`.** It
  carried a measured divergence — `@particle-academy/fancy-flow` collapsed
  `outputs: []` to `["out"]` because its fallback tested `declared?.length`,
  while PHP, Python and Rust published nothing. The owner ruled **strict, but a
  terminal node must be loud**, and all four now agree, so the skip is removed.

  Carrying a disagreement as a visible skip and then removing it when it is
  decided is what that mechanism is for. The row's text was not softened to make
  the table agree; the implementations moved.

### Notes added, because half a fix here is worse than none

- **Both gates that shape a port set must honour the empty declaration** — the
  one deciding what a node PUBLISHES, and the one behind the undelivered-edge
  warning deciding what is DELIVERABLE. A runtime that fixes only the first
  truncates chains while its own diagnostic still reports the edge as fine,
  which is strictly worse than the lenient behaviour it replaced. Every runtime
  had the same collapse in both places.
- **The kind-level case is pinned by `flow/graph-runs` 0003, not by a
  port-activation row**, because it needs a registered kind and those rows
  deliberately name one no runtime ships. Recorded so nobody adds a duplicate
  row that needs a new adapter field.

## [0.27.0] - 2026-09-15

**A new suite, `flow/port-activation`, which pins which output ports a node
lights and what each one carries — and records the one case the four runtimes
do not agree on. No existing case or golden changed.**

### Added

- **`flow/port-activation`: 12 rows over the rule every fancy-flow runtime
  applies to an executor's return value.** Run a one-node graph whose node
  declares `declaredOutputs` and whose executor returns `result`; report the
  `node-output` events, in order, as `[{ port, value }]`.

  The events rather than the function's return value, because all four runtimes
  keep this logic private (`activatedPorts`, `_activated_ports`,
  `Walk::activated_ports`) and the events are what a consumer — and the durable
  layer — actually observes. It also means the table needs no new export in any
  runtime to be asserted.

  - **The subset rule, new in fancy-flow-php#18** (rows 0101–0106). A `__ports`
    LIST lights exactly those ports, each carrying the shared value; a `__ports`
    MAP gives each lit port its own payload, in the map's declaration order. An
    explicitly empty `__ports` lights **nothing** — the honest answer for a
    router that matched no rule. A malformed `__ports` (a string, a number)
    falls through to the every-declared-port rule rather than lighting nothing,
    so a typo cannot silently truncate a run.
  - **The single-port rules, unchanged and now pinned** (rows 0201–0203).
    `__port` lights one port. `branch` with `value` present and **null** carries
    null; `branch` with no `value` key carries the whole result. All four
    runtimes shipped that distinction wrong, identically, so no parity table
    caught it — they agreed on being wrong. These rows exist so the next one
    cannot hide the same way.
  - **The fallbacks** (rows 0301–0303). A plain result lights every declared
    port; a node declaring none lights `out`.

- **Row 0303 records a real DIVERGENCE as a skip rather than omitting it.**
  `declaredOutputs: []` means "explicitly no output ports".
  `particle-academy/fancy-flow-php`, `fancy-flow` (PyPI) and `fancy-flow` (Rust)
  all honour it and publish nothing. `@particle-academy/fancy-flow` collapses it
  to `["out"]`, because its fallback tests `declared?.length` and `[]` is falsy —
  so the three states (undeclared / explicitly none / declared) become two.
  Measured on fancy-flow 0.74.1, not inferred.

  It is skipped for `node` with that reason, so **every runner prints it**. A
  table that deletes the one case its implementations disagree on is a table
  that agrees by saying less. The row starts passing on Node the day the
  fallback is fixed, with no change here.

### Changed

- The Python and Rust loader packages carry the suite version, so both move to
  `0.27.0` with the fixtures.

**A new suite, `shared/subscription-lease`, and Rust joins `flow/durable-dispatch`.
No existing case or golden changed.**

### Added

- **`shared/subscription-lease`: a subscription that EXPIRES, and when the host
  must act on it.** 13 rows over `renewAt`, `state` (active / due / expired) and
  `action` (none / renew / resync), plus the three refusals: an epoch where an
  RFC 3339 instant belongs, a margin that is not positive, and no renew
  operation.
  - **Boundaries:** `due` is inclusive at renewAt; `expired` is inclusive at
    expiresAt and wins over `due`.
  - **A missed lease is `resync`, never a quiet re-create.**

  Authored by the connector lab (weaver) in fancy-connector-core v0.7.0 and
  landed as written. The rows, contract and notes are unchanged; only the split
  into manifest + cases and a per-row `since` were added. Implementations are
  fancy-connector-core's Node and PHP runtimes. Core reads the suite from here
  once it pins this release, and deletes its local copy.
- **A discrimination probe for it**
  (`tests/discrimination-subscription-lease.test.ts`). The control passes all 13
  rows, and eight mutants each fail an exact set:
  - an exclusive `due` (0002);
  - an exclusive `expired` (0004);
  - `due` winning over `expired` (0004, 0007);
  - renewing a missed lease (0004, 0007);
  - guessing an epoch (0010);
  - allowing a zero margin (0011);
  - dropping the offset (0008);
  - truncating fractions (0009).
- **`flow/durable-dispatch` lists Rust.** fancy-flow-rs now has a durable,
  per-node coordinator, serial by default, and passes all 14 rows.

### Changed

- **The manifest schema accepts what an existing suite already uses:**
  `reference: "authored"` (goldens decided by the suite's author, as
  `flow/connector-runs` and now `shared/subscription-lease` declare) and an
  `engine` field on an implementation.

## [0.25.0] - 2026-09-14

**A new suite, `flow/durable-dispatch`. No existing case or golden changed.**
fancy-flow-php passes it from 0.54.0. `@particle-academy/fancy-flow` and
`fancy-flow` (Python) implement it next; fancy-flow-rs has no durable coordinator
and is not listed.

### Added

- **`flow/durable-dispatch`: a queued run hands out one node at a time unless the
  host asks for more** (fancy-flow-php#17, the owner's ruling). 14 rows simulate a
  per-node run with each runtime's OWN frontier and dispatch selection, FIFO
  workers settling one node at a time, and no engine or queue:
  - **Serial is the default** (`maxConcurrent` 1). A node is dispatched only after
    the node before it settles, in DECLARATION order among what is ready now.
    0007 pins that this is not breadth-first; 0004 that edge-list order is ignored.
  - **A paused gate keeps its slot** (0008, and 0010 under a cap), so nothing
    queues alongside a person who is still deciding.
  - **A cap is measured against work already held**, not the size of one batch
    (0014).
  - **`maxConcurrent` 0 is the whole ready frontier** (0002, 0006, 0009): the
    opt-in to parallel.
  - Skips and notes never take a slot (0011, 0012).

  The goldens are an ordered TRACE (`dispatch`/`complete`/`pause`/`skip`), not a
  list of dispatch batches. Produced by fancy-flow-php 0.54.0's `Frontier` and
  `DispatchLimit`, reviewed row by row.
- **A discrimination probe for it** (`tests/discrimination-durable-dispatch.test.ts`):
  the control passes every row, and four mutants each fail an exact set. Writing
  the probe is what changed the golden shape: a batch list let both a
  paused-node-not-held and a per-batch cap dispatcher through, because it cannot
  see WHEN a node was dispatched.

## [0.24.0] - 2026-09-14

**A new suite, `flow/run-diagnostics`. No existing case or golden changed.** Only
fancy-flow-php passes it today. `@particle-academy/fancy-flow`, `fancy-flow`
(Python) and fancy-flow-rs emit neither warning, and pass only the eight silent
rows until they implement it (fancy-flow#17).

### Added

- **`flow/run-diagnostics`: a graph that runs and delivers nothing must say so.**
  14 rows over the two run-time warnings fancy-flow-php emits and the other three
  runtimes do not:
  - **Undelivered edge:** an edge whose `sourceHandle` names a port its source
    COMPLETED without publishing, and could never publish. The warning goes
    against the target node.
  - **Route on an unresolved path:** a `branch` condition or `switch_case` value
    that is one whole `{{ path }}` which did not resolve, so the run took
    `false` or `default` because a value was absent.

  The contract returns every `warn` log event as `{ nodeId, message, detail }`
  sorted by message, so exact wording and structured detail are both pinned.
  Goldens are from fancy-flow-php 0.52.2, reviewed row by row.
  - Six rows warn: 0001 and 0006 (routing), 0008, 0010, 0012 and 0013
    (undelivered).
    - 0010 is the flabs smart-routing graph with an inverted `cases` map. It is
      the graph that exposed the gap: PHP warned, and the other three passed it
      silently.
    - 0012 pins the near-miss note for a handle that is a declared output FIELD.
  - Eight rows are silent on purpose: a false condition, a null value, mixed
    text, adjacent references, an unmatched switch value, the untaken branch
    port, a port that exists only through the node's own `cases`, and an edge
    out of a node that never ran. Each is a way to warn on ordinary branching,
    which is how a real warning stops being read.

## [0.23.0] - 2026-09-14

**Six rows added to `shared/expr`. A runtime without the fancy-flow-php#16 fix
fails five of them**, so moving a pin to this version means taking that fix in
the same change. No existing case or golden changed.

### Added

- **`shared/expr` 0021-0026: a whole-string expression is EXACTLY one `{{ }}`.**
  Every fancy-flow runtime decided a template was a single expression by asking
  whether the trimmed string starts with `{{` and ends with `}}`. So
  `{{ in.text }} --- {{ user.transcript }}` became one path,
  `in.text }} --- {{ user.transcript`, which never resolves: the template returned
  null, and a document node wrote nothing with both references valid. All four
  runtimes documented it as a deliberate corner, and this table, which compares
  them with each other, read their agreement as parity. The rule now: the inner
  text may contain neither `}}` nor `{{`; anything else interpolates each
  reference. Goldens from fancy-flow-php 0.52.2 (0.52.1 returns null for all but
  0024).
  - `0021-several-references-interpolate-each`: the reported template.
  - `0022-several-references-across-newlines`: the production shape, with a
    trailing newline that must survive.
  - `0023-adjacent-references-are-two-references`: `{{ a }}{{ b }}` is `"12"`.
  - `0024-padded-single-expression-keeps-type`: ` {{ a }} ` is still the number 1.
  - `0025-one-unresolved-reference-of-several-interpolates-empty`: the policy
    applies per reference.
  - `0026-an-inner-opening-brace-is-not-one-expression`: the rule's second
    condition, which no other row reaches.

  The table models only the default unresolved-path policy. Its contract takes no
  policy argument and fancy-flow-rs has none; Keep and Throw are pinned in each
  runtime's own suite.

  **What to do:** a runner of `shared/expr` moves its pin together with the
  engine fix (fancy-flow-php 0.52.2, fancy-flow 0.70.4, fancy-flow Python 0.20.2,
  fancy-flow-rs main). An engine without it fails 0021, 0022, 0023, 0025 and
  0026, and nothing else. A runner that counts rows expects 26.

- **`tests/discrimination-shared-expr.test.ts`**: the first probes for
  `shared/expr`. A faithful evaluator passes all 26 rows; the shipped corner fails
  exactly the five above; a port that checks only for an inner `}}` fails 0026
  alone; one that drops the typed branch fails 0001, 0007 and 0024. Against the
  0.22.1 table the three mutants caught nothing.

### Changed

- **`shared/expr` manifest lists the Python and Rust implementations**, which
  already ran this table while the manifest named only PHP and Node, and records
  the whole-expression rule and the one-policy limit.

### Removed

- **The PyPI publish jobs.** This repository is the suite's alignment tool, not
  a product; Python consumers check it out at the tag they pin. The job failed
  on every tag since it was added (2026-08-25) for want of a trusted publisher.
  **What to do:** nothing. `pip install fancy-conformance` never worked.

## [0.22.1] - 2026-09-13

No case or golden changed.

### Fixed

- **The Rust loader depends on `fancy-json` at tag `v0.1.1`, not `branch = "main"`.**
  A consumer pinning this repository by tag still got whatever fancy-json's `main`
  was, and could not pin fancy-json itself: two refs of one crate are two crates to
  Cargo, and their types do not unify. **What to do:** a Rust consumer that also
  depends on fancy-json moves that dependency to `tag = "v0.1.1"` together with
  this pin.

- **`dark-slide/table-cell-model` manifest no longer claims the loaders disagree on float
  comparison.** They have compared exactly since 0.10.0; the note was wrong when it was
  written. No case or golden changed.

### Added

- **`runners/README.md`: a consumer reading the fixtures from git checks out the
  tag it pins.** Unpinned `actions/checkout` steps turned four Python ports red
  on every fixture release, for weeks, for reasons none of their commits caused.
  Docs only. **What to do:** if your CI checks this repository out with no
  `ref`, set `ref: v<your pinned version>` on that step and add a test that the
  two agree; otherwise nothing.

## [0.22.0] - 2026-09-13

### Changed

- **BREAKING for `dark-slide/table-cell-model` runners: the goldens follow
  dark-slide 0.10's unit model.** Every authored length is now a design pixel on
  a canvas `theme.slideWidth` wide (1920 by default), resolving to
  `px * 720 / slideWidth` points. Before, a table's `fontSize` was halved and
  every other length taken as points.

  23 of the 26 existing goldens changed, and every change is one of two kinds:
  the default font size (28px is now 10.5pt, `fontSizeHundredths` 1400 → 1050),
  or a length the case states explicitly (a 1-wide border is now 0.375pt, 4763
  EMU instead of 12700). Inputs are untouched. Unstated defaults such as the
  7.2pt / 3.6pt insets stay points, so rows that never state a padding keep
  91440 / 45720.

  **What to do:** move the engine under test to dark-slide 0.10 (PHP), 0.8
  (Node) or 0.3 (Python) with this version. An engine still on the old model
  fails 23 named rows here and nothing else changes.

- **Case `0026` renamed** from `0026-font-size-is-halved-into-points` to
  `0026-font-size-is-a-design-pixel`, because the old id stated the rule this
  release removes. Its number is unchanged, and no repository referenced the old
  id in a skip list.

- **`flow/connector-runs` manifest: the schema-version split is recorded as
  closed.** Its "IMPORT IS STRICT HERE" note said `fancy-flow-php` ran a
  versionless graph that the TypeScript and Python twins refused. `lenient` no
  longer softens the version in any runtime (fancy-flow 0.70.0, fancy-flow-php
  0.52.0, fancy-flow Python 0.20.0). The note keeps the part that still holds:
  import strictly here, because `lenient` softens an unregistered connector
  kind. No case or golden changed. No case was added to pin the version
  refusal: `graph-runs` asserts exact errors and the three runtimes format an
  absent version differently (`undefined`, `NULL`, `None`), and its contract
  does not yet say how a refused import surfaces. Each runtime pins the rule in
  its own suite.

### Added

- **`0027-slide-width-1440-reproduces-the-old-halving`**: `theme.slideWidth: 1440`
  lands every length where dark-slide 0.9 put it, the documented upgrade path.
- **`0028-authored-lengths-convert-defaults-stay-points`**: a stated padding and
  border width convert; the unstated insets stay PowerPoint's points.
- **`scripts/build-table-cell-model-goldens.py`** regenerates the goldens by
  running the PHP reference (`scripts/table-cell-model-reference.php`). Without
  `--write` it is a drift check. Before rewriting anything it was run against the
  previous reference (dark-slide 0.9.2): it reproduced all 26 goldens exactly, so
  the projection matches how they were first made. Python writes the file because
  PHP's `json_decode` turns `{}` into `[]`.

## [0.21.2] - 2026-09-13

### Fixed

- **The connector-runs run identity is now a pinned CONSTANT: `labd5f9ddb2`.**
  0.21.1 defined four canonical-JSON rules, and two faithful implementations of
  those four still disagreed — `labe4b755a3` in Node, `labd5f9ddb2` in PHP. The
  graph contains `config: {}`; a JavaScript parse keeps it an object, and PHP's
  `json_decode(..., true)` — which this package's own PHP loader uses — turns it
  into `[]`, with nothing left to recover the difference from. The definition
  never said what an empty object is.

  Found by the connector lab comparing its PHP and Node canonical forms byte for
  byte, and independently re-derived in Python while landing it: all three give
  `labe4b755a3` under the old rules and `labd5f9ddb2` under the new one.

  `value` is authoritative; `derivation` and `canonicalJson` stay as provenance
  so a runner can prove it agrees. A runner SHOULD derive the identity itself and
  refuse a run whose supplied value differs, rather than trust the literal.

- **Three rules added, and the other two the definition promised are now TESTS.**
  - An empty object and an empty array are one value: emit `[]`. It is the only
    spelling every runtime can reach given how the PHP loader decodes.
  - **Integers only** in the hashed input. Measured, not assumed: Python prints
    the float `1.0` as `1.0`, JavaScript as `1`, PHP as either depending on
    `JSON_PRESERVE_ZERO_FRACTION` — so no output format is native everywhere,
    while an integer is. ("Numbers as written" in 0.21.1 was unimplementable:
    no runtime can recover how a number was written after a parse.)
  - **Code point** key order, replacing UTF-16 code unit. PHP's bytewise UTF-8
    sort, Python and Rust all produce code point order natively; only
    JavaScript's default sort does not. They diverge when a supplementary-plane
    character sits beside one in U+E000–U+FFFF. **ASCII keys only**, so that
    divergence cannot be reached silently.

  `tests/connector-runs-identity.test.ts` recomputes the key from the case and
  requires it to equal the literal, pins the literal itself, proves the `{}`
  rule changes the result (without it the graph derives `labe4b755a3`), and
  enforces integers-only and ASCII keys. The case text said "enforced by a test"
  — this is that test, written in the same release rather than promised.
  Verified by mutation: a fractional number, a non-ASCII key and a changed graph
  fail four of the five, and restoring the case passes all five.

## [0.21.1] - 2026-09-13

### Fixed

- **`flow/connector-runs` specified "canonical JSON" without defining it.** The
  run identity is derived as `"lab" + sha256(<json of the schema>)[0:8]`, and
  every runner must derive the SAME identity — the connector keys its
  idempotency on it and the faker seeds its id from that key, so a different
  identity produces a different `out.data.id` and fails the determinism check
  for a reason that has nothing to do with the connector.

  The authoring lab specified `sha256(json)`. 0.21.0 recorded it as
  `sha256(canonical json)` — a change made while landing the case and NOT
  flagged to the lab, which caught it by asking. "Canonical" was the right
  instinct, since `json_encode` differs across these runtimes, but an undefined
  word is worse than either concrete choice: every runtime believes its own
  encoder is canonical. PHP escapes `/` and every non-ASCII character by
  default; Node escapes neither.

  `input.runIdentity.canonicalJson` now defines it: keys sorted by UTF-16 code
  unit at every depth, array order preserved, separators exactly `,` and `:`,
  UTF-8 with only the escapes JSON requires (PHP must pass
  `JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE`), numbers as written.
  Defined in ONE place — the manifest note points at it rather than restating
  it.

  The resulting key is not yet pinned as a literal and should be: for a fixed
  fixture graph the identity is a constant, and a constant cannot be disagreed
  about the way a derivation can. It lands once the first runner implements this
  form and reports the value.

## [0.21.0] - 2026-09-12

### Added

- **`flow/connector-runs` — a connector node inside a running graph.** One case
  so far, `0001-stripe-customer-fake`: `manual_trigger → stripe_customer (fake)
  → output`, asserting the fields the faker AUTHORED and the fields the node's
  own CONFIG supplied.

  Authored by the connector lab and landed here rather than held privately, so
  the lab and this suite cannot end up holding two goldens that disagree — which
  is the whole property this repository sells.

  **It is a separate suite from `flow/graph-runs` on purpose.** That contract
  specifies a lenient import, a LOCAL registry of built-in and structural kinds,
  and the built-in offline executors. A connector kind is none of those, so a
  connector case dropped in there would be red against a contract that excludes
  it — permanently, which is not what "lands here first, red" means. This
  suite's `contract.implementations` names the packages a runner must carry.

  `created: 1767225600` is a literal in the provider's faker fixture, not a
  captured value: an engine fabricating plausible customer data cannot produce
  it, and a faker that drifts stops producing it. `out.data.id` cannot be
  authored, so it is pinned by shape (`^cus_fake_[0-9a-f]{12}$`) and by
  determinism. The `_fake_` infix is deliberate — a faked id indistinguishable
  from a real one is the reassuring reading.

  **The Python row is SKIPPED WITH A REASON rather than removed.** `fancy-stripe`
  ships no `flow` module yet, so the `fancy_flow.nodes` entry point finds nothing
  to register. A removed row would say the language is not part of the contract;
  a skipped one says it is and has not arrived.

- **Discrimination probes for it**, in `tests/discrimination-connector-runs.test.ts`
  — a faithful control plus five mutants, each asserting the EXACT set of paths
  it breaks: a plausible id with no `_fake_` infix, a freshly generated
  `created`, an executor that ignores its config, a skipped node, and a
  stringified number.

  **The third one found a hole in the golden before it landed.** The case
  originally asserted `email` alone, and the graph's email coincides with the
  faker fixture's own default — so a connector that never read the graph would
  have passed. `name` has no default, so it discriminates and is now asserted
  too. That is the argument for writing probes rather than recording that you
  should: this table would have shipped green and hollow.

  `flow/graph-runs` still has none, and that remains a stated gap rather than an
  oversight — the implementation under test there is an entire workflow engine.

### Changed

- **This suite asserts NAMED PATHS, not the whole outputs object**, which is
  weaker than `graph-runs` in one specific way: an extra key a runtime publishes
  will not fail a case. The manifest says so, because `out.data.id` is drawn
  from a seeded sequence and a whole-object equality would have to pin a value
  nobody wrote down. Read its green as "every named field agrees".

## [0.20.0] - 2026-08-26

### Changed

- **`manual_trigger` and `schedule_trigger` now declare `input-map-merged`, not
  `input` / `inputs-merged`.** They merge the raw input MAP; `merge` unions each
  port's PAYLOAD. Those coincide **only at an entry point**, because
  `collectInputs` seeds an entry node FLAT and keys every other node by handle.

  Give a `schedule_trigger` an inbound edge — a subflow where the trigger is
  also a target — and it emits `{cron, timezone, in: {...}}`. One keyword
  covering both over-permitted `{{ in.<upstream field> }}` when the real path is
  `{{ in.in.<field> }}`.

  **Two names because they are two operations**, rather than one name plus a
  positional rule the reader has to know. Named by the reference consumer, who
  found the boundary by reading `$ctx->inputs`'s two shapes rather than the
  relation's description.

## [0.19.0] - 2026-08-26

### Added

- **`flow/kind-declaration-surface` — parity of SURFACE, not behaviour.** 20
  cases asserting that every runtime's `NodeKind` declares the same things about
  the same kinds: the SET of field paths in `outputShape`, and the `emits`
  relation.

  **Every other suite here pins behaviour. Nothing pinned surface**, and four
  capabilities were found present in one runtime and absent in the others as a
  result — `graph.inputs` dropped on import, `sideEffects` declared by nothing,
  the Python loader never published, and `outputShape` existing only in
  TypeScript. In each, **absent reads as a legitimate answer**, so nothing
  reported the gap.

  Three design rules, each from a real near-miss:

  - **Assert the SHAPE of each field, not its presence.** `OutputField[] | ((config) => OutputField[])`
    in one runtime and a plain `array` in another passes a presence check and
    fails every real use. A presence-only fixture would have been the fifth
    instance, written by the people fixing the first four.
  - **Compare field paths as a SET.** Rust's `for_each` inserts `count` before
    `items`; the values are maps, so order carries no meaning and asserting on
    it would report a divergence that is not one.
  - **TypeScript is the SPECIFICATION, not a peer.** It ships no executors, so
    its declarations are the only ones that cannot be checked against code. A
    disagreement is an implementation contradicting the spec — and the
    implementation is the one with an executor to be wrong about.

  `wait` and `schedule_trigger` are the rows that carry the hard-won rule: a
  relation with no destination can only express a TOP-LEVEL merge, so a kind
  that NESTS its input declares fields and no relation.

## [0.18.0] - 2026-08-26

### Added

- **Discrimination probes for `expr/evaluate` and `expr/references`** —
  `tests/discrimination-expr.test.ts`. The `expr/evaluate` manifest had said
  since 0.14.0 that this suite "needs DISCRIMINATION PROBES before it can claim
  more than drift-guarding", and named three. They are written: six mutants over
  `evaluate`, three over `references`, each asserting the **exact** set of ids it
  breaks, plus a faithful control and a guard that no two mutants fail the same
  rows.

  It matters more here than elsewhere. `fancy-expr` exists *because*
  `symfony/expression-language`, `expr-eval` and `simpleeval` disagree on these
  semantics — a table all three would pass is evidence of nothing.

- **`expr/evaluate/1101` — the loose spelling does not coerce either.**

### Fixed

- **The suite could not catch a coercing `==`, while the manifest said it
  could.** That claim — "one that coerces on `==` (must fail 0503)" — was false:
  `0503` pins no-coercion using the **strict** spelling (`'3' === in.count`) and
  `0502` compares two values equal either way. So an implementation whose `==`
  coerced — **PHP's and JavaScript's native behaviour, and the likeliest port
  mistake there is** — passed *every row in the suite*.

  Prose beside a check, asserting what the check could not express. Found by
  writing the probes the same manifest asked for, which is the only reason it
  surfaced: the mutant failed nothing, and a mutant that fails nothing is a
  table that is not looking.

  `1101` is the row that makes the claim true. `0502` and `1101` are not
  duplicates: the first asks whether the loose spelling is *accepted*, the
  second whether it *coerces*, and a table with only the first reads as covering
  equality while covering half of it.

  The manifest's other two predictions were merely **incomplete** rather than
  wrong — boolean `&&`/`||` also breaks `0402` and `1002`, and short-circuiting
  `references` also breaks `0104`. Both are now pinned as exact id sets.

- **`py.typed` was missing**, while `python/pyproject.toml` declared
  `Typing :: Typed`. A consumer running mypy against the installed package got
  `cannot be type checked due to missing py.typed marker` and **no type
  information at all** — metadata claiming what the wheel did not carry.

  Six of the kit's eight Python packages ship the marker. The two that did not
  are this repo and `fancy-expr` — the only two where Python lives in `python/`
  rather than at the repository root. It passes locally because
  `mypy_path = src` checks the SOURCE; only a check against the INSTALLED
  package asks the question a consumer asks.

- **The Python loader has a PyPI publish job. It never had one.** The workflow
  was called *"Publish to npm"* — accurate, and exactly the problem.

  This loader was promoted into this repo because FOUR consumers had each
  hand-rolled it and two of their copies read `skip` as a scalar, silently
  skipping every language. It has 29 tests and a required CI job. It has never
  been installable: `pip install fancy-conformance` 404s, and every Python
  consumer in the kit has to install it from a path.

  So the fix for "four consumers wrote their own" shipped to none of them, and
  nothing reported it — the npm and Packagist halves published fine, and a green
  release is a green release.

  It was found when `ship-it`'s preflight was taught that **a repo can publish
  to more than one registry**. Before that it returned on the first manifest it
  found and called this repo `ALREADY SHIPPED` having checked npm alone — a
  verdict reading as full coverage while covering one registry of three, from
  the tool written to prevent that.

  **The PyPI name still needs the owner**: a pending publisher must be
  configured before the first tag can claim it. Nothing publishes to PyPI until
  that exists, so the job is armed rather than live.

## [0.17.0] - 2026-08-25

### Added

- **`expr/references` — a new suite: what an expression READS.** Twelve rows
  pinning `references(expression) -> string[]`, the root identifiers an
  expression needs, unique and sorted, answered with no data and no evaluation.

  It exists because of a field report. `{{ $now }}` renders as nothing: a
  `$`-prefixed root reads to an author as *engine-provided*, so agents reach for
  `$now` / `$today` / `$index` the way they reach for the two that exist, and a
  real document shipped titled `"Deal List Export -"` with the date silently
  missing. The reporter's own observation is the one that mattered — **an
  unknown `$` root is detectable at PARSE time in a way `in.genuinely_absent`
  is not.**

  The check deliberately does **not** live in `fancy-expr`. It cannot know
  whether `$now` exists; `$json`, `$input` and `$props` are real in one host and
  meaningless in another. So the package answers the only question it can answer
  honestly and the host compares that list against what it provides. The same
  primitive also catches the second reported shape — `{{ n2.transcript }}`, a
  real node id two hops upstream that resolves to nothing because a node id only
  addresses a *direct* predecessor.

  `0106` and `0108` are the rows that matter most: object-literal KEYS are not
  references (collecting them makes a host reject a valid expression, and a
  false rejection at save time is the worse direction — the author cannot
  comply), and BOTH branches of a ternary are read (an implementation reusing
  the evaluator's short-circuit would approve an expression that fails on the
  other road).

  The manifest also records what it **cannot** catch: `{{ in.output }}`, a real
  root with a field that node never emits. Nothing static separates that from a
  field absent this run.

- **`expr/evaluate` 1001-1003 — the field report itself, as rows.** `1001` is a
  consumer's production expression *verbatim*: an object literal with three
  `||` fallback chains, a ternary and four keys, every operand a path that may
  legitimately be absent. Under the old dot-path-only resolver the whole thing
  evaluated to `null` and the run reported success.

  Their description is why it is in the table rather than paraphrased: it is
  "what an agent writes when it is trying to normalise two trigger shapes into
  one, which is the single most common thing they attempt." Every other row here
  isolates one rule; this one is the rules COMPOSED, which is how they arrive.

  `1003` is extracted from it deliberately — the composed row would still pass
  if the `|| ''` tail broke, because its `transcript` key never reaches the
  final fallback.

### Fixed

- **`VERSION`, `python/…/__init__.py` and `rust/Cargo.toml` are back in step.**
  The repo's own `every manifest that carries this version agrees with VERSION`
  test caught two stale declarations during this bump — which is the guard doing
  exactly its job, in the repository that argues a claim must be a test result.

## [0.16.0] - 2026-08-25

### Changed

- **`expr/evaluate/0904` is now skipped for PHP, and `0906` pins the same rule in
  a form every runtime can express.** The table earned its keep on the first
  independent implementation, exactly as its manifest predicted.

  The PHP port — written against these published rows rather than against the
  TypeScript source — failed **1 of 44** on its first run: `0904`, that an object
  has no `.length`.

  It is **not a bug in the port.** `json_decode('{}', true)` and
  `json_decode('[]', true)` produce the *identical value* in PHP, and
  `array_is_list()` calls both a list. So an EMPTY object cannot be distinguished
  from an empty array, and the `.length` an empty array legitimately has is
  returned. A genuine cross-language expressiveness limit — the same one
  `shared/value-equality/0210` already records.

  Skipped there with that reason attached, and `0906` pins the identical rule
  using a **non-empty** object, which is unambiguous everywhere. Two rows, one
  rule, divergence documented rather than discovered — the same shape as
  `flow/workflow-props` `0106`/`0109`.

  This is the argument for writing the table first, in one paragraph: a port
  built against a specification found a real limit of its own language on day
  one, instead of quietly encoding it as behaviour for someone to trip over
  later.

## [0.15.0] - 2026-08-25

### Added

- **`.length` in `expr/evaluate` (rows `0901`–`0905`)** — the grammar's one
  pseudo-property, on arrays and strings.

  It is load-bearing rather than convenient. Because `[]` is **truthy**
  (row `0301`), a consumer without `.length` would have **no way to ask whether a
  collection is empty** — the grammar would assert that an array which exists is
  a value and then leave nobody able to test the thing they actually care about.

  A computed count, not host reach: nothing is called and no prototype walked.
  `0905` pins that nothing else on the chain resolves, and `0904` pins that
  objects deliberately have none, since no count would survive three languages.

  **These rows exist because writing the reference implementation's
  discrimination tests found the SPEC contradicting the CODE.** The truthiness
  rule was justified with `.length` while `.length` returned `null` — prose
  promising what the code did not do, in a package written the same hour. Exactly
  the failure this corpus argues against, caught by the practice it argues for.

## [0.14.0] - 2026-08-25

### Added

- **`expr/evaluate` — the fancy-expr grammar, written BEFORE any implementation
  of it exists.** 39 rows. Nothing satisfies them yet; each of the three ports
  will be built against published rows rather than against another port's source.

  Every previous flow suite was a post-mortem in fixture form — rows written once
  all the runtimes had already shipped the same bug. This one is a
  **specification**, which is the whole argument for owning the grammar: three
  real expression libraries (`symfony/expression-language`, `expr-eval`,
  `simpleeval`) exist and **disagree with each other**, so adopting them would
  ship three subtly different languages under one syntax with nobody able to fix
  the divergence.

  The rows that carry the weight are the ones three languages would otherwise
  drift on:

  - **Truthiness (`0301`–`0305`).** `[]` and `{}` are **TRUTHY**, against PHP's
    and Python's native instincts. The data arrived as JSON: an array that exists
    is a value, and asking whether it is *empty* is what `.length` is for.
  - **Equality (`0501`–`0503`).** `==` and `===` are the SAME operator and
    neither coerces.
  - **Short-circuit (`0401`–`0404`).** `&&` and `||` return the **operand**, not
    a boolean — which is what makes `in.transcript || in.content` a fallback
    rather than merely `true`.
  - **Malformed fails (`0801`–`0805`).** Never `null`, because a null there is
    indistinguishable from an absent path — the exact defect being removed. A
    function call does not parse: sandboxing is a security property, since these
    expressions arrive from end users and agents over the wire.

  Row `0406` is a consumer's production condition verbatim — the one that
  returned `null`, was read as `false` by `branch`, and routed a live graph the
  wrong way on every run while reporting success.

  Discrimination probes are NOT yet written, and the manifest says so, so the
  green tick is not read as the stronger claim.

### Removed

- The `flow/expression-classification` suite added earlier the same day, before
  it ever shipped. It classified an expression as `path` or `malformed`; the
  design then settled on malformed expressions **throwing**, which `expr/evaluate`
  pins directly. Two suites saying the same thing is the duplication this
  repository exists to argue against.

## [0.13.0] - 2026-08-25

### Added

- **`flow/entry-points` — which entry point fired, and therefore which nodes
  run.** 7 rows pinning a rule that does not exist in any runtime yet, so this
  suite is a **specification rather than a post-mortem**.

  The defect it fixes was measured in production, not imagined. A graph may hold
  more than one trigger — a `manual_trigger` for hand-testing beside the event
  trigger that runs it for real — and **every runtime executes every trigger's
  branch on every run**, because a trigger has no inbound edges and "no inbound
  edges" is exactly the readiness rule. Verified identical under both PHP queue
  drivers: `FlowRunner` walks a Kahn order and `Frontier::compute` restates the
  same rule for the per-node driver.

  The cost is downstream, not the triggers themselves. Two measured failures: an
  empty payload winning a race into a shared `transform`, and — with no
  workaround — a `user_input` on the manual branch executing during an
  **event**-triggered run, so the run parks asking a person to paste data the
  event already supplied. From outside, that looks like the event trigger being
  ignored.

  **The rule:** `entryNodes` marks which nodes WITH NO INCOMING EDGES are live.
  An unnamed entry point is inactive, and the existing "at least one active
  inbound edge" rule then skips everything reachable only from it. Nodes that
  have incoming edges are untouched. No new routing logic — both schedulers
  already have the seam at their `incoming === []` check.

  Rows worth reading before implementing: `0101` (unset must behave exactly as
  before — the compatibility guarantee), `0104` (a merge fed by both branches
  must still run, or the documented workaround for this very bug breaks),
  `0106` (empty is NOT unset), and `0107` (naming a non-entry node selects no
  entry and runs nothing — a consequence of the rule, pinned so nobody
  reinterprets it).

## [0.12.0] - 2026-08-25

### Added

- **`flow/executor-resolution` — which executor a node actually runs.** 14 rows
  pinning the `node id → kind → *` order, alias resolution in **both**
  directions (a bare binding reached by a namespaced node and the reverse), and
  failing **closed** when nothing matches.

  It exists because fancy-flow ≤ 0.51.1 could run the **wrong executor,
  silently**. Its alias step tried `data.kind`'s ids before `node.type`'s, so a
  node with `type: "llm_call"` and `data.kind: "output"` ran the OUTPUT
  executor — **even when an `llm_call` executor was registered** (row `0203`).
  Nothing reported it, because running the wrong executor and running the right
  one look identical from outside: the graph still completes.

  The rule the rows pin: **when `node.type` names a registered kind it is
  authoritative** and `data.kind` does not contribute; otherwise `data.kind`
  decides. Row `0205` is what stops that from over-reaching — a `type` naming no
  registered kind is an xyflow *renderer* type (`"fancyNode"`), which is
  ordinary practice, and there `data.kind` is the only real answer.

  **The eight `0100` rows run on all three runtimes.** The six `0200` rows are
  skipped for PHP and Python on a **structural** ground, stated on each row:
  their `FlowNode` is *flattened* — `type` IS the kind, there is no `data` slot
  for a second opinion to live in — so the precedence question cannot arise
  there. That asymmetry is why exactly one runtime had the bug, and it is
  recorded rather than hidden. Adding a `data.kind` field to two runtimes so
  they could answer rows about it would be writing code to satisfy a table,
  which is the inversion this package exists to prevent.

### Changed

- `VERSION` → `0.12.0`, and the four manifests that declare it. Additive: no
  existing suite, case id or golden changed, so a consumer already on 0.11.x
  needs to do **nothing** beyond bumping if they want the new suite.

## [0.11.1] - 2026-08-25

### Fixed

- **The version-drift check now ENUMERATES its copies instead of listing them.**
  Yesterday's fix added `rust/Cargo.toml` to a hand-maintained list. That is one
  more copy of the thing being guarded, with the same failure mode — the sixth
  loader would have gone missing exactly as the fifth did.

  The old comment read *"adding a fifth means adding it to this list, which is
  the point"*: the rule was written down, correctly, beside the code that failed
  to follow it. **Prose adjacent to a check is not the check.** The list is now
  discovered, with a vacuity guard so a broken discovery fails instead of
  passing over nothing. Verified red by reverting `Cargo.toml`.

  The generalisation came from an agent building a parity repo for another
  package family, reading our Cargo.toml miss.

### Added

- **A golden may not carry an integer JavaScript cannot represent.** The mirror
  of `shared/value-equality/0210`, pointing the other way.

  There, PHP could not distinguish `[]` from `{}` — a limit every PHP-authored
  golden would inherit if PHP were the reference. Here the weak language is
  **ours**: JS numbers are doubles, so `9007199254740993` parses as `...992`,
  and **JavaScript cannot detect its own error** — comparing the rounded value
  against the same literal is `true`, because both sides round identically.

  A golden holding a chain block height, a nanosecond timestamp or a snowflake
  id would therefore be wrong the moment it was authored, and every
  implementation that "passed" would have matched a corrupted expectation. The
  check reads the case files as TEXT, because parsing them would destroy the
  evidence using the very defect being looked for. Nothing shipped violates it
  today; verified red by planting one.

## [0.11.0] - 2026-08-25

### Added

- **`shared/value-equality` (32 cases) — the loaders' own comparison, held to a
  table.** This package held every implementation to a table **except itself**.
  Each loader's `equals` was asserted only by its own hand-written unit tests,
  against pairs its own author chose — precisely the setup this repository
  exists to argue against.

  It was not hypothetical. In 0.10.0 the Rust loader was found asserting that an
  integer golden is never satisfied by a float, with a **passing unit test**
  saying so, while `shared/decimal/0008-coerce-exponent` carries the integer
  golden `100000` that PHP's `"1e5" + 0` satisfies with a float. A rule the
  shipped corpus disproves, green for as long as nobody ran the two against each
  other. It surfaced only because an unrelated change happened to break it.

  The generalisation, which is the suite's reason to exist: **a loader can
  assert something the REFERENCE LANGUAGE cannot express, and no number of green
  ticks will surface it.**

  **It found a divergence on its first run.** `0210-array-is-not-an-object`:
  Node, Python and Rust all distinguish `[]` from `{}`; PHP cannot, because
  `json_decode('[]', true)` and `json_decode('{}', true)` produce the identical
  value. Skipped for PHP with that reason — a real expressiveness limit rather
  than a loader defect, and one a PHP-authored golden inherits.

  Cases `0201`-`0205` pin the absent-versus-null axis, raised by an agent
  building a parity repo whose reference is PHP: PHP has one absent value while
  TypeScript has `null` and `undefined` and Python has `None`, so a TS loader
  could assert a distinction no PHP-authored golden can encode and be wrong in
  exactly the Rust way. The four loaders agree today; now that agreement is a
  test result.

### Fixed

- **`rust/Cargo.toml` had drifted three releases behind, and the test written to
  catch that did not cover it.** It sat at `0.7.0` against a `VERSION` of
  `0.10.0`, so `cargo test` printed the wrong suite version on every run.

  The test's own comment reads *"Every copy is compared here now; adding a fifth
  means adding it to this list, which is the point."* The Rust loader **was**
  added, on 2026-08-23, and its manifest was not added to the list. All five
  copies now agree and the fifth is asserted; verified by reverting it and
  watching the suite go red.

  Third instance of this shape in the kit in one day. The mechanism is always
  identical: N copies of one number and a check covering N-1.

## [0.10.0] - 2026-08-25

### Changed

- **BREAKING: all four loaders now compare floats EXACTLY.** PHP, Python and
  Rust used a scaled `1e-12` epsilon while TypeScript used exact `Object.is` —
  a 3-1 split recorded in `AGENTS.md` for months with the note *"pick one and
  make the other three match"*. The three now match the one.

  **What a consumer must DO: probably nothing.** No shipped case turns on it —
  all 11 float goldens in the corpus parse to bit-identical doubles in every
  language, and `cross-check` confirms 35 cases with identical verdicts across
  two loaders. If one of YOUR cases passed only by epsilon, it will now fail,
  and that failure is the point: it means two runtimes computed different
  values. Add `"tolerance": <number>` to that case if the difference is genuine.

  **The epsilon lost because its justification was measurably false.** It was
  stated as "a golden written as `0.002` in JSON is a decimal literal, and the
  nearest double to it is not the nearest double to every language's parse of
  the same text". Measured: `0.002` — the literal the justification itself
  named — plus `0.1`, `1e300`, `DBL_MAX`, the `5e-324` denormal and
  `0.30000000000000004` all parse to **bit-identical doubles** in PHP, Python
  and Node. Decimal-to-double conversion is specified, not per-implementation.

  What it actually did was let two runtimes that computed DIFFERENT values pass
  as equal, in the package whose whole product is catching that. On a money row
  a relative `1e-12` is real money at scale.

  Prompted by two unrelated consumers naming round-trip-through-storage as
  their next divergence surface within the same hour — one of them persisting
  graphs between an unattended run and a human approval, in a codebase using
  `float` for money. Their point was that the first computed-float case to land
  would decide this implicitly, in whichever direction that case happened to
  run.

### Added

- **`tolerance` on a case.** Optional, relative, scaled by the larger
  magnitude. Declared ON THE ROW so a reader of the fixture can see whether it
  asserts a value or a neighbourhood — a global epsilon is invisible. Same
  principle as a skip having to state its reason. Added to the case schema,
  which sets `additionalProperties: false` and would otherwise have rejected it.

### Fixed

- **Numbers now compare by VALUE rather than by JSON type in every loader.**
  Rust rejected an integer golden satisfied by a float, and an earlier draft of
  this change added the same rule to PHP. Both were wrong, and two things
  caught it: `shared/decimal/0008-coerce-exponent` (an integer golden `100000`
  that PHP's `"1e5" + 0` satisfies with a float) and a Rust unit test asserting
  the opposite.

  The corpus wins. The reference language is JavaScript, which has ONE number
  type, so a golden can never encode "this must be a float" — a loader
  enforcing that distinction asserts something no golden is able to claim. The
  Rust test's VALUE assertions survive unchanged and are stronger for being
  exact; only its type assertion is gone.

## [0.9.1] - 2026-08-25

### Added

- **`0109`, the runnable half of `0106`.** `0106` asserts that a map supplied
  where an `array` is declared must fail — and it is **not representable in
  PHP**: `json_decode('{"0":"a"}', true)` coerces the numeric STRING key to int
  `0`, producing a list, so `array_is_list` correctly reports a list and the
  map the case describes cannot exist on that runtime.

  `0106` is now skipped for PHP with that reason and kept rather than
  rewritten, because the divergence is worth recording — a JS host and a PHP
  host genuinely disagree about this value, and neither implementation is
  wrong. `0109` uses a non-numeric key, which survives `json_decode` as a
  string-keyed array, so it pins object-is-not-array on all three runtimes.

  Found by the PHP port failing exactly one row of a table it was written
  against, which is the table doing its job on its first real use.

## [0.9.0] - 2026-08-25

### Added

- **`flow/workflow-props` (20 cases)** — resolving the flat, by-name object a
  caller passes against the `inputs` a workflow declares.

  Written ALONGSIDE the feature rather than after it, which is the first time
  that has happened here. `flow/subflow-registry` was written once all four
  runtimes had already shipped the same bug; this table existed before the
  second runtime was started, so it is a specification the ports are built
  against instead of a post-mortem.

  The behaviour being replaced was silence. Run inputs were keyed BY NODE ID,
  so a caller had to know the trigger happened to be called `t` — and nothing
  declared what a workflow accepted, so a **misspelled key was not an error**.
  The value sat unread, the node saw nothing, and the run reported success with
  output that was quietly wrong. Case `0101` is that case, and every
  implementation must fail it.

  Three traps get their own rows because a re-implementation gets them wrong
  and nothing goes red:

  - **`0004`–`0006`, the falsy trap.** `0`, `false` and `""` are values a caller
    MEANT to pass. A default applied with `||`, or `??` on the wrong side,
    silently replaces them — a declared limit of `0` quietly becoming `10` is
    not an error anyone observes.
  - **`0010` / `0106` / `0107`, array-versus-object.** `typeof []` is
    `"object"`, so a check written with `typeof` alone rejects a real array
    declared `array` AND accepts an array declared `object`. Note `0106` passes
    such a mutant by accident, which the discrimination test records rather
    than papers over.
  - **`0007`, absent is absent.** PHP has one absent value and JS has two. A
    port that writes `null` for every unsupplied optional makes
    `{{ $props.note }}` resolve differently across runtimes for one graph.

  Five discrimination tests: a faithful control plus one mutant per hazard,
  each asserting the exact set of ids it fails.

### Fixed

- **The Python loader's version had drifted two releases behind and the check
  that would have caught it was failing.** `python/pyproject.toml` and
  `fancy_conformance.__version__` both sat at `0.7.0` while `VERSION` and
  `package.json` said `0.8.0`, so a Python consumer printing the pinned suite
  version reported a fixture set it was not running.

  The test asserting all four agree already existed and was RED. A red test
  nobody is failing the build on is a comment — and this is the repository
  whose entire product is that unchecked duplicates drift. All four now say
  `0.9.0`.

## [0.8.0] - 2026-08-24

### Added

- **`flow/subflow-registry` (9 cases)** — what executors a `subflow` runs its
  CHILD graph against.

  This table exists because **all four runtimes had the same defect at once**,
  and each of the three that were fixed carried its own hand-written test for
  it. Three copies of an assertion agree right up until someone changes one of
  them, and nothing reports the divergence — the same shape as the bug the
  table describes.

  Reported against the PHP twin as `fancy-flow-php#7`: a child containing a
  host-registered kind failed with `No executor registered`, while the
  identical graph run at top level succeeded. PHP and Python fell back to the
  bare builtins; **TypeScript was worse**, running the child against
  `config.executors ?? {}` — an EMPTY registry unless the graph carried one.
  None warned, because an unregistered kind fails closed with no outputs.

  The costly case is a REPLACED kind rather than a missing one: a host that
  overrides `llm_call` for tenancy or budgeting got its own version in the
  parent and the package's in the child, billing two ways by nesting depth.

- **Discrimination probes for it**, and unlike `flow/graph-runs` this suite
  actually has them. The contract is a function over REGISTRIES rather than a
  graph run, so it can be probed without this package growing a workflow
  engine. Five mutants, three of which shipped in production: bare-builtins
  (PHP/Python), config-only (TypeScript), always-inherit (the plausible
  over-correction, which discards a deliberately injected registry), a
  precedence inversion, and the correct implementation as a control.

## [0.7.0] - 2026-08-23

*For consumers: **nothing to do.*** A new suite adds cases, it does not change
existing ones, and no shipped row was touched. `last-word/docx-constructs` is
opt-in — an engine picks it up when it wires a runner for it.

### Added

- **`suites/last-word/docx-constructs`** — 44 cases pinning which
  WordprocessingML constructs the LastWord document model can express, and the
  exact XML each one emits. Six extraction functions (`runProps`,
  `paragraphProps`, `tableProps`, `cellProps`, `sectionProps`, `readBack`,
  `roundTripFixpoint`) across three engines: PHP `particle-academy/last-word`,
  Node `@particle-academy/last-word`, Python `last-word`.

  It exists because the model was far narrower than the XML the writers already
  emitted. Font size, font family, small caps, letter spacing, per-cell
  shading, borders, padding, vertical alignment and both merge directions were
  produced from hardcoded blocks or from `styles.xml` and were **unreachable
  from the model**. An agent could emit `size`, `colSpan` or `shading`, the
  validator returned no errors, and all three engines silently dropped every
  one of them.

- **Goldens are ORDERED.** `CT_RPr`, `CT_PPr`, `CT_TcPr`, `CT_TblPr` and
  `CT_SectPr` are `xsd:sequence`, so child order is the schema's and not a
  preference. A normalisation to an unordered map would let two engines emit
  different XML and still pass, so the shape is an ordered array of
  `[localName, value]` pairs. Attribute order within an element is *not*
  pinned — attributes are unordered in XML — and three rows (`0006`, `0014`,
  `0031`) exist only to fix an insertion point.

- **A control for the acceptance row.** `0044` asserts `roundTripFixpoint`
  returns `false` for a document that genuinely is not one. Without it, an
  implementation that returns a hardcoded `true` passes `0043` and the suite
  reports success over nothing.

### Notes

- **Three live divergences between the engines are recorded in this suite's
  goldens rather than in prose**, because the change that adds the rows is the
  change that reconciles them:

  | | was | now |
  |---|---|---|
  | table properties | Node referenced `<w:tblStyle w:val="LastWordTable"/>`; PHP and Python inlined `<w:tblBorders>` | inline in all three — a named style cannot vary per table instance, so per-table borders forced it |
  | header cell fill | `E7E7E7` in PHP and Python, `F2F2F2` in Node | `E7E7E7` — the majority |
  | header cell bold | `<w:b/>` on the runs in PHP and Python; a `<w:tblStylePr w:type="firstRow">` in Node | `<w:b/>` in all three, so the same file no longer reads back to two different models |

- **`0042` pins a loss rather than a guarantee.** A `header: true` row is not a
  round-trip fixpoint: the writer bolds the row's runs and the reader honestly
  reports the bold it finds, so the model that comes out is not the model that
  went in. The alternatives were to stop bolding header rows (changing every
  existing consumer's output) or to have the reader strip bold from header rows
  (discarding bold an author really did ask for). Written down so it is a
  documented property instead of a surprise.

- **This is not the binary suite `.ai/plans/polyglot/parity/documents.md` §5.4
  plans.** That one is `caseFormat: "directory"` with a per-engine runner CLI
  and a two-tier zip comparison — and **all four loaders currently reject
  anything that is not `caseFormat: "table"`**, so `directory` is declared in
  the JSON Schema and implemented nowhere. This suite asserts the model→XML
  mapping through the existing loaders today; it is a step toward §5.4, not a
  competitor to it, and the round-trip, markdown and reader-tolerance vectors
  §5.4 lists are still open.

## [0.6.0] - 2026-08-23

*For consumers: **nothing to do.*** A new suite adds cases, it does not change
existing ones, and no shipped row was touched. Adopting `flow/graph-runs` is
opt-in — a runtime picks it up when it wires a runner for it. The two corrected
goldens belong to the new suite and were never published.

**Worth knowing if you pin:** raise your pin to see `flow/graph-runs` at all.
`fancy-flow-php` currently resolves fixture set **0.4.0** from its installed
vendor copy — two minors back, asserting an older table than its log implies,
which is precisely what rule 4 of `runners/README.md` exists to make visible.

### Added

- **A Rust loader** (`rust/`), the fourth, same API shape as the Node, PHP and
  Python ones. Added with `fancy-flow-rs`, for the same reason the Python one
  was: a private copy in the repo under test would have been the fifth, in the
  repository that exists to stop exactly that.

  Its only dependency is first-party `fancy-json`, which has none of its own —
  so a Rust consumer runs the tables without a third-party approval
  conversation. It follows PHP and Python on the float epsilon rather than
  inventing a third comparison; that makes the loaders' known divergence 3-1
  instead of 2-2, which is not a fix and is recorded in `AGENTS.md` as such.

- **`flow/graph-runs` (23 cases)** — whole-graph execution. The same
  `WorkflowSchema` document in, the same `RunResult.outputs` out: Kahn
  topological order, the three port-activation conventions, branch routing,
  dead-edge handling at merge points, cycle detection, and the closed failure of
  an unregistered kind.

  These rows are not new. They spent their whole life as **fancy-flow-php's
  private test fixtures**, which `fancy-flow-py` then duplicated byte for byte
  and held together with a provenance test. That port's own `SOURCE.md` said
  plainly that a copy is a defect and that promoting them here was the fix. A
  fourth runtime (`fancy-flow-rs`) is what made a third copy indefensible.

  **Consumers must state the run precisely**, because the manifest does: lenient
  import, a LOCAL kind registry with the structural kinds registered, and the
  built-in offline executors. A runner that populates the SHARED kind registry
  instead gets different declared output ports for `for_each` and disagrees on a
  case nobody changed.

### Fixed

- **Two `flow/graph-runs` goldens were corrected on promotion, and one of them
  had been hiding a live divergence.**

  Cases `0021` and `0022` previously asserted `errorContains` — a **substring**.
  They now assert the exact message. The substring is what hid it: PHP and
  TypeScript emit `Cycle detected in flow graph — aborting.` with an EM DASH,
  the Python port emits an ASCII hyphen, and `errorContains: "Cycle detected"`
  stops before the character they disagree on. Both reference implementations
  were re-run to capture the exact strings rather than transcribed.

  Case `0014` recorded PHP's *encoding* of an empty header map (`[]`) rather
  than its value, because PHP cannot distinguish an empty array from an empty
  map. The golden is now `{}`. PHP still satisfies it — its loader decodes JSON
  to assoc arrays, where the two are the same value — and the Python port's
  normaliser for this one case can go.

- **The Python loader had no CI job at all.** `AGENTS.md` said "all four are
  required CI jobs"; `ci.yml` had `node`, `php` and `cross-language`. The Python
  loader and its 27 tests ran nowhere, so the sentence was the only thing
  asserting them — in the repository whose entire argument is that such a claim
  must be a test result. `python` and `rust` jobs added, and `cross-language`
  now waits on all four.

- **This package's own version was written in four places and only two were
  compared.** `VERSION` and `package.json` agreed at 0.5.0;
  `python/pyproject.toml` sat at 0.4.0 and the Python loader's `__version__` at
  0.3.0. So a Python consumer honouring rule 4 of `runners/README.md` — print
  the pinned suite version, so an old fixture set is visible rather than
  inferred — was printing a number no other file agreed with.

  In the repository whose entire product is the claim that unchecked duplicates
  drift. All four now agree and all four are asserted; adding a fifth means
  adding it to that assertion, which is the point.

## [0.5.0] - 2026-08-19

### Added

- **`shared/trading-pnl`** — 11 rows covering position, cost basis and P&L
  across asset classes, including inverse contracts.

  Every value in the fixture is a decimal **string**, not a JSON number. A JSON
  number is parsed through a double, so a fixture written to check money
  arithmetic could disagree with itself between runtimes — which is precisely
  the class of bug this suite exists to catch.

  Consumers pin the suite version deliberately, so this release moves the pin in
  every port that carries one. Each was re-run before its pin moved.

## [0.4.0] - 2026-08-19

### Added

- **`shared/flow-run-identity` (25 cases)** — the identity a fancy-flow node
  derives an idempotency key from, and whether a retry may still reuse it.
  Asserted by all three fancy-flow runtimes (TypeScript, PHP, Python).

  Two pure functions. `stepKey(runKey, path, nodeId, occurrence)` composes the
  key; `isReplaySafe(attempt, firstAttemptAt, now, windowSeconds)` says whether
  the provider still remembers the first attempt.

  The rows that carry the weight:

  - **0011 + 0012** are a pair, and only mean something read together: the same
    step on attempt 1 and attempt 5 produces the **same** key. An implementation
    that folds `attempt` into the key passes every other case in the table and
    creates a second charge on the first timeout in production.
  - **0006 + 0007** are the other pair: a node named `a/b` at the top level and
    a node `b` inside an invocation of `a` must not collide. Unescaped they
    spell the same string, so two unrelated writes share an idempotency key and
    the provider deduplicates them into one.
  - **0009** pins that `%` is escaped *first*. Escaping `/` before `%` turns a
    literal `a%2Fb` back into the escaped form of `a/b` — the collision,
    reintroduced by its own fix.
  - **0013 / 0018** are the human-gate rows: attempt 1 is replay-safe however
    long the run was parked, because nothing was sent for the provider to
    forget. Without them an implementation "helpfully" refuses the first write
    of every long-running approval workflow.
  - **0017** is Stripe's 24-hour window, stated as a test rather than as a
    comment.

  *No consumer action:* a new suite adds cases, it does not change existing
  ones.

- **`shared/feature-entitlement` (26 cases)** — the five decisions a gating
  engine makes about a metered feature: is the subject entitled, how far may
  usage go, does this request fit, how much of it is billable overage, and may
  they take it. Asserted by `laravel-fms`,
  `@particle-academy/fancy-features` and `fancy-features-py`.

  It pins two rulings recorded in
  `.ai/plans/fancy-commerce-gating-rulings.md`:

  - **`canAccess` is entitlement only.** `entitled` receives
    `includedQuantity` and `used` and must **ignore** them. That is the
    assertion, not a redundant signature: a runtime that reintroduces the
    quota check fails `0002` and `0004` and nothing else. Both twins used to
    answer the question one way for a registry feature and the other way for a
    catalog-sourced one.
  - **`overage_limit` is a ceiling on billable overage**, stored by three
    runtimes and read by none until now. `0006` pins that `null` means *no*
    overage — every existing database row is null, and reading it as
    "unbounded" would turn each of them into an unlimited spending authority.
    `0018` is the row a naive `max(0, after - included)` gets wrong: it
    re-bills overage already recorded.

  Money is deliberately absent. It enters only when a host multiplies recorded
  overage units by a unit amount, which is `lineTotal` in
  `shared/money-minor-units` — referenced from the manifest rather than
  duplicated, because a golden that exists twice can disagree with itself.

  *No consumer action:* a new suite adds cases, it does not change existing
  ones.

- **A Python loader**, `python/src/fancy_conformance/`, published as the PyPI
  distribution `fancy-conformance`. Same API shape as the Node and PHP loaders
  on purpose, so a reviewer comparing three CI logs is comparing like with like.
  The wheel **ships the fixture tree inside it**, so an installed package does
  not need a checkout of this repository beside it; `suites_root()` still finds
  a checkout, an envelope `repos/` layout, or `FANCY_CONFORMANCE_ROOT` first.

  It exists because four Python packages had already written it themselves.
  `holy-sheet-py`, `dark-slide-py`, `last-word-py` and `fancy-flow-py` each
  carried a private copy, **and the copies had diverged**: two of them read a
  case's `skip` as a scalar rather than as a map keyed by language, so a row
  skipped for PHP skipped on Python as well — silently reducing coverage while
  the log read green. That is this repository's own thesis failing inside its
  own consumers, four times. 27 tests, including a positive and a negative for
  every load-time guard and one specifically for the scalar-skip bug.

  *No consumer action:* nothing existing changes. Consumers should delete their
  private `tests/conformance/loader.py` and depend on this instead, as each repo
  is next touched.

### Fixed

- **`equals` no longer treats `True` as `1`** in the Python loader (the peers
  compare with `===`, so this is a Python-specific hazard). Without the guard a
  row expecting `False` is satisfied by an implementation returning `0`, which
  for a money suite is the difference between a payout and nothing.

### Known divergence

- **The three loaders do not agree on float comparison.** `Conformance::equals`
  (PHP) uses a scaled `1e-12` epsilon, `deepEquals` (TypeScript) uses exact
  `Object.is`, and the new Python loader follows PHP. No shipped case turns on
  it today, which is why it survived unnoticed in a repository whose product is
  agreement. Recorded rather than silently resolved; pick one and make the other
  two match.

## [0.3.0] - 2026-08-18

### Added

- **`shared/image-header` - intrinsic image dimensions, sniffed from PNG and
  JPEG headers.** 16 rows. Every document writer in this org needs this
  function, because a model that omits `widthPx`/`heightPx` has to be sized
  from the image itself.

  **Four implementations of this one concern already exist inside the document
  family** - `last-word`'s hand-rolled PHP sniffer, `last-word-js`'s hand-rolled
  Node sniffer, `dark-slide`'s call to PHP's `getimagesizefromstring`, and a
  fourth hand-rolled sniffer in `dark-slide-js` with different format coverage
  again. Nothing compared any of them.

  **Two live divergences were found by writing this suite**, and they run in
  OPPOSITE directions, which is the finding:

  - `0011-jpeg-fill-bytes` - a 0xFF fill byte before a marker is legal
    (ITU T.81 B.1.1.2) and real encoders emit them. The PHP sniffer advances by
    one and re-syncs; the **Node** sniffer advances by two, steps over the real
    frame marker and returns null. The same JPEG therefore embeds at a
    different size depending on which backend wrote the document.
  - `0012-jpeg-sos-before-sof` - after a start-of-scan the bytes are
    entropy-coded, so an `FF Cx` sequence found there is compressed data, not a
    frame header. The Node sniffer stops; the **PHP** sniffer keeps walking and
    reports dimensions it read out of the scan. This is the worse failure: a
    null sniff falls back to a default, a wrong sniff is believed.

  Neither hand-rolled sniffer is a superset of the other - each has exactly one
  defect - so "just follow the reference" would have shipped one of the two into
  every new implementation. Each divergent case carries a `skip` for the engine
  that fails it, naming the defect and the fix, and those skips print in every
  runner's log until they are gone.

  `0012` also carries a `python` skip, and the reason is the point of the suite:
  the new Python port of `last-word` is a faithful mirror of the PHP reference
  and therefore **inherited the defect** - verified against the table rather
  than assumed. It was deliberately not fixed there alone, because fixing one
  engine breaks part-level parity with the other two, which is the whole
  contract. That is the prediction this suite was written to test, and it
  came true on the first run.

  PHP's own `getimagesizefromstring` was run over the same bytes as a third
  opinion and is what breaks each tie. It is not itself a candidate reference:
  it answers `4x4` for a PNG whose first chunk is not IHDR (`0005`) and `0x9`
  for a zero-width one (`0006`), where both hand-rolled sniffers correctly
  refuse.

  GIF, WebP, BMP, TIFF and ICO are deliberately **not** in the contract, with a
  case (`0014`) pinning the refusal. `getimagesizefromstring` knows all of them
  and both hand-rolled sniffers know none; widening the contract is a decision
  for the pair owners, not something a fixture should smuggle in.

  Seven discrimination tests, each asserting the **exact** set of ids its mutant
  fails, plus a faithful control - without which a table no implementation can
  pass would look maximally discriminating. The mutants run as `rust`, a
  language with no `skip` entries, because running them as `node` or `php` would
  silently drop the very case that catches each one.

### Fixed

- **`VERSION` and `package.json` are now asserted to agree.** The test named
  `reports the suite collection's own version` carried the comment *"If VERSION
  and package.json ever disagree, the pin a consumer states in its README means
  nothing"* — and then asserted only that the string looked like a semver
  triple. The invariant it named was checked by nobody.

  That is the same mechanism this repository documents elsewhere: two files
  holding one number with nothing comparing them. It is what left every package
  in the documents family misreporting its own version at runtime — three PHP
  constants stale against their own CHANGELOGs, three Node constants stale
  against their own `package.json`s. Verified the new assertion fails against a
  drifted `VERSION` before keeping it.

- `shared/image-header` added to the suite-discovery assertion, so a suite that
  vanished would fail rather than simply stop being covered.

## [0.2.0] - 2026-08-11

### Added

- **`shared/expr` - `{{ }}` expression resolution for fancy-flow node config.**
  20 rows covering dot-path resolution, the `$json` / `$input` aliases, the
  whole-string-keeps-its-type rule, interpolation stringifying, and branch
  truthiness.

  This suite exists because of what conformance could NOT catch, which is worth
  recording. `FancyFlow\Nodes\Support\Expr` shipped in PHP with **no TypeScript
  twin at all**. A fixture table compares two implementations - it is
  structurally unable to report a MISSING one. The gap surfaced only when a
  consumer asked for editor autocomplete over the grammar, and the grammar
  turned out to live on exactly one side.

  `truthy` carries the weight: `"0"`, `"false"` and `[]` are all truthy in
  JavaScript and falsy in PHP, and a branch node reading a form value or a JSON
  body hits every one. An implementation forwarding to native truthiness fails
  cases 0013-0015 and nothing else.

## [0.1.0] - 2026-08-10

First release. Fixtures, two loaders, and the CI shape that makes them mean
something.

### Added

- **`suites/shared/satisfies-range`** — 17 cases, the minimal semver range
  matcher. Promoted verbatim from the identical table already carried by
  `fancy-ui-cli`, `fancy-flow` and `fancy-flow-php`. Two rows deliberately
  disagree with standard semver (`1.2.3-beta.1` vs `^1.2`, and `0.0.2` vs
  `^0.0.1`), and are tagged `non-standard` so a fourth implementation reaching
  for a stock semver library fails exactly those rather than discovering the
  difference in production.
- **`suites/shared/decimal`** — 18 cases covering float formatting, numeric
  string coercion, and money rounding. Every formatting case was a live PHP↔JS
  disagreement in shipped packages.
- **`suites/shared/strings`** — 8 cases pinning inline-markdown segmentation
  across CJK, emoji, combining marks and accented Latin. PHP indexes by byte and
  the TypeScript port by UTF-16 code unit; they agree, but **incidentally**, and
  Rust cannot inherit that for free.
- **Two loaders with one API shape** — `src/index.ts` and
  `php/src/Conformance.php`. Both reject a skip with no reason and a duplicate
  case id at load time, both take an explicit root so those guards are testable
  through the real code, and both print every skip by name and reason.
- **`npm run cross-check`** — runs both loaders over the same suites and
  requires identical verdicts case by case. Exits non-zero if zero cases were
  compared, so a run that asserted nothing cannot look like a run that asserted
  everything.
- **Discrimination tests** — deliberately wrong implementations, each required
  to fail the exact set of case ids that exists to catch it, alongside a
  faithful control that must pass everything.
- **Language-neutral tarball** on every GitHub release, holding just the
  fixtures, for a CI job with no npm or Composer.

### Fixed

- **A live PHP↔JS divergence in `fancy-mlm`**, found by writing
  `suites/shared/decimal`. `RewardComputation::amountAsInt()` is `(int) round($v)`
  — half away from zero — and its documented mirror `amountAsInt()` in
  `fancy-mlm-js` is `Math.round(v)`, which is half toward positive infinity.
  They disagree on **every negative half**: PHP pays `-3` where JS pays `-2`,
  and `-0.5` becomes a whole unit on one backend and nothing on the other.

  Reachable through configuration rather than only in theory: `levelFactors` is
  `.map(Number)` straight off host config with no sign validation, so a negative
  factor produces a negative reward and the two backends then pay different
  amounts for the same event.

  **Pinned here as cases `0014`, `0015` and `0016`.** This repository does not
  ship the fix — it ships the failing evidence, which is the point. See
  `fancy-mlm-js`'s own changelog for the correction.

### Notes for consumers

Nothing to upgrade — this is a new package. To adopt it, add the dev dependency,
write a runner (see [`runners/README.md`](./runners/README.md)), and make it a
required CI job. The four rules in the README are not style preferences; each
one is traceable to a suite in this org that reported green while covering
nothing.

[Unreleased]: https://github.com/Particle-Academy/fancy-conformance/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Particle-Academy/fancy-conformance/releases/tag/v0.1.0
