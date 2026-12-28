<?php

declare(strict_types=1);

/**
 * How `suites/sign/stored-chain/` was captured. IT RAN ONCE.
 *
 *   ####################################################################
 *   #  THE STORED FILES ARE NEVER REGENERATED.                         #
 *   #                                                                  #
 *   #  They are rows a RELEASED fancy-sign (v0.7.1) wrote to a real    #
 *   #  database. Every other sign/* suite is re-exported from today's  #
 *   #  code, so it proves today's code agrees with itself. This one    #
 *   #  proves today's code still agrees with the past, and a re-run    #
 *   #  would throw exactly that away.                                  #
 *   #                                                                  #
 *   #  A red stored-chain test means stored signing evidence stopped   #
 *   #  verifying. Fix the code. Never the files.                       #
 *   ####################################################################
 *
 * The script is kept so a reader can see how the rows came to be. It refuses
 * to write where a capture already exists, and it refuses any checkout but the
 * v0.7.1 tag. Envelope ids, link tokens, codes and nonces are random, so a
 * second run would give other bytes in any case.
 *
 * To capture a LATER release, add new files and new rows (0004 on) beside
 * these; do not touch these.
 *
 *     git worktree add --detach <checkout> v0.7.1     # in fancy-sign-php
 *     composer update                                 # in <checkout>
 *     php scripts/capture-stored-sign-chain.php <checkout> <empty output directory>
 *
 * Everything goes through fancy-sign's public surface: `Signing`, resolved from
 * its Laravel provider, on a SQLite FILE, with a frozen clock and a fixed test
 * seal key. The two values that need a host (numeric-looking keys and an
 * integer above 2^53) enter through `StepUpVerifier`, the interface a host
 * implements. No row is written by this script: it signs, closes the
 * connection, and reads the table back with plain PDO.
 */

use Composer\InstalledVersions;
use FancySign\Chain\EventChain;
use FancySign\Data\CanonicalDocument;
use FancySign\Seal\Ed25519;
use FancySign\SignError;
use FancySign\Signing;
use FancySign\StepUp\StepUpVerifier;
use FancySign\Support\Context;
use FancySign\Tests\Support\TestApp;
use FancySign\Verify\Verifier;

const RELEASE = 'v0.7.1';
const COMMIT = '09fa38dc618d122e99307aae4b80129d8458f4ca';
const SUITE = 'sign/stored-chain';
const SINCE = '0.66.0';

/** 2^53 + 1: a PHP integer that a double cannot hold. */
const BIG = 9007199254740993;

function stop(string $why): never
{
    fwrite(STDERR, "capture-stored-sign-chain: {$why}\n");
    exit(1);
}

[$checkout, $out] = [$argv[1] ?? '', $argv[2] ?? ''];
if ($checkout === '' || $out === '') {
    stop('usage: php capture-stored-sign-chain.php <checkout of fancy-sign v0.7.1> <empty output directory>');
}
if (file_exists("{$out}/cases.json") || (is_dir("{$out}/fixtures") && count(scandir("{$out}/fixtures") ?: []) > 2)) {
    stop("{$out} already holds a capture. The stored files are never regenerated.");
}
$git = function (string $args) use ($checkout): string {
    exec('git -C '.escapeshellarg($checkout).' '.$args, $lines, $code);

    return $code === 0 ? trim(implode("\n", $lines)) : stop("git {$args} failed in {$checkout}");
};
if ($git('rev-parse HEAD') !== COMMIT) {
    stop('the checkout is not '.RELEASE.' ('.COMMIT.').');
}
if ($git('status --porcelain --untracked-files=no') !== '') {
    stop('the checkout has local changes; the capture must come from the released code.');
}

require $checkout.'/vendor/autoload.php';

/** The fixed seal key TestApp asks for: a published test seed, never a real key. */
function fsKeys(): array
{
    $pair = sodium_crypto_sign_seed_keypair(str_repeat("\x07", 32));
    $public = base64_encode(sodium_crypto_sign_publickey($pair));

    return ['secret' => base64_encode(sodium_crypto_sign_secretkey($pair)), 'public' => $public, 'key_id' => Ed25519::keyId($public)];
}

/** What a host's passkey check returns. The evidence is hashed into signer.signed as `step_up`. */
final class HostStepUp implements StepUpVerifier
{
    /** @param array<array-key, string|int|bool> $evidence */
    public function __construct(private readonly array $evidence) {}

    public function verify(string $envelopeId, string $signerId, string $asSentSha256, array $assertion): ?array
    {
        return $this->evidence;
    }
}

/** ASCII-only JSON, so no editor, terminal or checkout can touch U+2028 or a CJK character. */
function ascii(mixed $value, int $flags = 0): string
{
    return json_encode($value, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR | $flags);
}

