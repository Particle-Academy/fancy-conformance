<?php

declare(strict_types=1);

// Read-only runtime verification by default. --capture appends only new rows.
require ($argv[1] ?? throw new RuntimeException('Pass the PHP runtime root.')).'/vendor/autoload.php';
require __DIR__.'/../php/src/Conformance.php';

use FancyFlow\Capabilities\Capabilities;
use FancyFlow\Capabilities\LlmClient;
use FancyFlow\Capabilities\LlmRouteChoice;
use FancyFlow\Capabilities\LlmRouteRequest;
use FancyFlow\Capabilities\WorkflowResolver;
use FancyFlow\Engine\FlowRunner;
use FancyFlow\NodeKindRegistry;
use FancyFlow\Registry\Builtin;
use FancyFlow\Runtime\RunOptions;
use FancyFlow\Schema\FlowGraph;
use FancyFlow\Workflow;
use ParticleAcademy\Conformance\Conformance;

function graphRun(array $input): array
{
    $registry = Builtin::register(new NodeKindRegistry, withStructural: true);
    $resolver = new class($input['workflows'] ?? [], $registry) implements WorkflowResolver
    {
        public function __construct(private array $workflows, private NodeKindRegistry $registry) {}

        public function resolve(string $ref, ?int $version = null): ?FlowGraph
        {
            return isset($this->workflows[$ref]) ? Workflow::import($this->workflows[$ref], lenient: true, registry: $this->registry)->graph : null;
        }
    };
    $client = new class($input['routeChoice'] ?? null) implements LlmClient
    {
        public function __construct(private ?array $choice) {}

        public function chooseRoute(LlmRouteRequest $request): LlmRouteChoice
        {
            return new LlmRouteChoice($this->choice['port'] ?? $request->routes[0]->port, $this->choice['reason'] ?? '');
        }
    };
    Capabilities::setWorkflowResolver($resolver);
    Capabilities::setLlmClient($client);
    try {
        $graph = Workflow::import($input['schema'], lenient: true, registry: $registry)->graph;
        $result = (new FlowRunner)->run($graph, Builtin::executors(), options: new RunOptions(initialInputs: $input['initialInputs'] ?? []));

        return $result->ok ? ['ok' => true, 'outputs' => $result->outputs] : ['ok' => false, 'error' => $result->error];
    } finally {
        Capabilities::setWorkflowResolver(null);
        Capabilities::setLlmClient(null);
    }
}

function document(array $nodes, array $edges): array
{
    return ['version' => 1, 'metadata' => ['name' => 'Routing contract'], 'graph' => compact('nodes', 'edges')];
}

$root = dirname(__DIR__);
$file = $root.'/suites/flow/graph-runs/cases.json';
if (in_array('--capture', $argv, true)) {
    $original = file_get_contents($file);
    $table = json_decode($original, true, flags: JSON_THROW_ON_ERROR);
    if (count($table['cases']) !== 42) {
        throw new RuntimeException('Capture refuses to overwrite existing rows.');
    }
    $routes = [['port' => 'billing', 'description' => 'Invoices'], ['port' => 'help', 'description' => 'Support']];
    $inputs = [];
    foreach (['0043-router-object-routes' => null, '0044-router-host-decision' => ['port' => 'help', 'reason' => 'A deterministic host decision']] as $id => $choice) {
        $input = ['schema' => document([['id' => 'route', 'kind' => 'llm_router', 'config' => ['routes' => $routes, 'prompt' => 'Classify the ticket']]], []),
            'initialInputs' => ['route' => ['in' => ['ticket' => 7], 'context' => 'priority']]];
        if ($choice !== null) {
            $input['routeChoice'] = $choice;
        }
        $inputs[$id] = $input;
    }
    foreach (['output', 'stream', 'both'] as $index => $mode) {
        $child = document([['id' => 'entry', 'kind' => 'manual_trigger'], ['id' => 'work', 'kind' => 'transform', 'config' => ['mode' => 'expression', 'expression' => '{{ in.in.payload.ref }}']]],
            [['id' => 'child-edge', 'source' => 'entry', 'target' => 'work', 'targetHandle' => 'in']]);
        $nodes = [['id' => 'start', 'kind' => 'manual_trigger'], ['id' => 'reuse', 'kind' => 'subflow', 'config' => ['workflow' => 'child', 'mode' => $mode], 'outputs' => [['id' => 'stream'], ['id' => 'out']]],
            ['id' => 'done', 'kind' => 'output'], ['id' => 'progress', 'kind' => 'output']];
        $edges = [['id' => 'one', 'source' => 'start', 'target' => 'reuse'], ['id' => 'two', 'source' => 'reuse', 'sourceHandle' => 'out', 'target' => 'done', 'targetHandle' => 'in'],
            ['id' => 'three', 'source' => 'reuse', 'sourceHandle' => 'stream', 'target' => 'progress', 'targetHandle' => 'in']];
        $inputs[sprintf('%04d-subflow-unmapped-%s', 45 + $index, $mode)] = ['schema' => document($nodes, $edges), 'workflows' => ['child' => $child], 'initialInputs' => ['start' => ['payload' => ['ref' => 'EX-7']]]];
    }
    $added = [];
    foreach ($inputs as $id => $input) {
        $added[] = ['id' => $id, 'title' => str_replace('-', ' ', substr($id, 5)), 'since' => '0.72.0',
            'input' => $input, 'expected' => graphRun($input), 'notes' => 'Captured from the PHP engine. Host callbacks are deterministic; no model is called. Preserve every input alias and the authored output-mode envelope.'];
    }
    $position = strrpos($original, "\n  ]");
    if ($position === false) {
        throw new RuntimeException('Unexpected table formatting.');
    }
    $serialized = array_map(static function (array $row): string {
        $json = json_encode($row, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        $json = preg_replace_callback('/^ +/m', static fn (array $m): string => str_repeat(' ', intdiv(strlen($m[0]), 2)), $json);

        return '    '.str_replace("\n", "\n    ", $json);
    }, $added);
    file_put_contents($file, substr($original, 0, $position).",\n".implode(",\n", $serialized).substr($original, $position));
}
$rows = array_values(array_filter(Conformance::cases('flow/graph-runs', $root), static fn (array $row): bool => preg_match('/^004[3-7]-/', $row['id']) === 1));
if (count($rows) !== 5) {
    throw new RuntimeException('All five routing rows are required.');
}
$results = [];
foreach ($rows as $row) {
    $actual = graphRun($row['input']);
    $pass = Conformance::equals($actual, $row['expected']);
    $results[] = ['id' => $row['id'], 'pass' => $pass];
    if (! $pass) {
        fwrite(STDERR, json_encode(['id' => $row['id'], 'actual' => $actual], JSON_THROW_ON_ERROR)."\n");
    }
}
echo json_encode(['language' => 'php', 'fixture_version' => Conformance::version(), 'rows' => $results], JSON_THROW_ON_ERROR)."\n";
exit(count(array_filter($results, static fn (array $row): bool => ! $row['pass'])) === 0 ? 0 : 1);
