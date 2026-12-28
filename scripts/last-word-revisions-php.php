<?php

declare(strict_types=1);

require __DIR__.'/../php/src/Conformance.php';

use LastWord\Agent;
use LastWord\Schema\Revisions;
use ParticleAcademy\Conformance\Conformance;

if ($argc !== 3) {
    throw new RuntimeException('usage: runtime-root expected-suite-version');
}
$runtime = $argv[1];
spl_autoload_register(static function (string $class) use ($runtime): void {
    if (str_starts_with($class, 'LastWord\\')) {
        require $runtime.'/src/'.str_replace('\\', '/', substr($class, 9)).'.php';
    }
});
$suite = 'last-word/revisions';
$required = json_decode(file_get_contents(__DIR__.'/last-word-revisions-ids.json'), true, 512, JSON_THROW_ON_ERROR);
$found = array_column(Conformance::cases($suite), 'id');
if (count($required) !== 18 || $found !== $required || Conformance::version() !== $argv[2]) {
    throw new RuntimeException('LastWord row inventory or fixture version differs');
}
$summaryValue = static function (string $text): array {
    $number = static function (string $key) use ($text): int {
        if (! preg_match('/^'.$key.': (\d+)$/m', $text, $match)) {
            throw new RuntimeException('missing '.$key.' summary line');
        }

        return (int) $match[1];
    };
    $types = [];
    if (preg_match('/^Block types: (.+)$/m', $text, $match)) {
        foreach (explode(', ', $match[1]) as $part) {
            if (! preg_match('/^(\d+) (.+)$/', $part, $count)) {
                throw new RuntimeException('malformed block type count');
            }
            $types[] = [$count[2], (int) $count[1]];
        }
    }
    $pending = null;
    if (preg_match('/^Tracked changes: (\d+)(?: \((.+)\))?$/m', $text, $match)) {
        $pending = ['total' => (int) $match[1]];
        foreach (['insertion' => 'insertions', 'deletion' => 'deletions', 'move' => 'moves', 'formatting change' => 'formatChanges'] as $kind => $key) {
            $pending[$key] = preg_match('/(\d+) '.$kind.'s?(?:,|$)/', $match[2] ?? '', $count) ? (int) $count[1] : 0;
        }
    }

    return ['blocks' => $number('Blocks'), 'types' => $types, 'words' => $number('Words'), 'pending' => $pending];
};
$observe = static function (array $doc): array {
    $bookmarks = [];
    $text = '';
    $walk = static function (mixed $one, array $path = []) use (&$walk, &$bookmarks, &$text): void {
        if (! is_array($one)) {
            return;
        }
        if (is_string($one['text'] ?? null)) {
            $text .= $one['text'];
        }
        if (is_string($one['bookmark'] ?? null)) {
            $bookmarks[] = $one;
        }
        if (! array_is_list($one)) {
            ksort($one, SORT_STRING);
        }
        foreach ($one as $key => $child) {
            $plainBand = ($path[count($path) - 2] ?? '') === 'page' && in_array(end($path), ['header', 'footer', 'firstHeader', 'firstFooter', 'evenHeader', 'evenFooter'], true);
            if ($plainBand && in_array($key, ['left', 'center', 'right'], true) && is_string($child)) {
                $text .= $child;
            } else {
                $walk($child, [...$path, (string) $key]);
            }
        }
    };
    $walk($doc);

    return ['bookmarks' => $bookmarks, 'text' => $text];
};
$summary = Conformance::runTable($suite, static function (array $row) use ($suite, $summaryValue, $observe): mixed {
    $input = $row['input'];

    return match ($row['fn']) {
        'summary' => $summaryValue(Agent::describe($input['doc'])),
        'acceptedBlocks' => array_values(array_filter(Revisions::acceptBlocks($input['doc']['blocks'])[0], static fn ($block) => $block !== null)),
        'readBlocks' => Agent::read(Agent::toBytes($input['doc']))['blocks'],
        'readMarkers' => $observe(Agent::read(Conformance::fixtureBytes($suite, $input['file']))),
        default => throw new RuntimeException('unknown LastWord operation'),
    };
});
echo json_encode($summary, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), PHP_EOL;
exit($summary['ok'] && $summary['skipped'] === 0 ? 0 : 1);
