// Blueprint Works' rules, run by works.test.mjs after bundling (core modules import JSON).
import './ls-mock.mjs';
import { PARTS, BRIEFS, LEVELS, PATH_N, SIDE_N, BREAK_N, BREAK_CLEAR, WEAK, WORKS, loadWorks, resetWorks, partById, briefById, briefNow,
  reqChips, emptyDesign, cleanDesign, refDesign, latencyOf, costOf, eventsFor, simulate, starsFor, starsOf, totalStars, levelOpen, briefOpen,
  finishDraft, breakPool, breakCase, judgeBreak, finishBreaks, breakFixes, dayWith, napkinCase, worksLine } from '../../game/src/core/works.js';
import { DRILLS, loadDrills, skillMap, exportText, parseSave } from '../../game/src/core/career.js';
import { kindOf, DRILL_KINDS } from '../../game/src/core/drills.js';
import { ZONES } from '../../game/src/world/zones.js';

const BRANDS = /microsoft|office 365|outlook|excel|google|gmail|salesforce|zendesk|jira|servicenow|snowflake|okta|sharepoint|epic\b|slack|hubspot|workday|sap\b|oracle|openai|anthropic|claude|gpt|aws|azure|pinecone|stripe|twilio|kafka|redis/i;
// Which part answers which weakness: take it out of the working design and that weakness must show up.
const KEY = { retriever: 'no-retrieval', queue: 'no-queue', batch: 'over-budget', gateway: 'no-gateway', fallback: 'no-fallback', pii: 'pii-leak',
  guard: 'no-guard', review: 'no-approval', region: 'no-region', audit: 'no-audit', evals: 'no-evals', llm: 'no-model', tool: 'no-tool' };
