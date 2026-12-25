<?php

declare(strict_types=1);

/**
 * Append-only capture of hash inputs absent from sign/stored-chain.
 * Run against an unchanged released v0.7.1 checkout, never the current source.
 *
 * php scripts/capture-stored-sign-inputs.php <released checkout> <empty output directory>
 *
 * A real public-API signing writes its events and normalized state to a private
 * SQLite file. A second PDO connection reads the stored text. No event or
 * sealed record is constructed by this script. Existing captures are refused.
 * The fixed seed below is published test material, not a production key.
 */

use Composer\InstalledVersions;
use FancySign\Chain\EventChain;
use FancySign\Data\CanonicalDocument;
use FancySign\Seal\Ed25519;
use FancySign\Signing;
use FancySign\StepUp\StepUpVerifier;
use FancySign\Support\CanonicalJson;
use FancySign\Support\Context;
use FancySign\Tests\Support\TestApp;
use FancySign\Verify\Verifier;
use Illuminate\Support\Facades\DB;

const RELEASE = 'v0.7.1';
const COMMIT = '09fa38dc618d122e99307aae4b80129d8458f4ca';
const SUITE = 'sign/stored-inputs';

function stop(string $why): never
{
    throw new RuntimeException('capture-stored-sign-inputs: '.$why);
}