/**
 * One signing on its own SQLite file.
 *
 * @param  array<array-key, string|int|bool>|null  $evidence  what the host's step-up returns; null binds none
 * @param  callable(Signing, callable(): void): string  $ceremony  signs, and returns the envelope id
 * @return array{rows: list<array<string, mixed>>, signing: Signing, id: string}
 */
function signOnSqlite(string $name, ?array $evidence, callable $ceremony): array
{
    $db = sys_get_temp_dir().'/stored-sign-chain-'.$name.'-'.bin2hex(random_bytes(4)).'.sqlite';
    touch($db);
    $app = TestApp::boot(['database.connections.sqlite.database' => $db]);
    if ($evidence !== null) {
        $app->instance(StepUpVerifier::class, new HostStepUp($evidence));
    }
    $signing = $app->make(Signing::class);
    $id = $ceremony($signing, fn () => TestApp::$clock->advance(7));

    // The stored rows, read by a second connection that knows nothing of fancy-sign.
    $pdo = new PDO('sqlite:'.$db, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    if ($pdo->query('select count(*) from fancy_sign_events')->fetchColumn() !== $pdo->query('select count(*) from fancy_sign_events where typeof(data) = \'text\'')->fetchColumn()) {
        stop('data is not stored as text');
    }
    $rows = $pdo->query('select * from fancy_sign_events order by seq')->fetchAll(PDO::FETCH_ASSOC);

    return ['rows' => $rows, 'signing' => $signing, 'id' => $id];
}

/** A signer's inbox. */
function inbox(string $email, ?string $purpose = null): string
{
    return $purpose === null ? TestApp::$mailer->token($email) : TestApp::$mailer->code($email, $purpose);
}

/** View code, consent, document. Returns [token, session]. */
function open(Signing $s, callable $tick, string $email, Context $ctx): array
{
    $token = inbox($email);
    $tick();
    $s->requestCode($token, 'view', $ctx);
    $tick();
    $session = $s->verifyCode($token, 'view', inbox($email, 'view'), $ctx)['session'];
    $tick();
    $s->consent($token, $session, $s->config()->consentVersion(), $ctx);
    $tick();
    $s->document($token, $session, $ctx);
    $tick();

    return [$token, $session];
}

function sign(Signing $s, callable $tick, string $email, string $token, string $session, Context $ctx, array $extra = []): void
{
    $s->requestCode($token, 'accept', $ctx, $session);
    $tick();
    $s->sign($token, $session, $extra + [
        'fields' => array_fill_keys(array_column($s->signerView($token, $session)['fields'], 'id'), true),
        'mark' => ['kind' => 'typed', 'text' => 'Signed'],
        'adoption' => $s->config()->adoptionText(),
        'code' => inbox($email, 'accept'),
    ], $ctx);
    $tick();
}

// ---- 0001: a pdf envelope, two signers

$pdf = signOnSqlite('pdf', [
    // Keys that look like numbers. Stored in this order; hashed in byte order, where "10" comes before "2" and "9".
    '9' => 'nine', '10' => 'ten', '2' => 'two', '010' => 'leading zero',
    // UTF-8 byte order and UTF-16 order disagree about these two.
    "\u{1F511}" => 'astral key', "\u{FF61}" => 'BMP key above the surrogates',
    'verified' => true, 'path' => 'a/b\\c "quoted"',
], function (Signing $s, callable $tick): string {
    $env = $s->create([
        'title' => "Angebot f\u{FC}r Zo\u{EB} / \u{898B}\u{7A4D}\u{66F8} Q-1001",
        'document' => ['title' => 'Quote Q-1001', 'blocks' => [
            ['type' => 'heading', 'level' => 1, 'runs' => [['text' => 'Quote Q-1001']]],
            ['type' => 'paragraph', 'runs' => [['text' => 'Three widgets at 10.00 each.']]],
            ['type' => 'signatureField', 'id' => 'accept-sig', 'signer' => 'alice'],
        ]],
        'signers' => [
            ['id' => 'alice', 'name' => 'Alice Example', 'email' => 'alice@example.com'],
            ['id' => 'bob', 'name' => 'Bob Example', 'email' => 'bob@example.com'],
        ],
        'settings' => ['step_up' => 'passkey'],
    ], 'user:1');
    $tick();
    $s->send($env['id'], 'user:1');

    $alice = new Context('192.0.2.10', 'Mozilla/5.0 (fixture; example.com)');
    [$token, $session] = open($s, $tick, 'alice@example.com', $alice);
    $s->pageViewed($token, $session, 1, 1500, $alice);
    $tick();
    $s->requestChanges($token, $session, "\u{C5}ndra rad 2 / \u{6570}\u{91CF}\u{3092} \u{0434}\u{0432}\u{0430}\u{2028}next line \u{1F642}\nand \"quotes\" and a \\", $alice);
    $tick();
    $s->requestCode($token, 'accept', $alice, $session);
    try {
        $s->sign($token, $session, ['fields' => ['accept-sig' => true, 'final-signature-alice' => true, 'final-date-alice' => true],
            'mark' => ['kind' => 'typed', 'text' => 'Signed'], 'adoption' => $s->config()->adoptionText(), 'passkey' => ['a' => 'b'], 'code' => 'wrong'], $alice);
        stop('a wrong code was accepted');
    } catch (SignError) {
        // otp.failed is on the chain now.
    }
    $tick();
    sign($s, $tick, 'alice@example.com', $token, $session, $alice, ['passkey' => ['a' => 'b']]);

    // A host that observes no IP and no user agent (a queue, a test, a privacy setting).
    $bob = Context::none();
    [$token, $session] = open($s, $tick, 'bob@example.com', $bob);
    sign($s, $tick, 'bob@example.com', $token, $session, $bob, ['passkey' => ['a' => 'b']]);

    return $env['id'];
});

// ---- 0002 and 0003: data envelopes

$data = "{\"total\":\"30.00\",\"note\":\"Zo\u{EB} \u{6570}\u{91CF}\",\"lines\":[{\"sku\":\"W-1\",\"qty\":3}]}";

$dataMode = function (bool $stepUp) use ($data): callable {
    return function (Signing $s, callable $tick) use ($data, $stepUp): string {
        $sha = hash('sha256', CanonicalDocument::canonical($data, 64));
        $env = $s->create([
            'title' => $stepUp ? 'Quote Q-1003' : "Quote Q-1002 \u{2028} \u{0437}\u{0430}\u{043A}\u{0430}\u{0437}",
            'settings' => ['mode' => 'data'] + ($stepUp ? ['step_up' => 'passkey'] : []),
            'signers' => [['id' => 'alice', 'name' => "\u{898B}\u{672C} Example", 'email' => 'alice@example.com']],
            'data' => $data, 'data_sha256' => $sha,
            'fields' => [['id' => 'alice-sig', 'signer' => 'alice', 'kind' => 'signature', 'anchor' => ['pointer' => '/lines'], 'label' => 'Buyer']],
        ], 'user:1');
        $tick();
        $s->send($env['id'], 'user:1');
        $tick();
        $s->invite($env['id'], 'alice', 'user:1');
        $ctx = new Context('192.0.2.77', 'Mozilla/5.0 (fixture)');
        [$token, $session] = open($s, $tick, 'alice@example.com', $ctx);
        $s->documentRendered($token, $session, ['data_sha256' => $sha, 'renderer' => "quote-v7 @ example.com/2026.12 \u{2028} \u{8868}\u{793A}", 'pages' => 2], $ctx);
        $tick();
        $s->pageViewed($token, $session, 2, 0, $ctx);
        $tick();
        sign($s, $tick, 'alice@example.com', $token, $session, $ctx, ['data_sha256' => $sha] + ($stepUp ? ['passkey' => ['a' => 'b']] : []));
        // The hash of a final PDF the host made: any bytes will do, the package never reads them.
        $s->attachFinal($env['id'], hash('sha256', 'the host\'s own final PDF'), 24, 'user:1');

        return $env['id'];
    };
};
$plain = signOnSqlite('data', null, $dataMode(false));
$big = signOnSqlite('bigint', ['sign_count' => BIG], $dataMode(true));

// ---- what the release itself says about them, and the files

$keys = fsKeys();
$public = [$keys['key_id'] => $keys['public']];
$verifier = new Verifier($public);
$files = [];
$ref = function (string $name, string $bytes) use (&$files): array {
    $files[$name] = str_ends_with($name, '.gz') ? (string) gzencode($bytes, 9) : $bytes;

    return ['file' => "fixtures/{$name}", 'sha256' => hash('sha256', $bytes)];
};
/** One row per line, `data` still the stored text inside a JSON string. */
$rowsFile = fn (array $rows): string => "[\n".implode(",\n", array_map(ascii(...), $rows))."\n]\n";
$chain = function (array $rows): array {
    $r = EventChain::verify($rows);

    return $r['ok'] ? $r : stop('the release does not verify its own rows: '.ascii($r));
};

$cases = [];
$add = function (string $id, string $title, array $tags, string $notes, array $input, array $capture, array $evidence) use (&$cases, $chain): void {
    if (($evidence['ok'] ?? false) !== true) {
        stop("the release does not verify its own evidence for {$id}: ".ascii($evidence));
    }
    $cases[] = ['id' => $id, 'title' => $title, 'since' => SINCE, 'tags' => $tags, 'fn' => 'verify', 'input' => $input,
        'expected' => ['chain' => $chain($capture['rows']), 'evidence' => $evidence], 'notes' => $notes];
};

$cert = $pdf['signing']->certificate($pdf['id'], 'json');
$final = $pdf['signing']->finalDocument($pdf['id']);
$add('0001-pdf-two-signers', 'a pdf envelope with two signers, a wrong code, a request for changes and a passkey step-up',
    ['stored', 'pdf', 'empty-data', 'numeric-keys', 'non-latin', 'u2028', 'null-ip', 'ip', 'client-event'],
    'Holds empty data (link.opened), number-like and astral keys (signer.signed step_up), non-Latin text and U+2028 (signer.requested_changes), a null IP (every server event, and all of bob), 192.0.2.10 (alice), and a client event (page.viewed).',
    ['mode' => 'pdf', 'public_keys' => $public, 'events' => $ref('0001-events.json', $rowsFile($pdf['rows'])),
        'completion' => $ref('0001-completion.json', ascii($cert['completion'], JSON_PRETTY_PRINT)."\n"), 'document' => $ref('0001-final.pdf.gz', $final)],
    $pdf, $verifier->verify($final, $cert['completion'], $pdf['rows']));

foreach ([['0002', $plain], ['0003', $big]] as [$n, $capture]) {
    $s = $capture['signing'];
    $cert = $s->certificate($capture['id'], 'json');
    $records = array_column($s->signatures($capture['id']), 'record');
    $doc = $s->dataDocument($capture['id']);
    $add(...[
        $n === '0002' ? '0002-data-mode' : '0003-integer-above-2-53',
        $n === '0002' ? 'a data envelope: rendering claim, signature record, sealed completion, attached final'
            : 'a data envelope whose step-up evidence holds the integer 9007199254740993 (2^53 + 1)',
        $n === '0002' ? ['stored', 'data', 'empty-data', 'non-latin', 'u2028', 'null-ip', 'ip', 'client-event'] : ['stored', 'data', 'big-integer'],
        $n === '0002' ? 'The version-2 completion, the per-signature record and the final record are all sealed by the release. U+2028 is in envelope.created and in the client event document.rendered.'
            : 'The release accepted and hashed this integer, so it must keep verifying. In its own row because a runtime that reads JSON numbers as doubles gets 9007199254740992 and a false hash_mismatch: a port needs an integer-preserving parser to pass.',
        ['mode' => 'data', 'public_keys' => $public, 'events' => $ref("{$n}-events.json", $rowsFile($capture['rows'])),
            'completion' => $ref("{$n}-completion.json", ascii($cert['completion'], JSON_PRETTY_PRINT)."\n"),
            'document' => $ref("{$n}-data.json", $doc),
            'signatures' => $ref("{$n}-signatures.json", ascii($records, JSON_PRETTY_PRINT)."\n"),
            'final' => $ref("{$n}-final.json", ascii($cert['final'], JSON_PRETTY_PRINT)."\n")],
        $capture, $verifier->verifyData($doc, $cert['completion'], $capture['rows'], $records, null, $cert['final']),
    ]);
}

$versions = [];
foreach (['particle-academy/fine-print', 'laravel/framework'] as $p) {
    $versions[$p] = InstalledVersions::getPrettyVersion($p);
}
$provenance = $ref('provenance.json', ascii([
    'package' => 'particle-academy/fancy-sign', 'release' => RELEASE, 'commit' => COMMIT, 'captured_on' => gmdate('Y-m-d'),
    'php' => PHP_VERSION, 'database' => 'SQLite '.(new PDO('sqlite::memory:'))->query('select sqlite_version()')->fetchColumn(), 'with' => $versions,
    'script' => 'scripts/capture-stored-sign-chain.php', 'regenerate' => 'never',
], JSON_PRETTY_PRINT)."\n");
foreach ($cases as &$case) {
    $case['artifacts'] = ['provenance' => $provenance];
}
unset($case);

if (! is_dir("{$out}/fixtures")) {
    mkdir("{$out}/fixtures", 0777, true);
}
foreach ($files as $name => $bytes) {
    file_put_contents("{$out}/fixtures/{$name}", $bytes);
}
file_put_contents("{$out}/cases.json", json_encode(['$schema' => '../../../schema/case-table.schema.json', 'suite' => SUITE, 'cases' => $cases],
    JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR)."\n");
foreach ($cases as $case) {
    echo $case['id'], '  rows ', $case['expected']['chain']['checked'], '  head ', $case['expected']['chain']['head'], "\n";
}
