<?php

declare(strict_types=1);

use ParticleAcademy\Conformance\Conformance;

it('loads every authored LastWord revision row and all six Word files', function (): void {
    $rows = Conformance::cases('last-word/revisions');
    $ids = json_decode(file_get_contents(__DIR__.'/../../scripts/last-word-revisions-ids.json'), true, 512, JSON_THROW_ON_ERROR);
    expect($rows)->toHaveCount(18)->and(array_column($rows, 'id'))->toBe($ids);
    $files = 0;
    foreach ($rows as $row) {
        expect($row)->not->toHaveKey('skip');
        if ($row['fn'] === 'readMarkers') {
            expect(substr(Conformance::fixtureBytes('last-word/revisions', $row['input']['file']), 0, 2))->toBe('PK');
            $files++;
        }
    }
    expect($files)->toBe(6);
});