[$checkout, $out] = [$argv[1] ?? '', $argv[2] ?? ''];
if ($checkout === '' || $out === '') {
    stop('expected a released checkout and an empty output directory');
}
if (is_dir($out) && array_diff(scandir($out) ?: [], ['.', '..', 'manifest.json']) !== []) {
    stop('the output is not empty; captured bytes are never regenerated');
}
$git = function (array $args) use ($checkout): string {
    $pipes = [];
    $process = proc_open(['git', '-C', $checkout, ...$args], [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
    if (! is_resource($process)) {
        stop('cannot inspect the released checkout');
    }
    $text = stream_get_contents($pipes[1]);
    $error = stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    if (proc_close($process) !== 0) {
        stop('git inspection failed: '.$error);
    }

    return trim($text);
};
if ($git(['rev-parse', 'HEAD']) !== COMMIT || $git(['status', '--porcelain', '--untracked-files=no']) !== '') {
    stop('the input must be the unchanged released v0.7.1 checkout');
}
require $checkout.'/vendor/autoload.php';

function fsKeys(): array
{
    $pair = sodium_crypto_sign_seed_keypair(str_repeat("\x07", 32));
    $public = base64_encode(sodium_crypto_sign_publickey($pair));

    return ['secret' => base64_encode(sodium_crypto_sign_secretkey($pair)), 'public' => $public, 'key_id' => Ed25519::keyId($public)];
}

final class StoredInputStepUp implements StepUpVerifier
{
    public function verify(string $envelopeId, string $signerId, string $asSentSha256, array $assertion): ?array
    {
        return ['9' => 'nine', '10' => 'ten', '2' => 'two', '010' => 'leading zero',
            "\u{1F511}" => 'astral key', "\u{FF61}" => 'BMP key', 'verified' => true,
            'sign_count' => 9007199254740993, 'path' => "a/b\\c\u{2028}next"];
    }
}

function ascii(mixed $value, int $flags = JSON_PRETTY_PRINT): string
{
    return json_encode($value, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR | $flags)."\n";
}

$database = tempnam(sys_get_temp_dir(), 'stored-sign-inputs-');
if ($database === false) {
    stop('cannot create the private SQLite file');
}
$app = TestApp::boot(['database.connections.sqlite.database' => $database]);
$app->instance(StepUpVerifier::class, new StoredInputStepUp);
$s = $app->make(Signing::class);
$tick = fn () => TestApp::$clock->advance(7);
$data = '{"lines":[{"sku":"W-1","qty":3}],"total":"30.00"}';
$sha = hash('sha256', CanonicalDocument::canonical($data, 64));
$env = $s->create([
    'title' => "Stored hash inputs / Zo\u{EB} \u{898B}\u{672C}",
    'settings' => ['mode' => 'data', 'step_up' => 'passkey'],
    'signers' => [['id' => 'alice', 'name' => "Zo\u{EB} Example", 'email' => 'alice@example.com']],
    'data' => $data, 'data_sha256' => $sha,
    'fields' => [
        ['id' => 'alice-sig', 'signer' => 'alice', 'kind' => 'signature', 'anchor' => ['pointer' => '/lines'], 'label' => "  Buyer \u{2028} \u{1F642}  "],
        ['id' => 'alice-confirm', 'signer' => 'alice', 'kind' => 'initials', 'anchor' => ['pointer' => '/total'], 'label' => null],
    ],
], 'user:1');
$id = $env['id'];
$tick();
$s->send($id, 'user:1');
$tick();
$s->invite($id, 'alice', 'user:1');
$token = TestApp::$mailer->token('alice@example.com');
$ctx = new Context('192.0.2.77', 'Mozilla/5.0 (stored input fixture)');
$tick();
$s->requestCode($token, 'view', $ctx);
$tick();
$session = $s->verifyCode($token, 'view', TestApp::$mailer->code('alice@example.com', 'view'), $ctx)['session'];
$tick();
$s->consent($token, $session, $s->config()->consentVersion(), $ctx);
$tick();
$s->document($token, $session, $ctx);
$tick();
$s->documentRendered($token, $session, ['data_sha256' => $sha, 'renderer' => 'stored-input-fixture', 'pages' => 2], $ctx);
$tick();
$s->requestCode($token, 'accept', $ctx, $session);
$tick();
$s->sign($token, $session, [
    'fields' => array_fill_keys(array_column($s->signerView($token, $session)['fields'], 'id'), true),
    'mark' => ['kind' => 'typed', 'text' => "  Zo\u{EB} / \u{898B}\u{672C}\u{2028}\u{1F642}  "],
    'adoption' => $s->config()->adoptionText(), 'code' => TestApp::$mailer->code('alice@example.com', 'accept'),
    'passkey' => ['test' => true], 'data_sha256' => $sha,
], $ctx);
$tick();
$s->attachFinal($id, hash('sha256', 'a host-produced final PDF'), 25, 'user:1');

$cert = $s->certificate($id, 'json');
$records = array_column($s->signatures($id), 'record');
$document = $s->dataDocument($id);
DB::disconnect('sqlite');
$pdo = new PDO('sqlite:'.$database, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$rows = $pdo->query('select * from fancy_sign_events order by seq')->fetchAll(PDO::FETCH_ASSOC);
foreach ($rows as $row) {
    if (! is_string($row['data'])) {
        stop('event data was not read back as text');
    }
}
$query = $pdo->prepare('select data from fancy_sign_envelopes where id = ?');
$query->execute([$id]);
$stored = json_decode($query->fetchColumn(), true, 64, JSON_THROW_ON_ERROR);
$mark = $stored['signers'][0]['mark'];
$fields = array_map(fn (array $f) => ['id' => $f['id'], 'signer_id' => $f['signer_id'],
    'kind' => $f['kind'], 'required' => $f['required'], 'label' => $f['label'], 'anchor' => $f['anchor']], $stored['fields']);
$stepUp = null;
foreach ($rows as $row) {
    if ($row['type'] === 'signer.signed') {
        $stepUp = json_decode($row['data'], false, 64, JSON_THROW_ON_ERROR)->step_up;
    }
}
if ($stepUp === null) {
    stop('the real signing did not store step-up evidence');
}
$chain = EventChain::verify($rows);
$keys = fsKeys();
$public = [$keys['key_id'] => $keys['public']];
$evidence = (new Verifier($public))->verifyData($document, $cert['completion'], $rows, $records, null, $cert['final']);
if (! $chain['ok'] || ! $evidence['ok']) {
    stop('the released code did not verify the captured ceremony');
}

$files = [];
$ref = function (string $name, string $bytes) use (&$files): array {
    $files[$name] = $bytes;

    return ['file' => 'fixtures/'.$name, 'sha256' => hash('sha256', $bytes)];
};
$common = ['mode' => 'data', 'public_keys' => $public,
    'events' => $ref('events.json', ascii($rows)), 'document' => $ref('document.json', $document),
    'completion' => $ref('completion.json', ascii($cert['completion'])),
    'signatures' => $ref('signatures.json', ascii($records)), 'final' => $ref('final.json', ascii($cert['final']))];
$provenance = $ref('provenance.json', ascii([
    'package' => 'particle-academy/fancy-sign', 'release' => RELEASE, 'commit' => COMMIT,
    'captured_at' => gmdate('c'), 'database' => 'sqlite', 'sqlite_version' => $pdo->query('select sqlite_version()')->fetchColumn(),
    'php' => PHP_VERSION, 'with' => [
        'laravel/framework' => InstalledVersions::getPrettyVersion('laravel/framework'),
        'particle-academy/fine-print' => InstalledVersions::getPrettyVersion('particle-academy/fine-print'),
    ],
    'script' => 'scripts/capture-stored-sign-inputs.php', 'regenerate' => 'never',
    'source' => 'Public Signing API; normalized envelope and raw event TEXT read back through a separate PDO connection.',
]));
$cases = [];
foreach ([['0001-normalized-mark', 'mark', 'mark_sha256', $mark],
    ['0002-field-definitions', 'fields', 'fields_sha256', $fields],
    ['0003-step-up', 'step_up', 'step_up_sha256', $stepUp]] as [$caseId, $kind, $field, $input]) {
    $canonical = CanonicalJson::encode($input);
    $digest = $records[0][$field];
    if (hash('sha256', $canonical) !== $digest) {
        stop('stored input does not reproduce its sealed '.$field);
    }
    $cases[] = ['id' => $caseId, 'title' => 'Released normalized '.$kind.' input bound to its sealed digest',
        'since' => '0.69.0', 'tags' => ['stored', 'sqlite', $kind], 'fn' => 'verifyInput',
        'input' => $common + ['kind' => $kind, 'preimage' => $ref($kind.'-input.json', ascii($input)),
            'canonical' => $ref($kind.'-canonical.json', $canonical),
            'binding' => ['record' => 'signatures', 'index' => 0, 'field' => $field]],
        'expected' => ['sha256' => $digest, 'chain' => $chain, 'evidence' => $evidence],
        'artifacts' => ['provenance' => $provenance],
        'notes' => 'Captured once from released v0.7.1. Preserve input shape, canonical UTF-8 bytes and stored digest. Never regenerate.'];
}
mkdir($out.'/fixtures', 0777, true);
foreach ($files as $name => $bytes) {
    if (file_put_contents($out.'/fixtures/'.$name, $bytes) !== strlen($bytes)) {
        stop('cannot persist '.$name);
    }
}
file_put_contents($out.'/cases.json', ascii(['$schema' => '../../../schema/case-table.schema.json', 'suite' => SUITE, 'cases' => $cases]));
$query = null;
$pdo = null;
unlink($database);
echo ascii(['release' => RELEASE, 'chain' => $chain, 'cases' => array_column($cases, 'id')]);
