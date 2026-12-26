<?php

declare(strict_types=1);

/*
 * Write suites/mlm/compensation/cases.json.
 *
 * Inputs are authored below. Goldens come from RUNNING the reference,
 * particle-academy/fancy-mlm (PHP), never from what a reward obviously is.
 *
 *     php scripts/build-mlm-cases.php <path to a fancy-mlm-php checkout>
 *
 * The core needs no framework and no Composer install, so a plain checkout is
 * enough. Rows are never renumbered: append new ones at the end.
 */

use FancyMlm\Contracts\MemberRepository;
use FancyMlm\Contracts\RewardSink;
use FancyMlm\Member;
use FancyMlm\Plan\CompensationPlan;
use FancyMlm\Referral\ReferralEngine;
use FancyMlm\Referral\RewardComputation;
use FancyMlm\Tree\TreeFactory;

$src = ($argv[1] ?? '').'/src';
if (! is_file($src.'/Plan/CompensationPlan.php')) {
    fwrite(STDERR, "usage: php scripts/build-mlm-cases.php <path to a fancy-mlm-php checkout>\n");
    exit(1);
}
spl_autoload_register(static function (string $class) use ($src): void {
    if (str_starts_with($class, 'FancyMlm\\')) {
        require $src.'/'.strtr(substr($class, 9), '\\', '/').'.php';
    }
});

/** A member as [id, sponsorId, extra]. */
$m = static fn (string $id, ?string $sponsor = null, array $extra = []): array => ['id' => $id, 'sponsorId' => $sponsor] + $extra;

// new -> s1 -> s2 -> s3, everyone active.
$line = [$m('new', 's1'), $m('s1', 's2', ['tier' => 'gold']), $m('s2', 's3', ['tier' => 'silver']), $m('s3', null, ['tier' => 'gold'])];
$tiers = ['gold' => 1.5, 'silver' => 1.25, 'default' => 1];

$rows = [];
$add = static function (string $slug, string $title, string $fn, array $input, ?string $notes = null) use (&$rows): void {
    $rows[] = [sprintf('%04d-%s', count($rows) + 1, $slug), $title, $fn, $input, $notes];
};
$dist = static function (string $slug, string $title, array $plan, array $members, ?string $notes = null, string $origin = 'new', int|float $base = 100) use ($add): void {
    $add($slug, $title, 'distribute', ['plan' => (object) $plan, 'members' => $members, 'originMemberId' => $origin, 'baseAmount' => $base], $notes);
};

