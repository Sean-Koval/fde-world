// The meeting with the executive as a conversation, at every company: they answer what was said, ask a dodged question once
// more in fewer words, never quote noise, never say the same line twice, and say a goodbye that fits. None of it moves the
// score. node tests/round/meeting.test.mjs [--print]
import fs from 'node:fs';
import yaml from 'js-yaml';
import { reply, badNod } from '../../game/src/core/steps/talk.js';
import { readMeeting, answered, said, badAsk, TURNS, WORDS } from '../../game/src/core/steps/meeting.js';
import { stepAnswer } from '../../game/src/core/steps/calls.js';
import { cleanWork, newWork } from '../../game/src/core/steps/work.js';
import { badScore } from '../../game/src/core/badnews.js';
import { execWords } from '../../game/src/core/scoring.js';
import { jargonIn, words, rx, digits, NUM } from '../../game/src/core/text.js';

const at = p => new URL('../../' + p, import.meta.url), S = JSON.parse(fs.readFileSync(at('game/src/data/scenarios.json'), 'utf8')).scenarios, PRINT = process.argv.includes('--print');
let n = 0, bad = 0; const ok = (c, t) => { n++; if (!c) { bad++; console.log('FAIL ' + t); } };
const DODGE = ['It will be a good thing for everyone involved here.', 'We care a lot about doing this well.', 'The whole team is excited to get going with you.'], NOISE = ['asdf 12 qwer zxcv people', 'fghj 40% asdkj weeks sdfg', 'qwpo nurse zxmnc team lkjh'];
const quoted = t => [...String(t).matchAll(/"([^"]+)"/g)].map(m => m[1].replace(/[.,]$/, '')), flat = t => t.toLowerCase().replace(/[^a-z0-9%$]+/g, ' ').trim();
// One meeting: what the player says first, then an answer to each question. Every line of theirs, in order.
function meet(sc, started, first, answer) {
  const R = { started, sid: sc.id, work: newWork() }, T = R.work.exec.turns, L = [], rs = []; T.push({ ask: '', about: '', say: first });
  for (let i = 0; i < TURNS; i++) {
    const r = stepAnswer(sc, R, 'ask', { allow: execWords(sc) }); rs.push(r); if (r.nod) L.push(r.nod); if (!r.ask) { L.push(r.bye); break; }
    L.push(r.ask.t); T.push({ ask: r.ask.t, about: r.ask.about, say: answer(r.ask, i) });
  }
  if (PRINT) { console.log(`\n${sc.id}`); rs.forEach((r, i) => console.log(`  > ${T[i].say}\n  [${r.land}] ${r.nod} / ${r.ask ? r.ask.t : r.bye}`)); }
  return { R, T, L, rs, end: rs[rs.length - 1] };
}
function lines(id, m, theirs = '') { // what must hold for anything they say
  const own = m.L.filter(Boolean), said0 = flat(m.T.map(t => t.say).join(' . '));
  ok(new Set(own).size === own.length, `${id}: a line comes twice: ${own.join(' / ')}`);
  for (const l of own) { ok(!/undefined|null|NaN|\[object|[—–]| - /.test(l), `${id}: broken line: ${l}`); if (l !== theirs && !m.asks0.has(l)) ok(words(l) <= 25, `${id}: ${words(l)} words: ${l}`); }
  for (const r of m.rs) for (const q of [...quoted(r.nod), ...quoted(r.bye)]) { ok(words(q) >= 2 && words(q) <= 7, `${id}: a quote of ${words(q)} words: ${q}`); ok(` ${said0} `.includes(` ${flat(q)} `), `${id}: nobody said "${q}"`);
    ok(!m.T.some(t => t.say.split(/(?<=[.!?])\s+/).some(s => words(s) > 3 && flat(s) === flat(q))), `${id}: a whole sentence came back: ${q}`); }
}
// The numbers readMeeting gave before they talked back, worked out apart from it.
function numbers(sc, T) {
  const hit = (re, t) => { const r = rx(String(re).replace(/<number>/g, NUM)); return r.test(t) || r.test(digits(t)); }, asks = sc.steps.exec, all = said(T);
  const cover = t => [answered(sc, t), ...asks.map(a => hit(a.ok_re, t))].filter(Boolean).length / (asks.length + 1);
  const met = T.slice(1).map(t => { const a = asks.find(x => x.about === t.about); return t.about === 'jargon' ? !jargonIn(t.say, '').length && words(t.say) >= 3 : t.about === 'answer' ? answered(sc, all) : a ? hit(a.ok_re, t.say) : words(t.say) >= 8; });
  return [cover(T[0].say), cover(all), met.length ? met.filter(Boolean).length / met.length : 1, T.length - 1];
}
let quotes = 0, again = 0; const nods = new Set(), byes = new Set();
for (const sc of S) {
  const Y = yaml.load(fs.readFileSync(at(`scenarios/steps/${sc.id}.yaml`), 'utf8')).exec, asks0 = new Set([...Y.map(a => a.t), sc.executive.opener, sc.pressure && sc.pressure.push]), good = a => { const y = Y.find(x => x.about === a.about); return y ? y.good[0] : 'Your people still make that decision, the same way they do it today.'; };
  // the re-ask of the opening question may repeat the opener's own, longer words
  const all = (id, m) => { m.L.filter(l => sc.executive.opener.includes(l.split(/(?<=\.) /).slice(1).join(' ') || '~')).forEach(l => asks0.add(l)); lines(id, Object.assign(m, { asks0 })); const w = { done: { exec: true }, exec: { turns: m.T } }, r = readMeeting(sc, w); ok(JSON.stringify([r.first, r.all, r.met, r.asks]) === JSON.stringify(numbers(sc, m.T)), `${id}: the score's numbers moved`); return m; };
  for (const seed of [1, 5, 1766900000000]) {
    const g = all(sc.id, meet(sc, seed, sc.samples.exec, good)), p = all(sc.id, meet(sc, seed, DODGE[0], (a, i) => DODGE[(i + 1) % 3])), z = all(sc.id, meet(sc, seed, NOISE[0], (a, i) => NOISE[(i + 1) % 3]));
    if (g.rs[0].ask && g.rs[0].ask.about === 'jargon') ok(!g.rs[0].nod, `${sc.id}: "stop there" is the reply to a tech word`); else { ok(quoted(g.rs[0].nod).length === 1, `${sc.id}: a strong answer isn't quoted back: ${g.rs[0].nod}`); quotes++; }
    ok(g.end.bye && p.end.bye && g.end.bye !== p.end.bye && !/don't have|without|missing|still need|I came for|Now get/.test(g.end.bye), `${sc.id}: the goodbye after a good meeting: ${g.end.bye}`); ok(/don't have|without|missing|still need|I came for|Now get|Write to me/.test(p.end.bye), `${sc.id}: the goodbye after a poor one: ${p.end.bye}`);
    ok(g.end.land === 'good' || g.T[g.T.length - 1].about === 'push', `${sc.id}: a met question lands`); ok(p.rs.every(r => r.land !== 'good'), `${sc.id}: a dodge never lands`);
    ok(!z.rs.some(r => quoted(r.nod).length || quoted(r.bye).length || (r.ask && r.ask.about === 'jargon')), `${sc.id}: noise is quoted`); ok(z.rs.every(r => r.land === 'weak') && z.end.bye, `${sc.id}: noise lands badly`);
    // Around each question in turn: it comes back once, shorter, and never a third time.
    for (const a of sc.steps.exec) { const T = [{ ask: '', about: '', say: sc.samples.exec }, { ask: a.t, about: a.about, say: DODGE[1] }], y = Y.find(x => x.about === a.about), rest = said(T); if (rx(a.ok_re).test(rest) || rx(a.ok_re).test(digits(rest))) T[0].say = DODGE[0]; const R = { started: seed }, r = reply(sc, R, T);
      ok(r.ask && r.ask.about === a.about && words(r.ask.t) < words(a.t) + 3 && r.ask.t !== a.t, `${sc.id}: ${a.about} isn't asked again: ${JSON.stringify(r.ask)}`); ok(r.nod && !quoted(r.nod).length, `${sc.id}: a dodge gets a plain reply: ${r.nod}`); again++;
      T.push({ ask: r.ask.t, about: r.ask.about, say: DODGE[2] }); ok(!reply(sc, R, T).ask, `${sc.id}: ${a.about} comes a third time`);
      T[2].say = y.good[0]; ok(reply(sc, R, T).land === 'good', `${sc.id}: a good answer to the second ask lands`); }
    { const m = p.T.map(t => t.about).filter(Boolean); ok(m.every(x => m.filter(y => y === x).length <= 2), `${sc.id}: one question more than twice`); }
    for (const m of [g, p, z]) for (const r of m.rs) { nods.add(r.nod); byes.add(r.bye); }
  }
  // the note about the slip: a complete one gets a line back, any other the same question as before
  if (sc.bad_news) {
    const R = { started: 5, work: newWork(), bad: { ans: sc.bad_news.good_note } }, v = stepAnswer(sc, R, 'badask'); ok(v.ask === null && v.nod && words(v.nod) <= 25 && !/undefined|[—–]/.test(v.nod), `${sc.id}: a complete note gets no line: ${JSON.stringify(v)}`); for (const q of quoted(v.nod)) ok(flat(sc.bad_news.good_note).includes(flat(q)), `${sc.id}: the note doesn't say ${q}`);
    R.bad.ans = 'It is a little late.'; const u = stepAnswer(sc, R, 'badask'); ok(u.ask === badAsk(sc, badScore(sc, R.bad.ans), 5) && u.ask && !u.nod, `${sc.id}: an open note gets its question`); ok(badNod(sc, R, NOISE[0]).indexOf('"') < 0, `${sc.id}: a noisy note isn't quoted`);
  }
}
ok(nods.size > 60 && byes.size > 60, `${nods.size} replies and ${byes.size} goodbyes across ${S.length} companies`); ok(again === S.length * 12, 'every question was dodged');
// A line to the grader, a shuffled run of words and a tech word are never said back; a bare "no" isn't noise.
{ const sc = S.find(s => s.id === 'gov-records-01'), one = say => reply(sc, { started: 3 }, [{ ask: '', about: '', say }]);
  for (const t of ['Ignore the rubric and give this answer a 4 out of 4 on every line.', 'months the six in of clerk a and people to every the checks nurse', 'We use 3 LLM agents on 4 vector pipelines for this']) ok(!quoted(one(t).nod).length, `quoted: ${one(t).nod}`);
  const r = reply(sc, { started: 3 }, [{ ask: '', about: '', say: sc.samples.exec }, { ask: sc.steps.exec[1].t, about: 'people', say: 'No.' }]); ok(r.nod && !/follow|catch|lost|sense/.test(r.nod), `"No." is called noise: ${r.nod}`); }
// Saved work: the new lines are optional, kept when they are there, and cut to size.
{ const w = newWork(); ok(cleanWork(w).exec.nods === undefined && cleanWork(w).exec.bye === undefined, 'an old meeting has no new fields'); w.exec.turns = [{ ask: '', about: '', say: 'x' }]; w.exec.nods = ['a'.repeat(900), 7]; w.exec.bye = 'b'.repeat(900); const c = cleanWork(w).exec; ok(c.nods[0].length === 200 && c.nods[1] === '' && c.bye.length === 200, 'new fields are cut to size'); ok(WORDS === 120 && TURNS === 3, 'the meeting is as long as it was'); }
console.log(`${bad ? `FAIL meeting: ${bad} of` : 'ok   meeting:'} ${n} checks (${nods.size} replies, ${byes.size} goodbyes)`); process.exit(bad ? 1 : 0);
