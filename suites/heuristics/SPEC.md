# Heuristics contract tables

These goldens were authored from the PHP and JS READMEs and the PHP 0.6
changelog, with the reviewed CORS and heatmap corrections of 2026-12-24.
They were decided before running either reference. The PHP and Python servers
consume the server contracts; the JS package is their browser collector.
The appended 0.68 rows follow the four reviewed identity, pixel privacy,
retention-count and public pixel timestamp rulings of 2026-12-24. Every
released 0.67 row remains unchanged, except wire row 0005: since 0.69.0 the
UUID and the long hex part of its stored paths are `:token`.

| Suite | PHP server | JS collector | Python server |
|---|---|---|---|
| wire | applies | explicitly inapplicable | applies |
| cors | applies | explicitly inapplicable | applies |
| heatmap | applies | explicitly inapplicable | applies |
| sessions | applies | explicitly inapplicable | applies |
| pixel | applies | explicitly inapplicable | applies |
| prune | applies | explicitly inapplicable | applies |
| collector | explicitly inapplicable | applies | explicitly inapplicable |
| paths | applies | applies | applies |

Every inapplicable row has a language-keyed `skip` reason. A reference runner
must list these rows and reasons as well as passes and failures; a missing
toolchain is a failure. Each runner must use the shipped loader, not a private
copy. Python runs all 161 server rows (74 other rows plus 87 address rows) on
both MemoryStore and SQLiteStore;
the 17 producer rows are explicitly inapplicable to both server stores.

## Wire scenarios

Each case starts with empty storage and the given UTC epoch-millisecond clock.
Apply `limits` and additional registered `names`, then send each `batches`
entry through **public** ingestion, with timestamp-skew enforcement enabled.
For PHP this is `HeuristicsManager::ingest(..., public: true)`, the symbol
declared in the wire manifest. Host framework middleware can trim strings
before ingestion; that behavior is outside the exact-identity contract.
In particular, do not disable Laravel middleware or skip the identity row
to make an HTTP adapter pass it.

The 202 projection contains every result key: status, ok, replayed, accepted,
rejected and ordered errors. `invalid_path`, `unknown_name` and
`invalid_event_id` are documented
code spellings and compare literally. Other codes must be nonempty strings,
and are projected as `<nonempty-code>`; this table does not invent a public
catalog of undocumented error names. Original event indexes must survive.
422 compares status and sorted validation field names, not framework prose.
`leaked` is true if any response contains one of the case's `secrets` sentinels.

Stored events compare in insertion order, projected to the exact fields in
`expected.events`: site/session/event identity, schema version, taxonomy,
actor, pathname, UTC millisecond timestamp, route, title, structured target,
props, metadata and the two legacy target/label fields. Absent fields are null.
Numbers compare by value. Do not derive this projection from `expected`.

The default bounds are 500 events, 128-character keys, 255-character paths,
120-character legacy labels, 16 metadata keys, 2048 encoded metadata bytes,
absolute coordinates up to 100000, scroll 0..100, dwell 0..3600000 ms,
one day future skew and 30 days past skew. Per-case overrides are explicit.
Only flat scalar/null metadata and props are allowed. Paths drop both query
and fragment. Agent actions are never click-kind rows. A legacy label becomes
`props.legacy_label`, never a structured target name.

An absent, null or empty-string event identity is stored as null without
deduplication. Other identities must be strings of at most `max_key_length`
Unicode code points, including under a smaller configured bound. Preserve
whitespace, case and Unicode normalization exactly. A non-string or overlong
identity rejects only its original event index as `invalid_event_id`; never
truncate it or mistake two shared prefixes for a duplicate. Overlong site,
session or batch keys still refuse the whole envelope with 422.

## Address privacy

Sites put one-time secrets in the path itself, such as `/reset-password/{code}`.
`paths` rows give one address and the exact text that may be sent or stored. A
`path` input has no query or fragment; a `url` input is a referrer. Use the
package's default options. The collector applies the rule before sending and a
server before storing, so an older collector cannot store a secret either.

