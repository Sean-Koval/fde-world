import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

// As in works.test.mjs, bundle the game modules so Node can load the game's JSON imports.
const bundle = await build({
  stdin: { contents: "export { briefById, cleanDesign } from './works.js'; export { replayBurst } from './traffic.js';", resolveDir: 'game/src/core' },
  bundle: true, platform: 'node', format: 'esm', write: false,
});
const { briefById, cleanDesign, replayBurst } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const bank = briefById('pinecrest');
const line = (path, side = []) => cleanDesign({ path, side });
const load = { workers: 1, rate: 6, slow: false };
test('a queue prevents drops but cannot increase service capacity', () => {
  const unbuffered = replayBurst(bank, line(['llm']), load);
  const queued = replayBurst(bank, line(['queue', 'llm']), load);
  const late = replayBurst(bank, line(['llm', 'queue']), load);
  assert.equal(unbuffered.lost, 30);
  assert.equal(queued.waiting, 30);
  assert.equal(queued.lost, 0);
  assert.equal(late.lost, 30);
  assert.equal(queued.done, unbuffered.done);
  assert.equal(queued.bottleneck, 'LLM call');
  assert.equal(queued.spend, 8.47); // Six completed, seventh started at 11.52 s. Each start costs 1.21 cents.
  assert.ok(queued.delay > bank.latency);
});
test('more workers drain the queue. Timeout recovery costs money and retry capacity', () => {
  const normal = replayBurst(bank, line(['queue', 'llm']), { ...load, workers: 6 });
  assert.equal(normal.done, 36);
  assert.equal(normal.waiting, 0);
  const failed = replayBurst(bank, line(['queue', 'llm']), { ...load, workers: 6, slow: true });
  assert.ok(failed.lost > 0);
  const retry = replayBurst(bank, line(['queue', 'llm'], ['fallback']), { ...load, workers: 6, slow: true });
  assert.ok(retry.retries > 0 && retry.waiting > 0);
  assert.equal(retry.lost, 0);
  assert.ok(retry.spend > 0 && retry.done < normal.done);
  assert.equal(retry.done + retry.waiting + retry.lost, 36);
});
test('a missing decision step cannot complete cases, even if the path is fast', () => {
  const result = replayBurst(bank, line(['gateway']), load);
  assert.equal(result.done, 0); assert.equal(result.lost, 36);
});
test('timeouts count calls that reached the model, leaving rejected arrivals out', () => {
  const result = replayBurst(bank, line(['llm']), { ...load, slow: true });
  assert.equal(result.done, 5); // One of six accepted calls times out.
  assert.equal(result.lost, 31);
});
