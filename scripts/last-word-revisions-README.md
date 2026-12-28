# LastWord revision contract runners

The eighteen `last-word/revisions` rows have hand-written expectations. They
test actual runtimes, not a duplicate Word parser. Every adapter checks the
complete row inventory and the caller's expected fixture version before it
prints the common loader summary. Missing tools or rows fail; there are no
skips or model calls.

From a source checkout with this repository's existing dev tools installed:

```sh
node --import tsx scripts/last-word-revisions-node.mjs /path/to/last-word-js 0.72.0
php scripts/last-word-revisions-php.php /path/to/last-word 0.72.0
python scripts/last-word-revisions-python.py /path/to/last-word-py 0.72.0
```

Use the fixture version pinned by the consumer, not an unpinned checkout. These
development commands use the collection's current `0.72.0` version; the new
rows are unreleased and declare `since: 0.73.0`. No version file is bumped here.

The JavaScript source runs through the existing `tsx` dev tool. These packages
have no runtime dependencies, so the adapters need no consumer npm/Composer/pip
install and do not change the implementations. Inputs and golden values remain
in the shared suite. The runtime-root argument is mandatory; a missing checkout
never becomes a successful skip.

The combined check requires five paths in this order:

```sh
node scripts/check-last-word-revisions.mjs php-current js-current py-current js-old py-old
```

`CONFORMANCE_PHP` and `CONFORMANCE_PYTHON` can name real executables. The checker
requires exit 0 and 18 passes from each current runtime. The old JS `a7b60cf`
and Python `52b2271` must each exit 1, fail precisely rows 0001 and 0003–0013,
and pass all six controls. A crash or a different failed set is a failure of
the check, not accepted regression evidence. CI pins the five source commits.
`LAST_WORD_REPORT_DIR`, when set, receives the complete JSON receipt.

`summary` parses only the actual public summary lines. It does not recompute a
correct answer from the input, and preserves a wrong count so the golden catches
it. `readMarkers` observes all bookmarked objects, including unsupported
regions, so it cannot hide a leak by filtering the region away. It also reads
the public one-line band's left/center/right strings as visible text. Object
keys are visited sorted; arrays retain their order.

`scripts/build-last-word-revisions-fixtures.py` creates deterministic DOCX ZIPs
from the authored `fixtures/source.json` XML, without importing any LastWord
implementation. It never writes expected values or the case table, and refuses
to overwrite different existing bytes. File-reference hashes pin those bytes.
