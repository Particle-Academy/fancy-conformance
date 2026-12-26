import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadSuiteFrom, suiteVersion } from '../src/index.ts';

const runtime = resolve(process.argv[2]);
const fromRuntime = (path) => import(pathToFileURL(resolve(runtime, path)).href);
const { importWorkflow } = await fromRuntime('src/schema/workflow-schema.ts');
const { runFlow } = await fromRuntime('src/runtime/run-flow.ts');
const { registerLlmClient, registerWorkflowResolver } = await fromRuntime('src/registry/capabilities.ts');
const rows = loadSuiteFrom(resolve(import.meta.dirname, '..'), 'flow/graph-runs').cases.filter((row) => /^004[3-7]-/.test(row.id));
assert.equal(rows.length, 5);
const results = [];
for (const row of rows) {
    const request = row.input;
    const removeClient = registerLlmClient({ chooseRoute: ({ routes }) => request.routeChoice ?? { port: routes[0].port, reason: '' } });
    const removeResolver = registerWorkflowResolver((name) => request.workflows?.[name] ? importWorkflow(request.workflows[name], { lenient: true }).graph : null);
    try {
        const graph = importWorkflow(request.schema, { lenient: true }).graph;
        const result = await runFlow(graph, {}, undefined, { initialInputs: request.initialInputs });
        const actual = JSON.parse(JSON.stringify(result.ok ? { ok: true, outputs: result.outputs } : { ok: false, error: result.error }));
        assert.deepEqual(actual, row.expected, row.id);
        results.push({ id: row.id, pass: true });
    } finally { removeClient(); removeResolver(); }
}
console.log(JSON.stringify({ language: 'node', fixture_version: suiteVersion(), rows: results }));
