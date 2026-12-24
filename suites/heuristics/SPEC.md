# Heuristics contract tables

These goldens were authored from the PHP and JS READMEs and the PHP 0.6
changelog, with the reviewed CORS and heatmap corrections of 2026-12-24.
They were decided before running either reference. The PHP server and JS
collector are complementary implementations, not two servers.

| Suite | PHP server | JS collector | Planned Python server |
|---|---|---|---|
| wire | applies | explicitly inapplicable | applies |
| cors | applies | explicitly inapplicable | applies |
| heatmap | applies | explicitly inapplicable | applies |
| sessions | applies | explicitly inapplicable | applies |
| collector | explicitly inapplicable | applies | explicitly inapplicable |

Every inapplicable row has a language-keyed `skip` reason. A reference runner
must list these rows and reasons as well as passes and failures; a missing
toolchain is a failure. Python is not an existing implementation. Its future
runner must use the shipped loader, not a private copy.

## Wire scenarios

Each case starts with empty storage and the given UTC epoch-millisecond clock.
Apply `limits` and additional registered `names`, then send each `batches`
entry through **public** ingestion, with timestamp-skew enforcement enabled.

The 202 projection contains every result key: status, ok, replayed, accepted,
rejected and ordered errors. `invalid_path` and `unknown_name` are documented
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

Pixel HMAC, retention/pruning, pixel verification, complete UA classification,
GA report variants and concurrent database locking are not covered here.
No fixture authoring or reference check makes a paid/model call. Passing JS
producer cases never claims that JS implements server ingestion or reports.
