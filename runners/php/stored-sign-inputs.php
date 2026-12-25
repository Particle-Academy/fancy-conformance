<?php

declare(strict_types=1);

/**
 * Compatibility proof for a released or candidate fancy-sign checkout.
 * php runners/php/stored-sign-inputs.php <sign checkout>
 *
 * Uses the actual shared loader, including its file-integrity guards. A
 * released sign checkout can pin an older loader without changing this proof.
 * No fixture is written, no external service is used, and SQLite is forced.
 */

use FancySign\Chain\EventChain;
use FancySign\Laravel\DatabaseRepository;
use FancySign\Seal\Ed25519;
use FancySign\Support\CanonicalJson;
use FancySign\Tests\Support\TestApp;
use FancySign\Verify\Verifier;
use Illuminate\Support\Facades\DB;
use ParticleAcademy\Conformance\Conformance;

$checkout = $argv[1] ?? throw new InvalidArgumentException('Expected a fancy-sign checkout');
require dirname(__DIR__, 2).'/php/src/Conformance.php';
require $checkout.'/vendor/autoload.php';

function fsKeys(): array
{
    $pair = sodium_crypto_sign_seed_keypair(str_repeat("\x07", 32));
    $public = base64_encode(sodium_crypto_sign_publickey($pair));

    return ['secret' => base64_encode(sodium_crypto_sign_secretkey($pair)), 'public' => $public, 'key_id' => Ed25519::keyId($public)];
}

$assertions = 0;
$same = function (mixed $actual, mixed $expected, string $label) use (&$assertions): void {
    $assertions++;
    if ($actual !== $expected) {
        throw new RuntimeException($label.' differs: '.json_encode(['actual' => $actual, 'expected' => $expected], JSON_THROW_ON_ERROR));
    }
};
$same(realpath((new ReflectionClass(EventChain::class))->getFileName()), realpath($checkout.'/src/Chain/EventChain.php'), 'Loaded released source');
$summary = [];
foreach (['sign/stored-chain', 'sign/stored-inputs'] as $suite) {
    foreach (Conformance::cases($suite) as $case) {
        $input = $case['input'];
        $file = fn (string $member): string => Conformance::fixtureBytes($suite, $input[$member]);
        $json = fn (string $member): mixed => json_decode($file($member), true, 64, JSON_THROW_ON_ERROR);
        $rows = $json('events');
        $same(EventChain::verify($rows), $case['expected']['chain'], $case['id'].' chain');
        $verifier = new Verifier($input['public_keys']);
        $evidence = $input['mode'] === 'pdf'
            ? $verifier->verify($file('document'), $json('completion'), $rows)
            : $verifier->verifyData($file('document'), $json('completion'), $rows, $json('signatures'), null, $json('final'));
        $same($evidence, $case['expected']['evidence'], $case['id'].' seals');
        $same($evidence['ok'], true, $case['id'].' evidence accepted');

        TestApp::boot();
        $same(DB::connection()->getDriverName(), 'sqlite', 'Private database driver');
        DB::table('fancy_sign_events')->insert($rows);
        $same(DB::table('fancy_sign_events')->orderBy('seq')->pluck('data')->all(), array_column($rows, 'data'), $case['id'].' stored TEXT');
        $stored = (new DatabaseRepository(DB::connection()))->events($rows[0]['envelope_id']);
        $same(EventChain::verify($stored), $case['expected']['chain'], $case['id'].' read-back chain');
        DB::disconnect('sqlite');

        $head = $rows[0]['hash'];
        $failure = fn (int $seq, string $problem): array => ['ok' => false, 'checked' => 1, 'head' => $head, 'seq' => $seq, 'problem' => $problem];
        $changed = $rows;
        $changed[1]['actor'] .= '!';
        $same(EventChain::verify($changed), $failure(2, 'hash_mismatch'), $case['id'].' changed row');
        $deleted = $rows;
        array_splice($deleted, 1, 1);
        $same(EventChain::verify($deleted), $failure(3, 'sequence_gap'), $case['id'].' deleted row');
        $reordered = $rows;
        [$reordered[1], $reordered[2]] = [$reordered[2], $reordered[1]];
        $same(EventChain::verify($reordered), $failure(3, 'sequence_gap'), $case['id'].' reordered pair');
        $broken = $rows;
        $broken[1]['prev_hash'] = EventChain::GENESIS;
        $same(EventChain::verify($broken), $failure(2, 'broken_link'), $case['id'].' broken link');

        if ($suite === 'sign/stored-inputs') {
            // Objects stay objects, integer values stay integers, including 2^53+1.
            $preimage = json_decode($file('preimage'), false, 64, JSON_THROW_ON_ERROR);
            $canonical = CanonicalJson::encode($preimage);
            $same($canonical, $file('canonical'), $case['id'].' exact canonical UTF-8 bytes');
            $same(hash('sha256', $canonical), $case['expected']['sha256'], $case['id'].' input digest');
            $binding = $input['binding'];
            $record = $json('signatures')[$binding['index']];
            $same($record[$binding['field']], $case['expected']['sha256'], $case['id'].' sealed field');
            if ($input['kind'] === 'mark') {
                $same($preimage->text, "Zo\u{EB} / \u{898B}\u{672C}\u{2028}\u{1F642}", 'Mark normalized by released API');
            } elseif ($input['kind'] === 'fields') {
                $same(array_column($preimage, 'id'), ['alice-sig', 'alice-confirm'], 'Field order');
                $same($preimage[0]->label, "Buyer \u{2028} \u{1F642}", 'Field label normalized by released API');
                $same($preimage[1]->label, null, 'Null field label');
            } else {
                $same($preimage->sign_count, 9007199254740993, 'Step-up integer preserved');
            }
        }
        $summary[] = ['suite' => $suite, 'id' => $case['id'], 'rows' => count($rows), 'head' => $case['expected']['chain']['head'], 'ok' => true];
    }
}
echo json_encode(['ok' => true, 'assertions' => $assertions, 'sqlite_only' => true, 'conformance' => Conformance::version(), 'cases' => $summary], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR)."\n";