$dist('two-levels', 'Each level pays base x level factor x tier multiplier', ['levelFactors' => [0.5, 0.25], 'tiers' => $tiers], $line);
$dist('empty-plan', 'An empty plan pays the direct sponsor the whole amount, once', [], $line, 'Defaults: metric referral-bonus, levelFactors [1], unilevel, compression on.');
$dist('depth-stops', 'Nobody past the last level factor earns', ['levelFactors' => [0.1, 0.1, 0.1]], [$m('new', 'a'), $m('a', 'b'), $m('b', 'c'), $m('c', 'd'), $m('d')]);
$dist('top-of-the-tree', 'More levels than uplines is not an error', ['levelFactors' => [0.5, 0.25, 0.125, 0.1]], [$m('new', 'a'), $m('a')]);
$dist('no-levels', 'An empty levelFactors list pays nobody', ['levelFactors' => []], $line, 'An empty list is a plan with no levels, not a missing setting that takes the default.');
$dist('unknown-tier', 'A tier the plan does not name uses the default tier', ['tiers' => ['default' => 2, 'gold' => 3]], [$m('new', 'a'), $m('a', null, ['tier' => 'bronze'])]);
$dist('unknown-tier-no-default', 'With no default tier either, the multiplier is 1', ['tiers' => ['gold' => 3]], [$m('new', 'a'), $m('a', null, ['tier' => 'bronze'])]);
$dist('named-default-tier', 'defaultTier names the fallback', ['defaultTier' => 'member', 'tiers' => ['member' => 1.1, 'default' => 9]], [$m('new', 'a'), $m('a', null, ['tier' => 'bronze'])]);
$dist('tier-is-case-sensitive', 'Tier keys are matched exactly', ['tiers' => ['gold' => 3]], [$m('new', 'a'), $m('a', null, ['tier' => 'Gold'])]);
$dist('tier-object', 'A tier may be an object with a multiplier and a label', ['tiers' => ['gold' => ['multiplier' => 1.5, 'label' => 'Gold']]], [$m('new', 'a'), $m('a', null, ['tier' => 'gold'])]);
$dist('tier-object-no-multiplier', 'A tier object with no multiplier is 1', ['tiers' => ['gold' => ['label' => 'Gold'], 'default' => 5]], [$m('new', 'a'), $m('a', null, ['tier' => 'gold'])], 'The tier exists, so the default tier must not answer for it.');
$dist('tier-zero', 'A zero multiplier pays nothing and still uses up its level', ['levelFactors' => [0.5, 0.25], 'tiers' => ['none' => 0, 'default' => 1]], [$m('new', 'a'), $m('a', 'b', ['tier' => 'none']), $m('b')], 'Zero is a real multiplier. Falling through to the default tier because it is falsy pays 50 to the wrong member.');
$dist('numeric-tier-keys', 'A tier key that looks like a number is still a key', ['tiers' => ['7' => 3, 'default' => 1]], [$m('new', 'a'), $m('a', null, ['tier' => '7'])]);
$dist('tier-named-like-a-method', 'A tier named like a built-in member of an object is just unknown', ['tiers' => ['default' => 2]], [$m('new', 'a'), $m('a', 'b', ['tier' => 'constructor']), $m('b', null, ['tier' => 'toString'])], 'A plain-object lookup in JavaScript finds the inherited member.');
$dist('factor-zero', 'A zero level factor pays nothing and uses up its level', ['levelFactors' => [0, 0.25]], [$m('new', 'a'), $m('a', 'b'), $m('b')]);
$dist('factor-negative', 'A negative reward is never paid', ['levelFactors' => [-0.5, 0.25]], [$m('new', 'a'), $m('a', 'b'), $m('b')]);
$dist('compression', 'An inactive upline is skipped and the next active one earns that level', ['levelFactors' => [0.5, 0.25]], [$m('new', 'a'), $m('a', 'b', ['active' => false]), $m('b', 'c'), $m('c')]);
$dist('compression-default', 'Compression is on unless the plan turns it off', ['levelFactors' => [0.5], 'compression' => null], [$m('new', 'a'), $m('a', 'b', ['active' => false]), $m('b')]);
$dist('compression-off', 'Without compression an inactive upline ends the climb', ['levelFactors' => [0.5, 0.25, 0.125], 'compression' => false], [$m('new', 'a'), $m('a', 'b'), $m('b', 'c', ['active' => false]), $m('c')]);
$dist('all-inactive', 'Nobody active above: nobody is paid', ['levelFactors' => [0.5, 0.25]], [$m('new', 'a'), $m('a', 'b', ['active' => false]), $m('b', null, ['active' => false])]);
$dist('inactive-origin', 'The member who acted need not be active', ['levelFactors' => [0.5]], [$m('new', 'a', ['active' => false]), $m('a')]);
$dist('cycle', 'A cycle ends the climb and the origin is never paid', ['levelFactors' => [0.5, 0.25, 0.125, 0.1]], [$m('new', 'a'), $m('a', 'b'), $m('b', 'new')]);
$dist('cycle-above', 'A cycle that never reaches the origin pays each member once', ['levelFactors' => [0.5, 0.25, 0.125, 0.1]], [$m('new', 'a'), $m('a', 'b'), $m('b', 'a')]);
$dist('cycle-of-inactive', 'A cycle of inactive members ends too', ['levelFactors' => [0.5, 0.25]], [$m('new', 'a'), $m('a', 'b', ['active' => false]), $m('b', 'a', ['active' => false])], 'Compression never uses up a level here, so only the visited set can stop the loop.');
$dist('own-sponsor', 'A member recorded as their own sponsor pays nobody', ['levelFactors' => [0.5]], [$m('new', 'new')]);
$dist('missing-upline', 'A sponsor with no record ends the climb', ['levelFactors' => [0.5, 0.25]], [$m('new', 'a'), $m('a', 'ghost')]);
$dist('unknown-origin', 'An origin with no record pays nobody', ['levelFactors' => [0.5]], $line, null, 'ghost');
$dist('zero-base', 'A base of zero pays nobody', ['levelFactors' => [0.5]], $line, null, 'new', 0);
$dist('negative-base', 'A negative base pays nobody, even through a negative factor', ['levelFactors' => [-0.5]], $line, null, 'new', -100);
$dist('unilevel-ignores-placement', 'Unilevel climbs the sponsor', ['tree' => 'unilevel'], [$m('new', 's', ['placementId' => 'p']), $m('s'), $m('p')]);
$dist('binary-climbs-placement', 'Binary climbs the placement', ['tree' => 'binary', 'levelFactors' => [0.5, 0.25]], [$m('new', 's', ['placementId' => 'p']), $m('s'), $m('p', 's', ['placementId' => 'q']), $m('q')]);
$dist('binary-falls-back', 'Binary uses the sponsor where a member has no placement', ['tree' => 'binary', 'levelFactors' => [0.5, 0.25]], [$m('new', 's', ['placementId' => null]), $m('s', 'x', ['placementId' => 'q']), $m('x'), $m('q')], 'The fallback is per member, not per tree.');
$dist('matrix-climbs-placement', 'Matrix climbs the placement, and width does not change who is paid', ['tree' => 'matrix', 'width' => 2, 'levelFactors' => [0.5, 0.25]], [$m('new', 's', ['placementId' => 'p']), $m('s'), $m('p', 's', ['placementId' => 'q']), $m('q')]);
$dist('unknown-tree', 'An unknown tree climbs like unilevel', ['tree' => 'stairstep'], [$m('new', 's', ['placementId' => 'p']), $m('s'), $m('p')]);
$dist('numeric-ids', 'Ids are strings: 7 and 07 are two members', ['levelFactors' => [0.5, 0.25]], [$m('new', '7'), $m('7', '07'), $m('07', '7')]);
$dist('multiplication-order', 'base x factor first, then the multiplier, in doubles', ['metric' => 'commission', 'levelFactors' => [0.07, 0.03], 'tiers' => ['gold' => 1.1, 'default' => 1.3]], [$m('new', 'a'), $m('a', 'b', ['tier' => 'gold']), $m('b')], 'Exact doubles. factor x multiplier first gives a different last bit, and a ledger that sums rewards sees it.', 'new', 12.34);

