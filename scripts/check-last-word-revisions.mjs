import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const paths = process.argv.slice(2).map((path) => resolve(path));
assert.equal(paths.length, 5, 'usage: php-root node-root python-root old-node-root old-python-root');
const version = readFileSync(resolve(root, 'VERSION'), 'utf8').trim();
const required = JSON.parse(readFileSync(resolve(root, 'scripts/last-word-revisions-ids.json'), 'utf8'));
const oldFailures = required.filter((id) => id.startsWith('0001-') || (Number(id.slice(0, 4)) >= 3 && Number(id.slice(0, 4)) <= 13));
assert.equal(oldFailures.length, 12);
const outputs = [];
for (const [label, binary, script, runtime, old] of [
  ['php-current', process.env.CONFORMANCE_PHP ?? 'php', 'last-word-revisions-php.php', paths[0], false],
  ['node-current', process.execPath, 'last-word-revisions-node.mjs', paths[1], false],
  ['python-current', process.env.CONFORMANCE_PYTHON ?? 'python', 'last-word-revisions-python.py', paths[2], false],
  ['node-old', process.execPath, 'last-word-revisions-node.mjs', paths[3], true],
  ['python-old', process.env.CONFORMANCE_PYTHON ?? 'python', 'last-word-revisions-python.py', paths[4], true],
]) {
  const args = [...(script.endsWith('.mjs') ? ['--import', 'tsx'] : []), resolve(root, 'scripts', script), runtime, version];
  const child = spawnSync(binary, args, { cwd: root, encoding: 'utf8' });
  if (child.error) throw child.error;
  assert.equal(child.signal, null, label);
  assert.equal(child.status, old ? 1 : 0, `${label}: ${child.stderr}`);
  const summary = JSON.parse(child.stdout);
  assert.equal(summary.suiteVersion, version, label);
  assert.deepEqual(summary.results.map((row) => row.id), required, label);
  assert.equal(summary.skipped, 0, label);
  const failed = summary.results.filter((row) => row.status === 'fail').map((row) => row.id);
  assert.deepEqual(failed, old ? oldFailures : [], label);
  assert.equal(summary.passed, old ? 6 : 18, label);
  assert.equal(summary.failed, old ? 12 : 0, label);
  outputs.push({ label, exit: child.status, ...summary });
}
const report = { fixtureVersion: version, runs: outputs };
if (process.env.LAST_WORD_REPORT_DIR) {
  mkdirSync(process.env.LAST_WORD_REPORT_DIR, { recursive: true });
  writeFileSync(resolve(process.env.LAST_WORD_REPORT_DIR, 'last-word-revisions.json'), JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify(report));