Split the path on `/`. Undo percent-encoding of ASCII bytes, at most three
layers, and read any encoded byte above ASCII as `-`. If the decoded part now
holds a slash, judge each piece, and replace the whole original part when any
piece is secret. A replaced part becomes `:token`; every other part keeps its
original spelling. Empty parts stay. Judge a piece in this order:

1. An exact placeholder (`:id`, `{id}`, `[id]`, names up to 32 characters) stays.
2. A word that announces a secret stays, and every later piece is then secret.
   Ignore case, `-`, `_` and a trailing two-to-five-letter extension. The default
   words are listed below.
3. After such a word, only `create`, `done`, `edit`, `email`, `expired`, `new`,
   `sent` and `success` stay.
4. Otherwise a piece is secret when it holds `@` or a UUID; when one unbroken
   run of at least 16 ASCII letters and digits has both; or when its runs
   total at least 12 characters and at least a quarter of the neighbouring pairs
   change kind between upper case, lower case and digit. A capital followed by a
   lower-case letter is not a change.

The default words: `accept`, `accept-invitation`, `accept-invite`,
`account-recovery`, `activate`, `activation`, `change-password`, `claim`,
`confirm`, `confirm-email`, `confirmation`, `create-password`,
`email-confirmation`, `email-verification`, `forgot-password`, `invitation`,
`invitations`, `invite`, `invites`, `join`, `login-link`, `magic`,
`magic-link`, `new-password`, `opt-out`, `otp`, `password`, `password-reset`,
`password-reset-confirm`, `passwordless`, `recover`, `recovery`, `reset`,
`reset-password`, `secret`, `secrets`, `set-password`, `share`, `shared`,
`sign-in-link`, `signed`, `token`, `tokens`, `unsubscribe`, `verification`,
`verify`, `verify-email`.

A referrer loses its query, fragment and user name first; scheme and host keep
their spelling. Applying the rule twice changes nothing more.

Known limit: a code made only of lower-case letters, or shorter than 12
characters, looks like an ordinary name unless a telling word comes before it.
Decoding stops after three layers; deeper encodings are outside this rule, as
row 0058 shows. Hosts must not treat this bounded heuristic as a guarantee that
every possible secret has been removed.

Wire and pixel rows apply the same rule to the stored path. A pattern derived
from a path first turns ids into `:id`, then follows the rule.

## CORS scenarios

Invoke the CORS middleware with the declared method, Origin, allow-list and
downstream response status/Vary. OPTIONS short-circuits with 204. Allowed
origins, including under wildcard configuration, are reflected exactly once
with credentials true. Absent, empty, literal-star or denied request origins
receive no Access-Control grant. Origin-dependent responses vary by Origin;
existing Vary tokens survive. Sort only the Vary set.

The 422 and 429 rows exercise headers on downstream error responses. These
rows do not claim to test route caching, real throttling, or browser delivery;
those remain native package integration checks.

## Heatmap scenarios

Seed the declared raw event rows, then aggregate by site/path and optional
inclusive timestamp range. Only pointer/click rows with both coordinates and
positive viewport dimensions count. Divide each sample by its **own** viewport,
clamp into [0,1), and floor into a grid of at least one cell. Return sparse
cells sorted by `(y,x)`. Weight is **round(count / max, 4)**, so one sample
beside a three-sample busiest cell weighs **0.3333**, not 0.1 or 0.25.

## Session scenarios

Use public ingestion with the case's fixed clock. Project all session rows to
the declared fields, sorted by `(siteKey,sessionId)`, and count raw stored
events. Times are UTC epoch milliseconds; no timezone serialization is ignored.
`1717000000000` is `2024-05-29T16:26:40Z`.

