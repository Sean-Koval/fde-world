// Second draft: the debrief offers one rewrite of the weakest card, scored by the scripted checks before and after.
// It never changes the round itself, and a strong rewrite of a weak card scores higher.
import { readFileSync } from 'node:fs';
import { draftCard, draftFields, withDraft, scoreDraft, draftLine, DRAFT_FIELDS, DRAFT_DIMS, DRAFT_BELOW } from '../../game/src/core/redraft.js';
import { score } from '../../game/src/core/scoring.js';
import { newRound } from '../../game/src/core/round-state.js';

const list = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url))).scenarios;
let bad = 0, n = 0; const check = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };

const weakRound = sc => {
  const R = newRound(sc); const s = sc.samples;
  R.found = sc.facts.map(f => f.id);
  R.problem = { problem: 'They want an AI tool to speed things up.', metric: 'Faster', base: '', target: '', g1: '', g2: '', assume: '', ins: '', outs: '' };
  R.plan = { parts: [...s.plan.parts, '', '', '', '', ''].slice(0, 5), st: [...s.plan.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5), slice: s.plan.slice, exit: s.plan.exit };
  R.design = { ...s.design_strong }; R.exec = s.exec || ''; R.curve = 2; R.replanSecs = 60;
  return R;
};
for (const sc of list) {
  const R = weakRound(sc), res = score(sc, R);
  R.res = { fin: Object.assign({}, res.out) };
  const k = draftCard(sc, R);
  check(k === 'problem' || (k && R.res.fin[k] <= R.res.fin.problem), `${sc.id}: offers the weakest card (${k}, problem ${res.out.problem})`);
  // A strong rewrite of the problem card scores higher than the weak one, on the same scripted checks.
  const st = sc.samples.problem_strong, vals = {};
  for (const f of draftFields('problem', R)) { const key = f.path.split('.')[1]; vals[f.path] = String(st[key] ?? ''); }
  const before = JSON.stringify(R);
  const d = scoreDraft(sc, R, 'problem', vals);
  check(JSON.stringify(R) === before, `${sc.id}: scoring a draft leaves the round untouched`);
  check(d.after > d.before, `${sc.id}: the strong problem card scores higher (${d.before} -> ${d.after})`);
  check(/moved the scripted checks/.test(draftLine(d)), `${sc.id}: the line says it moved`);
  // Gibberish in the redraft earns nothing more than the weak card.
  const junk = {}; for (const f of draftFields('problem', R)) junk[f.path] = 'asdf qwer zxcv';
  check(scoreDraft(sc, R, 'problem', junk).after <= d.before, `${sc.id}: a gibberish second draft scores no higher`);
}
// Fields: every path reads and writes through withDraft.
{
  const sc = list[0], R = weakRound(sc);
  for (const k of DRAFT_DIMS) {
    const fs = draftFields(k, R), extra = DRAFT_FIELDS[k].filter(([p]) => ['bad.ans', 'push.ans', 'judgeCall'].includes(p)).length;
    check(fs.length === DRAFT_FIELDS[k].length - extra, `${k}: the card's own fields are listed, and answers this round doesn't have are not`);
    const R9 = { ...R, bad: { ans: 'a' }, push: { ans: 'b' }, judgeCall: 'c' };
    check(draftFields(k, R9, sc).length === DRAFT_FIELDS[k].length, `${k}: every field listed when the round has them all`);
    const vals = Object.fromEntries(fs.map(f => [f.path, 'X ' + f.path]));
    const R2 = withDraft(R, k, vals);
    check(draftFields(k, R2).every(f => f.value === 'X ' + f.path), `${k}: withDraft writes every field`);
  }
  // An answer given outside the card but scored with it (the note about a slipped date, the answer to a scope push) can
  // be rewritten too: when it is the weak part, the card's own fields can't move the score far.
  const base = s => { const r = weakRound(s); r.problem = { ...s.samples.problem_strong }; r.judgeCall = ''; return r; };
  const slips = list.filter(s => s.bad_news); check(slips.length >= 16, `scenarios with bad news: ${slips.length}`);
  for (const s of slips) {
    const r = { ...base(s), bad: { ans: s.bad_news.weak_answers[0].text } };
    const same = scoreDraft(s, r, 'exec', { exec: s.samples.exec }), note = scoreDraft(s, r, 'exec', { 'bad.ans': s.bad_news.good_note, exec: s.samples.exec });
    check(note.after >= same.after + 1, `${s.id}: rewriting the note moves the explain-back (${same.after} without it, ${note.after} with it)`);
    check(draftFields('exec', r, s)[0].asked === s.bad_news.text, `${s.id}: the news is shown above the note`);
  }
  for (const s of list) {
    const r = { ...base(s), push: { ans: s.scope_push.weak_answers[0].text } };
    const same = scoreDraft(s, r, 'plan', {}), held = scoreDraft(s, r, 'plan', { 'push.ans': (s.scope_push.take_it || {}).good_yes || s.scope_push.good_hold });
    check(held.after > same.after, `${s.id}: rewriting the answer to the scope push moves the plan (${same.after} -> ${held.after})`);
  }
  R.res = { fin: { problem: 3.6, plan: 3.75, design: 3.5, evals: 4, exec: 3.9 } };
  check(draftCard(sc, R) === null, 'no card offered when every rewritable card is at or above ' + DRAFT_BELOW);
  R.res.fin.exec = 2; check(draftCard(sc, R) === 'exec', 'offers the explanation when it is lowest');
  check(draftCard({ id: 'x' }, R) === null, 'no offer without the full scenario');
  check(/held at/.test(draftLine({ before: 2, after: 2 })) && /below the first/.test(draftLine({ before: 3, after: 2 })), 'lines for held and lower');
}
console.log(bad ? `redraft: ${bad} of ${n} checks failed` : `redraft: ok (${n} checks)`);
process.exit(bad ? 1 : 0);
