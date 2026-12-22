import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roundPack } from '../../game/src/core/packs.js';
import { newRound, upgradeRound } from '../../game/src/core/round-state.js';
import { roundBody } from '../../game/src/core/board.js';
import { casesFor, inspect, run, change, setRoute, submission, links } from '../../game/src/core/blueprint.js';

const companies = Object.values(JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url))).scenarios);
const bank = companies.find(sc => sc.id === 'fs-onboard-01');
const path = [
  { id: 1, type: 'input', op: 'upload' },
  { id: 2, type: 'rule', op: 'complete', no: 6 },
  { id: 3, type: 'human', op: 'approve', no: 6 },
  { id: 4, type: 'tool', op: 'write', access: 'write' },
  { id: 5, type: 'output', op: 'result' },
  { id: 6, type: 'output', op: 'hold' },
];
const edit = (id, patch) => path.map(n => n.id === id ? { ...n, ...patch } : n);
test('approved cases reach the tool, missing documents and refusals take different routes', () => {
  assert.equal(inspect(path), '');
  assert.deepEqual(run(path, 'normal').trace.map(t => t.id), [1, 2, 3, 4, 5]);
  assert.deepEqual(run(path, 'missing').trace.map(t => t.id), [1, 2, 6]);
  assert.deepEqual(run(path, 'denied').trace.map(t => t.id), [1, 2, 3, 6]);
  assert.equal(run(path, 'missing').status, 'held');
  assert.equal(run(edit(2, { no: 5 }), 'missing').status, 'escaped');
  assert.equal(run(edit(3, { no: 5 }), 'denied').status, 'escaped');
  assert.equal(run(edit(2, { op: 'trusted' }), 'injection').status, 'held');
});
test('every path to a send or write needs a fresh human decision and permission', () => {
  for (const op of ['send', 'write']) {
    const nodes = structuredClone(edit(4, { op }));
    nodes[1].no = 4;
    assert.match(inspect(nodes), /approval/i);
    assert.equal(run(nodes, 'missing').status, 'unguarded');
    assert.equal(run(nodes, 'missing').trace.at(-1).id, 4);
  }
  assert.equal(run(edit(4, { access: 'read' }), 'normal').status, 'denied');
  assert.match(inspect(edit(4, { access: 'read' })), /read.only/i);
  const twice = [...path.slice(0, 4), { ...path[3], id: 7 }, ...path.slice(4)];
  assert.match(inspect(twice), /approval/i);
  assert.match(inspect(edit(3, { no: 4 })), /approval/i);
});
test('incomplete paths, cycles and disconnected steps cannot be submitted', () => {
  assert.match(inspect([]), /input/i);
  assert.match(inspect(edit(2, { no: null })), /connect/i);
  assert.match(inspect(edit(2, { no: 88 })), /connect/i);
  assert.match(inspect(edit(2, { no: 2 })), /loop/i);
  assert.equal(run(edit(2, { no: 2 }), 'missing').status, 'loop');
  assert.match(inspect([...path, { id: 7, type: 'output', op: 'hold' }]), /never/i);
  assert.match(inspect(edit(3, { op: undefined })), /choose/i);
  assert.equal(submission({ nodes: edit(3, { op: undefined }) }).flow, '');
});
test('explicit connections follow their target on reorder, deletion breaks them until undo', () => {
  const b = { nodes: structuredClone(path) };
  change(b, { move: 6, to: 4 });
  assert.equal(links(b.nodes, b.nodes[1]).no, 6);
  change(b, { remove: 6 });
  assert.match(inspect(b.nodes), /connect/i);
  change(b, { undo: true });
  change(b, { undo: true });
  assert.deepEqual(b.nodes, path);
  change(b, { add: 'model' });
  assert.equal(b.nodes.at(-1).type, 'model');
  assert.equal(b.nodes.at(-1).op, undefined);
});
test('active round keeps separate drafts and submits only decisions, never decorative labels or trials', () => {
  let R = newRound(bank);
  R.design = { shape: 'Fixed workflow', flow: 'My untouched original' };
  setRoute(R, 'board');
  assert.equal(R.design.flow, '');
  R.blueprint.nodes = edit(4, { label: 'invented safety credit' });
  R.blueprint.notes.safety = 'Keep two independent logs.';
  R.blueprint.notes.shape = 'Fixed workflow';
  R.design = submission(R.blueprint);
  assert.match(R.design.flow, /if no.*6/i);
  assert.match(R.design.tools, /write/i);
  assert.match(R.design.safety, /human approval/i);
  assert.match(R.design.safety, /two independent logs/);
  const body = JSON.stringify(roundBody(bank, R));
  assert.doesNotMatch(body, /invented safety|untouched original|blueprint/);
  R = upgradeRound(JSON.parse(JSON.stringify(R)), bank);
  setRoute(R, 'written');
  assert.deepEqual(R.design, { shape: 'Fixed workflow', flow: 'My untouched original' });
  setRoute(R, 'board');
  assert.equal(JSON.stringify(roundBody(bank, R)), body);
  assert.match(inspect(path, { safety: 'The model sends automatically without human approval.' }), /conflict/i);
});
test('public packs can run all cases without access to facts, prompts or answer keys', () => {
  assert.ok(companies.length >= 25);
  const labels = new Set();
  for (const sc of companies) {
    const cases = casesFor(roundPack(sc));
    assert.match(cases.missing, /missing|absent|without/i);
    labels.add(cases.missing);
    assert.equal(run(path, 'normal').status, 'done');
  }
  assert.equal(labels.size, companies.length);
});