Order a batch by timestamp, not array position. An earlier late batch moves
the landing/start backward and never replaces a later exit/actor. Count only
accepted events, accumulate pageviews and events, and keep first-seen context.
Duration is last minus start. Bounce means at most one pageview and at most
one other event. Null session ids and rejected-only batches create no rollup.
These sequential rows do not prove concurrent SQL row-lock correctness.

## Pixel scenarios

Start with an empty store and the fixed clock. A `public` operation goes
through the pixel HTTP endpoint; `trusted` calls the server's ping API for
imports. Project a successful result to `{status:202,ok:true}` only after
checking that its generated id is a positive integer. Project 422 to its
sorted validation field names. Framework-specific error-body formatting is
outside that projection; Python's ASGI app reports `fields`, while Laravel
reports `errors`.

Compare stored pings in insertion order: site key, style, mode, visibility,
pathname and UTC millisecond timestamp. Strip query and fragment before
measuring the pathname; an empty result is `/`. The default pathname bound
is 255 Unicode code points, and a configured bound is inclusive. A long
query attached to a valid pathname is not a long stored pathname.

An omitted public timestamp uses the fixed clock. Public timestamps use the
event skew limits: one day future and 30 days past by default, with inclusive
boundaries and per-case overrides expressed in seconds. Values outside the
window, including a huge finite number, refuse with 422 on `ts` and write
nothing. Trusted imports may supply a historical timestamp outside that
public window. These rows do not claim that arbitrary numeric magnitudes
are valid trusted timestamps.

## Prune scenarios

Seed only the declared rows and ages relative to the fixed clock. Use the
default retention windows unless a case overrides them: events 90 days,
pointer samples 14, pings 90, sessions 395 and ingest receipts 7. Snapshot
the declared identities in sorted order before and after each operation.

The `pointer` bucket counts eligible pointer rows first. The `events` bucket
counts rows older than the event cutoff that were not already counted in
`pointer`. This includes a pointer that has not reached its longer pointer
window but has reached the event window. Never count a row twice or clamp
one configured window to the other. A row exactly on a cutoff is retained.

Dry-run counts and deletion counts must match, dry run must change nothing,
and the remaining identities must match the declared rows. A second prune
returns zero in every bucket. Pings, sessions and receipts have their own
cutoffs and counts. The cases cover both pointer/event window orders, equal
windows, fresh data and entirely old data.

## Collector scenarios

Run builders and EventBuffer from the actual JS package, not a server model.
Builders compare their whole JSON result. A generated identity must be a
nonempty string before replacing it with `<generated-id>`.

For buffer rows create a buffer with site-a/session-a, endpoint
`https://ingest.example/heuristics/`, context `{lang:"en"}`, the fixed `now`,
and a send callback returning the declared `sendResults` in order. Add and
flush each event. Record every attempted URL and parsed body. Assert retries
have identical serialized bytes before projecting generated batch ids in
first-seen order as `<batch-N>`. Different fresh batches must have different
ids; retries must retain theirs.

Browser rows run at `/fixture`, with a fixed clock, document title `Fixture`
unless overridden, and a button whose accessible name is `buttonName` when
given. Disable dwell, scroll, pointer, agent tracking and SPA navigation;
enable click only for the click row. Apply the ordered lifecycle actions.
Intercept the real transport after serialization and compare the ordered
event projection shown in the row. Assert every batch/event id is nonempty
and every fresh event id unique. The missing-consent development warning is
expected; errors and other warnings are not.

The browser's storage-generated session identity, viewport/context and click
coordinates are outside this projection. Titles and activated-control names
are compared, not silently trimmed by the runner. No form value is a label.

## Explicit limits of this first suite

Pixel HMAC, pixel verification, complete UA classification, GA report variants
and concurrent database locking are not covered here. Native server tests
cover HMAC and concurrent transactions separately; these rows do not claim it.
No fixture authoring or reference check makes a paid/model call. Passing JS
producer cases never claims that JS implements server ingestion or reports.