foreach ([
    'fraction-down' => 2.4, 'half-up' => 2.5, 'half-odd' => 3.5, 'negative-half' => -2.5, 'negative-half-below-one' => -0.5,
    'just-under-half' => 0.49999999999999994, 'float-noise' => 1.4999999999999998, 'zero' => 0, 'large' => 4503599627370495.5,
] as $slug => $amount) {
    $add('int-'.$slug, "amountAsInt({$amount}), half away from zero", 'amountAsInt', ['amount' => $amount], match ($slug) {
        'half-up' => 'Half to even gives 2.',
        'negative-half', 'negative-half-below-one' => 'Rounding a half toward positive infinity (Math.round) gives a clawback one unit short of its credit.',
        'just-under-half' => 'floor(x + 0.5) gives 1, because the addition itself rounds up.',
        default => null,
    });
}

foreach ([
    ['plan-defaults', 'Every setting has a default', []],
    ['plan-full', 'A full plan is kept as written', ['metric' => 'xp', 'levelFactors' => [0.1, 0.05], 'tiers' => ['gold' => ['multiplier' => 1.5, 'label' => 'Gold']], 'compression' => false, 'defaultTier' => 'member', 'tree' => 'matrix', 'width' => 4]],
    ['plan-scalar-tier', 'A scalar tier becomes a multiplier with no label', ['tiers' => ['gold' => 1.5, 'silver' => ['multiplier' => 1.25]], 'tree' => 'binary', 'width' => 9]],
    ['plan-nulls', 'A null setting takes its default', ['metric' => null, 'levelFactors' => null, 'compression' => null, 'defaultTier' => null, 'tree' => null, 'width' => null]],
    ['plan-matrix-width-zero', 'A matrix with no width has a frontline of 3', ['tree' => 'matrix', 'width' => 0, 'tiers' => ['gold' => 2]]],
] as [$slug, $title, $plan]) {
    $add($slug, $title, 'plan', ['plan' => (object) $plan]);
}

// ---------------------------------------------------------------------------

$run = static function (string $fn, array $in): mixed {
    if ($fn === 'amountAsInt') {
        return (new RewardComputation('o', 'r', 1, 'm', 1.0, 'default', 1.0, 1.0, (float) $in['amount']))->amountAsInt();
    }
    // Through JSON, exactly as a host loads a plan.
    $plan = CompensationPlan::fromArray(json_decode(json_encode($in['plan']), true));
    if ($fn === 'plan') {
        $out = $plan->toArray();
        $out['tiers'] = (object) $out['tiers'];
        $tree = TreeFactory::for($plan);

        return $out + ['frontlineCap' => $tree->frontlineCap($plan)];
    }
    $repo = new class($in['members']) implements MemberRepository
    {
        /** @param list<array<string,mixed>> $members */
        public function __construct(private array $members) {}

        public function find(string $id): ?Member
        {
            foreach ($this->members as $m) {
                if ($m['id'] === $id) {
                    return new Member($m['id'], $m['sponsorId'], $m['tier'] ?? 'default', $m['active'] ?? true, $m['placementId'] ?? null);
                }
            }

            return null;
        }
    };
    $sink = new class implements RewardSink
    {
        public array $paid = [];

        public function pay(RewardComputation $reward): void
        {
            $this->paid[] = $reward;
        }
    };
    $rewards = (new ReferralEngine($plan, $repo, $sink))->distribute($in['originMemberId'], (float) $in['baseAmount']);
    if ($rewards !== $sink->paid) {
        throw new RuntimeException('the sink was not paid what was returned');
    }

    return array_map(static function (RewardComputation $r): array {
        $a = $r->toArray();
        unset($a['context']);

        return $a;
    }, $rewards);
};

$cases = [];
foreach ($rows as [$id, $title, $fn, $input, $notes]) {
    $case = ['id' => $id, 'title' => $title, 'since' => '0.70.0', 'fn' => $fn, 'input' => $input, 'expected' => $run($fn, $input)];
    $cases[] = $notes === null ? $case : $case + ['notes' => $notes];
}

$json = json_encode(
    ['$schema' => '../../../schema/case-table.schema.json', 'suite' => 'mlm/compensation', 'cases' => $cases],
    JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR,
);
$dir = dirname(__DIR__).'/suites/mlm/compensation';
is_dir($dir) || mkdir($dir, 0777, true);
file_put_contents($dir.'/cases.json', $json."\n");
echo count($cases)." rows\n";