const without = (d, id) => ({ path: d.path.map(x => (x === id ? null : x)), side: d.side.map(x => (x === id ? null : x)) });

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  resetWorks(); loadDrills();
  ok(ZONES.find(z => z.id === 'works')?.open === true && ZONES.find(z => z.id === 'works').dir === 'west', 'Blueprint Works is open, west of the city');

  // data
  ok(new Set(PARTS.map(p => p.id)).size === PARTS.length && PARTS.every(p => p.name && p.short && p.does && ['path', 'side'].includes(p.lane)), 'parts are unique, named and placed on a lane');
  ok(PARTS.every(p => p.short.length <= 6), 'part labels fit a slot (six letters at most)');
  ok(BRIEFS.length >= 10 && BRIEFS.length <= 14, `ten to fourteen briefs (${BRIEFS.length})`);
  ok(new Set(BRIEFS.map(b => b.id)).size === BRIEFS.length, 'brief ids are unique');
  ok(LEVELS.length >= 3 && LEVELS.every(L => BRIEFS.filter(b => b.level === L.n).length >= 2), 'three or more levels, each with at least two briefs');
  for (let i = 1; i < BRIEFS.length; i++) ok(BRIEFS[i].level >= BRIEFS[i - 1].level, `${BRIEFS[i].id}: briefs run in level order`);
  ok(BRIEFS.filter(b => b.curve).length >= 2 && BRIEFS.filter(b => b.curve).every(b => b.level === LEVELS.at(-1).n), 'the last level brings mid-design curveballs');
  const avgEv = L => { const bs = BRIEFS.filter(b => b.level === L); return bs.reduce((s, b) => s + eventsFor(briefNow(b, true)).length, 0) / bs.length; };
  ok(avgEv(1) < avgEv(2) && avgEv(2) < avgEv(3) && avgEv(3) <= avgEv(4), `difficulty rises: more events per brief each level (${[1, 2, 3, 4].map(avgEv).map(x => x.toFixed(1)).join(', ')})`);
  for (const b of BRIEFS) {
    const text = [b.company, b.title, b.what, b.volume, ...Object.values(b.say || {}), b.curve?.says || ''].join(' ');
    ok(!BRANDS.test(text), `${b.id}: names no real product or vendor (${(text.match(BRANDS) || [])[0] || ''})`);
    ok(b.reqs.every(r => reqChips(b).length && r), `${b.id}: every requirement has a chip`);
    ok(reqChips(briefNow(b, true)).every(c => typeof c === 'string' && c.length > 5), `${b.id}: requirement chips read as text`);
    ok(b.ref.path.length <= PATH_N && b.ref.side.length <= SIDE_N, `${b.id}: the working design fits the board`);
    ok(b.ref.path.every(id => partById(id)?.lane === 'path') && b.ref.side.every(id => partById(id)?.lane === 'side'), `${b.id}: the working design puts each part on its own lane`);
  }

  // every brief is solvable: its reference design holds every event (with the curveball landed too)
  for (const b of BRIEFS) {
    for (const curved of b.curve ? [false, true] : [false]) {
      const sim = simulate(b, refDesign(b), curved);
      ok(sim.stars === 3 && sim.events.every(e => e.held), `${b.id}${curved ? ' (after the curveball)' : ''}: the working design gets three stars${sim.weak.length ? ': ' + sim.weak.join(', ') : ''}`);
    }
    const sim = simulate(b, refDesign(b), true);
    if (sim.brief.latency) ok(sim.latency.ms <= sim.brief.latency, `${b.id}: the working design is fast enough (${sim.latency.ms} ms of ${sim.brief.latency})`);
    if (sim.brief.maxCost != null) ok(sim.cost.cents <= sim.brief.maxCost, `${b.id}: the working design is under the cap (${sim.cost.cents} of ${sim.brief.maxCost})`);
  }

  // each listed weakness is detected: every part of the working design earns its place
  for (const b of BRIEFS) for (const id of [...b.ref.path, ...b.ref.side]) {
    const sim = simulate(b, without(refDesign(b), id), true);
    ok(sim.stars < 3, `${b.id}: taking out ${id} costs a star`);
    if (KEY[id] && !(id === 'tool' || id === 'llm')) ok(sim.weak.includes(KEY[id]) || (id === 'batch' && sim.weak.includes('no-queue')), `${b.id}: taking out ${id} shows "${WEAK[KEY[id]]?.name}" (${sim.weak.join(', ')})`);
  }
  // specific principles, by name
  const W = (id, d, curved = true) => simulate(briefById(id), d, curved).weak;
  const ref = id => refDesign(briefById(id));
  ok(W('brightkettle', without(ref('brightkettle'), 'queue')).includes('no-queue'), 'no queue: requests drop at the spike');
  ok(W('fernhill', without(ref('fernhill'), 'review')).includes('no-approval'), 'tool write with no human approval is caught');
  ok(W('fernhill', without(without(ref('fernhill'), 'review'), 'guard')).includes('no-guard'), 'untrusted input reaching a write tool is caught');
  ok(W('pinecrest', without(ref('pinecrest'), 'evals')).includes('no-evals'), 'no evals or monitoring: you can\'t prove quality');
  ok(W('larkspur', without(ref('larkspur'), 'pii')).includes('pii-leak'), 'no redaction: personal data reaches the model');
  ok(W('northgate', without(ref('northgate'), 'batch')).includes('over-budget'), 'no batch on an overnight job: over budget');
  ok(W('juniper', without(ref('juniper'), 'region')).includes('no-region') && !W('juniper', without(ref('juniper'), 'region'), false).includes('no-region'), 'the EU curveball adds a residency check only once it lands');
  ok(W('ironbridge', without(ref('ironbridge'), 'cache')).includes('over-budget') && !W('ironbridge', without(ref('ironbridge'), 'cache'), false).includes('over-budget'), 'the cost curveball adds a cost audit only once it lands');
  // the latency cut: the same line, a tighter target. Before it lands the big model is fast enough; after, only a router to
  // a smaller model gets it there, and cutting the queue to save time costs the snow-day spike instead.
  const wf = briefById('wrenfield'), wSlow = without(ref('wrenfield'), 'router');
  ok(briefNow(wf, true).latency === 1500 && briefNow(wf, false).latency === 3000 && wf.curve.latency < wf.latency, 'the latency curveball tightens the live target only once it lands');
  ok(W('wrenfield', wSlow).includes('slow') && !W('wrenfield', wSlow, false).includes('slow'), 'after the latency cut, the big model on every call is too slow; before it, fine');
  ok(reqChips(briefNow(wf, true)).some(c => /1\.5 s/.test(c)) && !reqChips(wf).some(c => /1\.5 s/.test(c)), 'the new target shows as a new chip');
  const noQ = without(wSlow, 'queue');
  ok(latencyOf(wf, noQ).ms < latencyOf(wf, wSlow).ms && W('wrenfield', noQ).includes('no-queue'), 'dropping the queue to save time drops calls at the spike');
  ok(/quality/.test(wf.curve.says) && refDesign(wf).side.includes('evals'), 'the latency cut names the quality trade, and the working design keeps evals to show it');
  // no model at all: the customer asks for an AI agent, but the input is fields and the policy is written down
  const hp = briefById('harrow'), withLlm = d => ({ path: d.path.map(x => (x === 'rules' ? 'llm' : x)), side: d.side });
  const P = (path, side = ['audit']) => cleanDesign({ path, side });
  ok(!hp.ref.path.includes('llm') && hp.ref.path.includes('rules') && BRIEFS.filter(b => b.rules).length === 1, 'one brief is best with no model on the line');
  ok(simulate(hp, withLlm(ref('harrow')), false).stars === 3, 'before the replay lands, a model on the line holds');
  ok(W('harrow', withLlm(ref('harrow'))).join() === 'model-for-rules', 'after it, a model making a rule\'s decision is the one weakness');
  ok(W('harrow', P(['gateway', 'rules', 'llm', 'review', 'tool'])).includes('model-for-rules') && W('harrow', P(['gateway', 'llm', 'rules', 'review', 'tool'])).includes('model-for-rules'), 'a model next to the rules, before the write, still changes decisions');
  const letter = simulate(hp, P(['gateway', 'rules', 'review', 'tool', 'llm']), true);
  ok(letter.stars === 3 && letter.extra.join() === 'llm', 'a model after the write decides nothing: it holds, and is listed as not needed');
  ok(W('harrow', without(ref('harrow'), 'rules')).includes('no-model') && W('harrow', P(['gateway', 'review', 'tool', 'rules'])).includes('no-tool'), 'nothing deciding, or deciding after the write, is caught');
  ok(W('harrow', P(['rules', 'gateway', 'review', 'tool'])).includes('no-gateway'), 'the gateway has to come before the rules');
  ok(!reqChips(hp).some(c => /same decision/.test(c)) && reqChips(briefNow(hp, true)).some(c => /same decision/.test(c)), 'the replay shows as a new chip');
  ok(!/no model|plain code|rules check/i.test([hp.title, hp.what, hp.volume, hp.curve.says].join(' ')), 'the brief doesn\'t give the answer away');
  for (const b of BRIEFS.filter(x => !x.rules)) {
    const sw = { path: b.ref.path.map(x => (x === 'llm' ? 'rules' : x)), side: b.ref.side };
    ok(simulate(b, sw, true).weak.includes('no-model'), `${b.id}: a rules check can't do the model's job here`);
    if (b.ref.path.length < PATH_N) { const x = simulate(b, { path: ['rules', ...b.ref.path], side: b.ref.side }, true); ok(x.stars === 3 && x.extra.includes('rules'), `${b.id}: an extra rules check breaks nothing and is listed as not needed`); }
  }
  // order matters on the path
  const swap = (d, a, b2) => ({ path: d.path.map(x => (x === a ? b2 : x === b2 ? a : x)), side: d.side });
  ok(W('fernhill', swap(ref('fernhill'), 'review', 'tool')).includes('no-approval'), 'review after the write does not count');
  ok(W('larkspur', swap(ref('larkspur'), 'pii', 'llm')).includes('pii-leak'), 'redaction after the model is too late');
  ok(W('pinecrest', swap(ref('pinecrest'), 'retriever', 'llm')).includes('no-retrieval'), 'a retriever after the model does not ground it');
  // parts in the wrong place hurt
  const add = (d, id, at) => { const p = d.path.filter(Boolean); p.splice(at, 0, id); return cleanDesign({ path: p, side: d.side }); };
  ok(W('tidewater', add(ref('tidewater'), 'cache', 0)).includes('cache-leak'), 'a cache on account answers leaks one customer\'s answer to another');
  ok(!W('marrow', ref('marrow')).includes('cache-leak'), 'a cache on answers that are the same for everyone is fine');
  ok(W('brightkettle', add(ref('brightkettle'), 'batch', 0)).includes('batch-live'), 'a batch worker on a live chat is caught');
  ok(W('pinecrest', add(ref('pinecrest'), 'review', 2)).includes('review-live'), 'a person reading every live answer is caught');
  ok(!W('saltmarsh', ref('saltmarsh')).includes('slow'), 'review in front of a write keeps the live reply fast');
  const slow = without(ref('tidewater'), 'router');
  ok(W('tidewater', slow).includes('slow') && latencyOf(briefById('tidewater'), slow).ms > 1800, 'a big model on every live reply is too slow; the router buys the time back');
  ok(W('pinecrest', emptyDesign()).includes('no-model') && simulate(briefById('pinecrest'), emptyDesign()).stars === 1, 'an empty board earns one star and says nothing answers');
  ok(W('fernhill', without(ref('fernhill'), 'tool')).includes('no-tool'), 'a job that must change a system needs a tool write');
  // every weakness can be shown by some design
  const shown = new Set();
  for (const b of BRIEFS) {
    for (const id of [...b.ref.path, ...b.ref.side]) simulate(b, without(refDesign(b), id), true).weak.forEach(w => shown.add(w));
    for (const c of breakPool().filter(x => x.brief === b.id)) shown.add(c.w);
  }
  [simulate(briefById('pinecrest'), emptyDesign()), simulate(briefById('tidewater'), slow), simulate(briefById('pinecrest'), add(ref('pinecrest'), 'review', 2))].forEach(s => s.weak.forEach(w => shown.add(w)));
  { const m = refDesign(briefById('marrow')), p = m.path.filter(x => x && x !== 'pii'); p.splice(1, 0, 'pii'); simulate(briefById('marrow'), { path: p, side: m.side }, true).weak.forEach(w => shown.add(w)); }
  ok(Object.keys(WEAK).every(w => shown.has(w)), `every weakness can come up (missing: ${Object.keys(WEAK).filter(w => !shown.has(w)).join(', ')})`);
  ok(Object.values(WEAK).every(w => w.name && w.lesson.length > 60), 'every weakness teaches a principle');
  // each break says what happened, where
  const s1 = simulate(briefById('cobalt'), emptyDesign(), true);
  ok(s1.events.every(e => e.name && e.what) && s1.events.flatMap(e => e.breaks).every(x => x.text && x.lesson && x.at), 'every event and break comes with words and a place it failed');
  ok(starsFor(0) === 3 && starsFor(1) === 2 && starsFor(2) === 1 && starsFor(7) === 1, 'stars: none missing 3, one 2, more 1');

  // the meters
  const tw = briefById('tidewater');
  ok(costOf(tw, ref('tidewater')).cents < costOf(tw, without(ref('tidewater'), 'router')).cents, 'a router cuts the model\'s share of the bill');
  ok(latencyOf(tw, ref('tidewater')).ms < latencyOf(tw, without(ref('tidewater'), 'router')).ms, 'a router makes the live reply faster');
  // a design keeps each part once and on its own lane
  const cd = cleanDesign({ path: ['llm', 'llm', 'evals', 'nope', 'queue'], side: ['queue', 'evals', 'evals'] });
  ok(cd.path.filter(Boolean).join() === 'llm,queue' && cd.side.filter(Boolean).join() === 'evals' && cd.path.length === PATH_N && cd.side.length === SIDE_N, 'a design keeps each part once, on its own lane');

  // levels and saved state
  ok(levelOpen(1) && !levelOpen(2) && briefOpen('pinecrest') && !briefOpen('fernhill'), 'level 1 is open; level 2 waits');
  const before = DRILLS.hist.length;
  const o1 = finishDraft('pinecrest', refDesign(briefById('pinecrest')));
  ok(o1.stars === 3 && o1.best && starsOf('pinecrest') === 3, 'a finished design keeps its stars');
  ok(DRILLS.hist.length === before + 1 && DRILLS.hist.at(-1).kind === 'works' && DRILLS.hist.at(-1).tag === 'practice', 'it is kept as practice');
  ok(!(skillMap().find(s => s.id === 'design').level > 0), 'a finished draft is no evidence of system design: a defended one is (worksreview.cases.mjs)');
  ok(kindOf('works')?.label === 'Blueprint Works' && !DRILL_KINDS.some(k => k.id === 'works'), 'works is a practice kind, not a five-minute drill');
  finishDraft('pinecrest', emptyDesign());
  ok(starsOf('pinecrest') === 3 && WORKS.briefs.pinecrest.tries === 2, 'a worse run keeps the best stars');
  ok(!levelOpen(2), 'one brief with two stars does not open the next level');
  finishDraft('brightkettle', without(refDesign(briefById('brightkettle')), 'evals'));
  ok(starsOf('brightkettle') === 2 && levelOpen(2) && briefOpen('fernhill') && !levelOpen(3), 'two briefs with two stars or more open the next level');
  ok(totalStars() === 5 && /5 of 42 stars/.test(worksLine()), `the board counts stars (${worksLine()})`);
  loadWorks(); ok(starsOf('pinecrest') === 3 && starsOf('brightkettle') === 2, 'stars survive a reload');
  const ps = parseSave(exportText()); ok(ps.ok && ps.data.drills.some(d => d.kind === 'works'), 'the save file keeps Works results');

  // Find the Break
  const pool = breakPool();
  ok(pool.length >= 20, `a pool of flawed designs (${pool.length})`);
  ok(pool.every(c => c.design.path[c.answer] === c.at && c.text && c.lesson), 'every case points at a placed part that fails');
  ok(pool.every(c => c.design.path.filter(Boolean).length >= 2), 'every case has at least two parts to choose between (no free answers)');
  let oneOk = true; for (let sd = 1; sd <= 3000; sd++) if (breakCase(sd).some(c => c.design.path.filter(Boolean).length < 2)) { oneOk = false; break; }
  ok(oneOk, 'no seeded round deals a one-part line');
  const swp = pool.filter(c => c.flaw === 'swap');
  ok(swp.length === 1 && swp[0].at === 'llm' && /plain rules/.test(judgeBreak(swp[0], swp[0].answer).flaw), 'one case is a model doing a rule\'s job, and it says so');
  ok(new Set(pool.map(c => c.at)).size >= 4, `the part that fails first varies (${[...new Set(pool.map(c => c.at))].join(', ')})`);
  ok(pool.some(c => c.at !== c.part), 'often the part that fails is not the part that was missing');
  const c1 = breakCase(9);
  ok(JSON.stringify(c1) === JSON.stringify(breakCase(9)) && c1.length === BREAK_N && new Set(c1.map(c => c.brief)).size === BREAK_N, 'a round is four seeded cases from four briefs');
  let varied = 0; for (let sd = 1; sd < 40; sd++) if (new Set(breakCase(sd).map(c => c.at)).size >= 2) varied++;
  ok(varied >= 36, `rounds mix which part fails (${varied} of 39)`);
  ok(judgeBreak(c1[0], c1[0].answer).ok && !judgeBreak(c1[0], (c1[0].answer + 1) % PATH_N).ok, 'the right slot is right, another is not');
  const picks = c1.map((c, i) => (i === 0 ? (c.answer + 1) % PATH_N : c.answer));
  const fb = finishBreaks(9, picks);
  ok(fb.right === BREAK_CLEAR && fb.cleared && WORKS.breaks.tries === 1 && WORKS.breaks.best === 3, 'three of four clears a round, and it is counted');
  // the fix: every option is run for a whole day, and only one of them holds
  { let kinds = new Set(), at = new Set(), tell = 0, moves = 0; pool.forEach((c, i) => { const F = breakFixes(c, i * 17 + 3), b = briefById(c.brief), holds = F.options.map(o => dayWith(c, o.d).every(e => e.held));
      ok(F.options.length === 3 && new Set(F.options.map(o => o.text)).size === 3 && holds.filter(Boolean).length === 1 && holds[F.answer], `${c.brief} ${c.flaw} ${c.part}: three fixes, and only the right one makes the day hold`);
      at.add(F.answer); kinds.add(c.flaw); if (/^(Move|Take)/.test(F.options[F.answer].text)) { moves++; if (F.options.filter(o => /^(Move|Take)/.test(o.text)).length === 1) tell++; } void b; });
    ok(at.size === 3 && kinds.size >= 3 && tell / moves < 0.2, `the right fix moves about, and its wording is no clue (${tell} of ${moves} stand alone)`); }
  { const fx = c1.map((c, i) => breakFixes(c, 9 + i).answer), all = c1.map(c => c.answer); ok(finishBreaks(9, all, fx).right === 4, 'found and fixed: four of four'); ok(finishBreaks(9, all, fx.map(x => (x + 1) % 3)).right === 0, 'found but not fixed does not count'); }
  // redaction has to come before anything that keeps the text
  { const m = briefById('marrow'), R = refDesign(m), p = R.path.filter(Boolean).filter(x => x !== 'pii'); p.splice(1, 0, 'pii'); const o = simulate(m, { path: p, side: R.side }, true); ok(o.weak.includes('raw-cache') && o.stars < 3, 'a cache in front of the redaction step keeps raw names'); }
  // the napkin board: the right answer's place among the figures gives nothing away
  { const at = {}; for (let sd = 1; sd < 3000; sd++) { const n = napkinCase(sd), v = n.options.map(o => +String(o).replace(/[^\d.]/g, '')), k = v.filter(x => x < v[n.answer]).length; const t = at[n.mode] = at[n.mode] || [0, 0, 0, 0]; t[k]++; if (n.options.length !== 4 || new Set(n.options).size !== 4) ok(false, `napkin ${sd}: four different figures`); }
    for (const [mode, t] of Object.entries(at)) ok(t.every(x => x / t.reduce((a, b) => a + b) > 0.15), `napkin ${mode}: the right one is smallest to largest in turn (${t})`); }
  ok(fb.res.every(r => r.flaw && r.lesson), 'each case says what the flaw was and why it matters');

  // corrupt state loads clean
  globalThis.localStorage.setItem('fdeg2.works', JSON.stringify({ briefs: { nope: { stars: 3 }, pinecrest: { stars: 'x', tries: -1 }, larkspur: { stars: 9 } }, breaks: 5 }));
  loadWorks(); ok(!WORKS.briefs.nope && starsOf('pinecrest') === 0 && starsOf('larkspur') === 3 && WORKS.breaks.tries === 0, 'bad saved state is cleaned on load');
  resetWorks(); ok(totalStars() === 0, 'reset clears the board');
  return n;
}
