import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadSuite, runTable, fixtureBytes, suiteVersion } from '../src/index.ts';
import { SUITE, checkInventory, semanticSummary, observeRead } from './last-word-revisions-common.ts';

assert.ok(process.argv[2] && process.argv[3], 'usage: runtime-root expected-suite-version');
const { Agent, Revisions } = await import(pathToFileURL(resolve(process.argv[2], 'src/index.ts')).href);
assert.equal(suiteVersion(), process.argv[3], 'unexpected fixture version');
checkInventory(loadSuite(SUITE).cases.map((row) => row.id));
const summary = runTable(SUITE, ({ fn, input }) => {
  switch (fn) {
    case 'summary': return semanticSummary(Agent.describe(input.doc));
    case 'acceptedBlocks': return Revisions.accepted(input.doc.blocks);
    case 'readBlocks': return Agent.read(Agent.toBytes(input.doc)).blocks;
    case 'readMarkers': return observeRead(Agent.read(fixtureBytes(SUITE, input.file)));
    default: throw new Error(`unknown LastWord operation ${fn}`);
  }
}, { language: 'node' });
console.log(JSON.stringify(summary));
process.exitCode = summary.ok && summary.skipped === 0 ? 0 : 1;
