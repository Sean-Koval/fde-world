// Decomposition Docks' rules, run by docks.test.mjs after bundling (core modules import JSON).
import './ls-mock.mjs';
import { PUZZLES, LEVELS, DRILL_N, DOCKS, loadDocks, resetDocks, puzzleById, finishSail, markDefended, defendedFor, starsFor, totalStars,
  levelOpen, clearedCount, nextPuzzle, docksLine, drillSet, finishDrill, BOTH } from '../../game/src/core/docks.js';
import { makeVoyage, bestPlan, bringNews, sail, judge, locked, crateIn, mustSail, toldFacts, answerTo, depsOf, factOf, changeSet, defendQs, RULES } from '../../game/src/core/docks-plan.js';
import { cutVoyage, wellCut, cutRight, wayParts, wayDays, REST } from '../../game/src/core/docks-plan.js';
import { CUTS } from '../../game/src/core/docks-cuts.js';
import { stronger, lostDays, lostLine } from '../../game/src/core/docks-better.js';
import { tell, starLines, verdict, wrongLine, chainLine, lastWord } from '../../game/src/core/docks-tell.js';
import { BOTS, playBot, byChain } from '../../game/src/core/docks-bots.js';
import { rng, shuffled } from '../../game/src/core/side.js';
import { DRILLS, loadDrills, skillMap, SKILLS, exportText, parseSave } from '../../game/src/core/career.js';
import { kindOf, DRILL_KINDS } from '../../game/src/core/drills.js';
import { ZONES } from '../../game/src/world/zones.js';

const BRANDS = /microsoft|office 365|outlook|excel\b|ms word|google|gmail|salesforce|zendesk|jira|servicenow|snowflake|okta|sharepoint|epic\b|slack|hubspot|workday|sap\b|oracle|openai|anthropic|claude|gpt|aws|azure/i;
const BINS = ['now', 'later', 'blocked', 'opt'];

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  resetDocks(); loadDrills();
  const z = ZONES.find(x => x.id === 'docks');
  ok(z && z.open === true && z.dir === 'south', 'the Docks are open, south of the city');

  /* ---------- the jobs ---------- */
  ok(PUZZLES.length === 12 && new Set(PUZZLES.map(p => p.id)).size === 12, 'twelve jobs with ids of their own');
  ok(PUZZLES.map(p => p.id).join() === 'invoices,telecom,claims,nda,clinic,kyc,returns,freight,outages,priorauth,crew,county', 'the jobs keep the ids that old saves use');
  ok(LEVELS.length === 4 && LEVELS.every(l => PUZZLES.filter(p => p.level === l.n).length === 3), 'four levels of three jobs');
  ok(PUZZLES.every((p, i) => i === 0 || p.level >= PUZZLES[i - 1].level), 'jobs are listed in level order');
  for (const p of PUZZLES) {
    const ids = p.crates.map(c => c.id), fids = p.facts.map(f => f.id);
    const text = [p.company, p.job, p.brief, ...p.crates.flatMap(c => [c.short, c.label, c.text, ...['after', 'redo', 'harm'].flatMap(k => Object.values(c[k]))]), ...p.facts.flatMap(f => [f.who, f.says, f.q, f.quiet, ...Object.values(f.set).map(s => s.why)]), ...p.changes.flatMap(c => [c.who, c.says]), ...p.chat.flatMap(c => [c.q, c.says])].filter(Boolean).join(' ');
    ok(!BRANDS.test(text), `${p.id}: names no real product or company (${(text.match(BRANDS) || [])[0] || ''})`);
    ok(!/[\u2013\u2014]/.test(text), `${p.id}: no dashes in the copy`);
    ok(new Set(ids).size === ids.length && ids.length >= 11, `${p.id}: at least eleven crates with ids of their own`);
    ok(p.crates.every(c => c.label.length <= 40 && c.short.length <= 16 && c.days >= 1 && c.days <= 9 && BINS.includes(c.bin) && ['us', 'them', 'wait'].includes(c.who) && c.text.length > 10), `${p.id}: crates fit (label 40, short name 16), take 1 to 9 days, and say why they go where they go`);
    ok(p.crates.every(c => ['after', 'redo', 'harm'].every(k => Object.entries(c[k]).every(([on, why]) => ids.includes(on) && on !== c.id && why.length > 8))), `${p.id}: everything a crate needs is a real crate, with a reason`);
    ok(['now', 'later', 'blocked'].every(b => p.crates.some(c => c.bin === b)) && ['us', 'them', 'wait'].every(w => p.crates.some(c => c.who === w)), `${p.id}: something for every place and every lane`);
    ok(p.facts.length >= 5 && p.facts.every(f => f.q.endsWith('?') && f.says.length > 25 && f.quiet && Object.keys(f.set).length && Object.entries(f.set).every(([id, s]) => ids.includes(id) && (s.days || (s.bin && s.why && s.bin !== p.crates.find(c => c.id === id).bin)))), `${p.id}: at least five facts, and each one really changes a crate`);
    ok(p.facts.some(f => Object.values(f.set).some(s => s.bin === 'now')) && p.facts.some(f => Object.values(f.set).some(s => s.bin === 'later' || s.bin === 'blocked')), `${p.id}: facts put crates on the ship and take them off it`);
    ok(p.changes.length >= 2 && p.changes.every(c => c.who && c.says.length > 30 && (c.set || fids.includes(c.from)) && Object.keys(changeSet(p, c)).every(id => ids.includes(id))), `${p.id}: at least two changes that can land at sea`);
    ok(p.level < 3 || p.chat.length >= 2, `${p.id}: idle questions beside the ones that matter`);
    // nothing goes round in a circle, whatever is on board
    const seen = {}, circle = id => { if (seen[id] === 1) return true; if (seen[id] === 2) return false; seen[id] = 1; const c = p.crates.find(x => x.id === id); const bad = ['after', 'redo', 'harm'].some(k => Object.keys(c[k]).some(circle)); seen[id] = 2; return bad; };
    ok(!ids.some(circle), `${p.id}: no two crates wait for each other`);
  }

  /* ---------- a voyage ---------- */
  const SEEDS = [1, 2, 3, 4, 5, 6].map(k => k * 7919);
  const sums = [0, 0, 0, 0, 0], many = {};
  for (const p of PUZZLES) {
    const R = RULES[p.level], answers = new Set(); let news = 0;
    for (const sd of SEEDS) {
      const v = makeVoyage(p.id, sd), must = mustSail(v), t = `${p.id}/${sd}`;
      if (sd === SEEDS[0]) ok(JSON.stringify(makeVoyage(p.id, sd)) === JSON.stringify(v), `${t}: the same seed is the same voyage`);
      answers.add(v.crates.map(c => c.id + c.bin).sort().join()); news += !!v.change; sums[p.level] += v.crates.length;
      ok(v.facts.length === R.facts && toldFacts(v).length === R.facts - R.hidden, `${t}: the right number of facts, some to be asked for at the later levels`);
      ok(v.crates.filter(c => c.moved).length >= 2, `${t}: at least two crates are somewhere else than usual`);
      ok(v.crates.filter(c => c.bin !== 'now').length >= 3 && must.length >= 4, `${t}: at least four crates sail and three don't`);
      if (R.asks) ok(v.hidden.every(id => v.asks.some((a, k) => a.f === id && answerTo(v, k).says === factOf(p, id).says)) && v.asks.length > R.asks && v.asks.filter(a => a.quiet).every(a => !v.facts.includes(a.f)), `${t}: every hidden fact can be asked for, and there are more questions than you may ask`);
      else ok(!v.asks.length && !v.hidden.length, `${t}: nothing hidden at levels 1 and 2`);
      const plan = bestPlan(v).order, S = sail(v, plan), bins = Object.fromEntries(v.crates.map(c => [c.id, c.bin === 'opt' ? 'later' : c.bin])), o = judge(v, bins, S);
      ok(o.stars === 3 && !S.snags && S.end === v.best && v.deadline === v.best + R.slack, `${t}: the best plan earns three stars with ${R.slack} days to spare`);
      ok(must.every(id => S.done[id] <= S.end) && S.over, `${t}: everything on board gets finished`);
      const lanes = ['us', 'them'].every(l => { const its = S.items.filter(i => i.lane === l).sort((a, b) => a.start - b.start); return its.every((x, i) => !i || x.start >= its[i - 1].end); });
      ok(lanes, `${t}: your crew and their people do one thing at a time`);
      ok(must.every(id => depsOf(v, id).every(d => S.done[d.on] <= Math.min(...S.items.filter(i => i.id === id).map(i => i.start)))), `${t}: nothing starts before what it needs`);
      // each kind of mistake costs its own star
      const drop = must[must.length - 1], left = judge(v, { ...bins, [drop]: 'later' }, sail(v, plan.filter(x => x !== drop)));
      ok(!left.working && !left.onDay && left.lost.includes(drop) && left.stars <= 1, `${t}: leaving "${drop}" behind loses the working release and the day`);
      const wrong = v.crates.filter(c => c.bin === 'later').slice(0, 2).map(c => c.id);
      if (wrong.length === 2) ok(!judge(v, { ...bins, [wrong[0]]: 'now', [wrong[1]]: 'now' }, sail(v, [...plan, ...wrong])).cargo, `${t}: two crates that could wait lose the cargo star`);
      const stop = v.crates.find(c => c.bin === 'blocked');
      if (stop) { const j = judge(v, { ...bins, [stop.id]: 'now' }, sail(v, [...plan, stop.id])); ok(!j.cargo && !j.onDay && (j.harm.some(h => h.stop) || j.stuck.length), `${t}: a crate nobody agreed to is stopped, and costs two stars`); }
      const qs = defendQs(v, plan);
      ok(qs.length === 2 && qs.every(q => q.options.length >= 3 && new Set(q.options).size === q.options.length && q.options[q.answer]), `${t}: two questions about this voyage, each with one right answer`);
      for (const q of qs) (many[q.answer] ??= []).push(q.options[q.answer].length === Math.max(...q.options.map(x => x.length)));
    }
    ok(answers.size >= 4, `${p.id}: the right answer is different from voyage to voyage (${answers.size} of ${SEEDS.length})`);
    ok(p.level === 1 ? news === 0 : p.level === 2 || news === SEEDS.length, `${p.id}: news at sea only at the levels that say so (${news})`);
  }
  ok(sums[4] > sums[1], 'later levels have more crates to sort');
  ok(!!makeVoyage('invoices', 3, { change: true }).change, 'a job you have sailed clean can bring news even at level 1');
  const all = Object.values(many).flat();
  ok(Object.keys(many).length === 4 && all.filter(Boolean).length / all.length < 0.45, 'the right reason turns up in every place, and isn\'t given away by its length');

  /* ---------- the order matters ---------- */
  {
    const p = puzzleById('invoices'), v = makeVoyage('invoices', 11), must = mustSail(v), best = bestPlan(v).order;
    const pair = must.flatMap(id => depsOf(v, id).map(d => ({ id, ...d })));
    ok(['after', 'redo', 'harm'].every(k => pair.some(x => x.kind === k)), 'the three ways to need a crate are all in the first job');
    const back = (a, b) => { const o = best.filter(x => x !== b); o.splice(o.indexOf(a) + 1, 0, b); return o; };
    const redo = pair.find(x => x.kind === 'redo'), harm = pair.find(x => x.kind === 'harm');
    const late = [...best.filter(x => x !== redo.on), redo.on], S1 = sail(v, late), twice = S1.redo.find(x => x.id === redo.id); ok(!twice || S1.items.find(i => i.id === redo.id).end - S1.items.find(i => i.id === redo.id).start === 2 * crateIn(v, redo.id).days, 'work done twice takes twice as long');
    let twices = 0; for (const x of PUZZLES) for (const sd of SEEDS) { const w = makeVoyage(x.id, sd), m = mustSail(w), d = m.flatMap(id => depsOf(w, id).map(y => ({ id, ...y }))).find(y => y.kind === 'redo'); if (d) twices += sail(w, [...bestPlan(w).order.filter(y => y !== d.on), d.on]).redo.some(y => y.on === d.on); }
    ok(twices > 10, `work started before its measure was agreed is done twice (${twices} voyages)`);
    const S2 = sail(v, [...best.filter(x => x !== harm.on), harm.on]); ok(S2.harm.some(x => x.id === harm.id && x.why), 'people using something unmeasured is caught, with what it caused');
    const S3 = sail(v, best.slice().reverse()); ok(S3.snags > 0 && S3.end > v.best, 'loading backwards costs days');
    const S4 = sail(v, best.filter(x => x !== 'access')); ok(S4.stuck.some(x => x.on === 'access'), 'a crate whose need stayed ashore can never be finished');
    const [A, B] = [sail(v, back(harm.id, harm.on), { sight: 'aboard' }), sail(v, best, { sight: 'none' })];
    ok(!A.redo.length && !A.harm.length && B.end <= v.best, 'the chart you plan on doesn\'t tell you about work done twice or done too early');
    void p;
  }
  // whatever anyone loads, the days end and the words make sense
  {
    const r = rng(5); let worst = 0, words = 0;
    for (const p of PUZZLES) for (let s = 1; s <= 8; s++) {
      let v = makeVoyage(p.id, s * 131), at = null; const o = shuffled(r, v.crates.map(c => c.id)).slice(0, 3 + Math.floor(r() * v.crates.length));
      if (v.change) { at = sail(v, o, { until: v.newsDay }); v = bringNews(v, at); }
      const S = sail(v, o, { from: at }), total = v.crates.reduce((a, c) => a + c.days * 2 + 1, 0); if (!S.over || S.end > total) worst++;
      const j = judge(v, Object.fromEntries(v.crates.map(c => [c.id, o.includes(c.id) ? 'now' : 'later'])), S), lines = [...S.log.map(e => tell(v, e)?.text), ...starLines(v, j).map(l => l.why), verdict(j), lastWord(v, j).text, chainLine(v, j, o)?.text, ...j.wrong.flatMap(w => Object.values(wrongLine(v, w)))].filter(Boolean);
      if (lines.some(t => /undefined|null|NaN|\u2014/.test(t))) words++;
    }
    ok(worst === 0, 'any load, in any order, comes to an end'); ok(words === 0, 'the log and the result never say "undefined"');
  }

  /* ---------- news at sea ---------- */
  for (const p of PUZZLES.filter(x => x.level >= 3)) for (const sd of SEEDS.slice(0, 3)) {
    const v = makeVoyage(p.id, sd), o = byChain(v, mustSail(v)), at = sail(v, o, { until: v.newsDay }), was = locked(at), days = { ...at.done }, w = bringNews(v, at), t = `${p.id}/${sd}`;
    ok(w.news.says === v.change.says && w.changed && !v.changed && was.length > 0, `${t}: the news says who and what, once some crates are under way`);
    ok(Object.entries(changeSet(p, v.change)).some(([id, s]) => s.bin && crateIn(w, id)?.bin === s.bin), `${t}: the news moves a crate`);
    const after = [...was, ...byChain(w, mustSail(w)).filter(id => !was.includes(id))], S = sail(w, after, { from: at });
    ok(was.every(id => S.done[id] === days[id]), `${t}: what is done or under way stays as it is`);
    const bins = Object.fromEntries(w.crates.map(c => [c.id, was.includes(c.id) ? 'now' : c.bin === 'opt' ? 'later' : c.bin])), early = Object.fromEntries(was.map(id => [id, crateIn(v, id).bin]));
    const j = judge(w, bins, S, early); ok(j.working && j.cargo, `${t}: planning again after the news saves the voyage, and work already begun isn't held against you`);
    ok(sail(w, bestPlan(w, { from: at }).order, { from: at }).end <= w.deadline, `${t}: the new sailing day can be made`);
  }

  /* ---------- do you have to read? ---------- */
  {
    const N = 6, mean = {}, two = {};
    for (const b of Object.keys(BOTS)) { let s = 0, k = 0, l1 = 0, m = 0; for (const p of PUZZLES) for (let i = 1; i <= N; i++) { const o = playBot(b, p.id, i * 7919 + 13); s += o.stars; k++; if (p.level === 1) { m++; l1 += o.stars >= 2; } } mean[b] = s / k; two[b] = l1 / m; }
    console.log('  mean stars: ' + Object.entries(mean).map(([b, x]) => `${b} ${x.toFixed(2)}`).join(', '));
    ok(mean.strong > 2.85, `a careful reader comes home with three stars (${mean.strong.toFixed(2)})`);
    for (const b of ['copier', 'tapper', 'everything', 'random', 'plain', 'veteran']) { ok(mean[b] < 1.5, `${b}: a shortcut earns less than one and a half stars (${mean[b].toFixed(2)})`); ok(two[b] < 0.35, `${b}: a shortcut doesn't open level 2 (${two[b].toFixed(2)} of its tries clear a job)`); }
    // Level 1 shows every wait and the day a plan ends, so it has no days to spare: one crate in the wrong spot usually costs the day.
    let moved = 0, cost = 0, careful = 0, voyages = 0; for (const p of PUZZLES.filter(x => x.level === 1)) for (let i = 1; i <= 8; i++) { const v = makeVoyage(p.id, i * 7919 + 13), best = byChain(v, mustSail(v)); careful += playBot('strong', p.id, i * 7919 + 13).stars === 3; voyages++; ok(v.deadline === v.best && sail(v, best).end === v.deadline, `${p.id}/${i}: thinking it through finishes on the very day she sails`);
      for (let a = 0; a < best.length; a++) for (let b = 0; b < best.length; b++) if (a !== b) { const w = best.slice(), [x] = w.splice(a, 1); w.splice(b, 0, x); const S = sail(v, w); moved++; cost += S.end > v.deadline || S.redo.length > 0 || S.harm.length > 0; } }
    console.log(`  level 1: one crate moved to another spot costs the day ${Math.round(cost / moved * 100)}% of the time; a careful player makes it on ${careful} of ${voyages} voyages`);
    ok(cost / moved > 0.55 && careful === voyages, 'at level 1 the order matters, and a careful player still always makes the day');
    ok(mean.sorter < 2 && mean.latewaits < mean.strong - 0.5, 'sorting right without thinking about the order isn\'t enough');
  }

  /* ---------- the big crate ---------- */
  {
    const text = JSON.stringify(CUTS); ok(!BRANDS.test(text) && !/[\u2013\u2014]/.test(text), 'the big crates name no real product and have no dashes');
    const needs = {}, dear = { whole: 0, layers: 0, n: 0 }, CUT = [1, 2, 3, 4, 5, 6].map(k => k * 7919 + 13);
    for (const p of PUZZLES) {
      const B = CUTS[p.id], core = p.crates.find(c => c.id === B?.crate);
      ok(core && core.who === 'us' && core.bin === 'now' && !p.facts.some(f => f.set[B.crate]) && B.days >= core.days + 4, `${p.id}: the big crate stands for the job's own build, which nothing the customer says moves`);
      ok([B.whole, B.rest, ...B.layers, ...B.slices.map(s => [s.short, s.label])].every(([s, l]) => s.length <= 16 && l.length <= 40) && B.slices.length === 2, `${p.id}: its parts fit on a crate`);
      // the note doesn't name the slice it decides
      ok(B.slices.every(s => { const said = s.says.toLowerCase().match(/[a-z]{5,}/g); const both = B.slices.map(x => x.short.toLowerCase().split(' ')); return !s.short.toLowerCase().split(' ').some(w => w.length > 4 && !both.every(b => b.includes(w)) && said.includes(w)); }), `${p.id}: what the customer says doesn't name the slice`);
      for (const sd of CUT) {
        const v0 = makeVoyage(p.id, sd, { cut: true }), t = `${p.id}/${sd}`; (needs[p.id] ??= new Set()).add(v0.big.need);
        ok(v0.big.how === 'whole' && !cutRight(v0) && v0.deadline === wellCut(v0).deadline && !crateIn(v0, REST), `${t}: it comes uncut, and the sailing day counts on a good cut`);
        const says = v0.asks.map((a, k) => answerTo(v0, k).says); ok(p.level === 4 ? v0.big.ask && says.filter(x => x === v0.big.note.says).length === 1 && v0.rules.asks === RULES[4].asks + 1 && v0.asks.length === v0.rules.asks + 2 : !v0.big.ask && !says.includes(v0.big.note.says), `${t}: only at level 4 you have to ask which part comes first`);
        const play = how => { const v = cutVoyage(v0, how), bins = Object.fromEntries(v.crates.map(c => [c.id, c.bin === 'opt' ? 'later' : c.bin])), order = bestPlan(v).order; return { v, bins, order, o: judge(v, bins, sail(v, order)) }; };
        const good = play(v0.big.need), other = play(1 - v0.big.need), lay = play('layers'), whole = play('whole');
        ok(good.o.stars === 3 && good.o.cut.ok, `${t}: the part they need first earns three stars`);
        for (const [k, x] of [['the other slice', other], ['layers', lay], ['whole', whole]]) ok(!x.o.cargo && x.o.stars <= 2 && !x.o.cut.ok, `${t}: ${k} loses the cargo star`);
        dear.n++; dear.whole += whole.o.late > 0; dear.layers += lay.o.late > 0;
        const lone = { ...other.bins, [REST]: 'later' }; ok(!judge(other.v, lone, sail(other.v, other.order.filter(x => x !== REST))).working, `${t}: the other slice by itself isn't a working release`);
        ok(cutVoyage(cutVoyage(v0, 'layers'), v0.big.need).crates.length === good.v.crates.length && JSON.stringify(cutVoyage(cutVoyage(v0, 'layers'), 'whole').crates) === JSON.stringify(v0.crates), `${t}: it can be cut again, and put back`);
        ok(lostDays(whole.v, sail(whole.v, whole.order)).cut === wayDays(v0).all - wayDays(v0).slice && lostDays(good.v, sail(good.v, good.order)).total === 0, `${t}: a bad cut shows as lost days, a good voyage has none`);
      }
    }
    ok(Object.values(needs).every(s => s.size === 2), 'the same job needs another slice on another day');
    ok(dear.whole === dear.n && dear.layers / dear.n > 0.85, `building all of it first is late (${dear.whole} and ${dear.layers} of ${dear.n})`);
    const mean = (bot, opts) => { let s = 0, k = 0, two = 0; for (const p of PUZZLES) for (const sd of CUT) { const o = playBot(bot, p.id, sd, { cut: true, ...opts }); s += o.stars; two += o.stars >= 2; k++; } return [s / k, two / k]; };
    ok(mean('strong', { how: 'need' })[0] > 2.85, 'a careful reader still comes home with three stars');
    ok(mean('strong', { how: 'whole' })[1] === 0 && mean('strong', { how: 'layers', lazy: true })[1] === 0, 'never cutting, or cutting by layers, never clears a job');
    ok(mean('strong', { how: 'guess', lazy: true })[0] < 2.2 && mean('strong', { how: 'last', lazy: true })[0] < 2.2, 'guessing the cut, or cutting as last time, costs about a star even when all the rest is right');
    for (const b of ['copier', 'tapper', 'everything', 'random', 'plain', 'veteran']) ok(mean(b, { how: 'guess', lazy: true })[0] < 1, `${b}: with a guess at the cut, less than one star`);
  }
  /* ---------- what a stronger split changes ---------- */
  {
    const r = rng(9); let sea = 0, seaN = 0, n3 = 0, runs = 0, slow = 0, words = 0;
    for (const p of PUZZLES) for (let s = 1; s <= 4; s++) {
      let v = cutVoyage(makeVoyage(p.id, s * 577, { cut: true }), ['whole', 'layers', 0, 1][s - 1]), at = null, early = {}; const o = shuffled(r, v.crates.map(c => c.id)).slice(0, 5 + Math.floor(r() * 5));
      if (v.change) { at = sail(v, o, { until: v.newsDay }); for (const id of locked(at)) early[id] = crateIn(v, id).bin; v = bringNews(v, at); }
      const order = [...(at ? locked(at) : []), ...o.filter(id => !(at && locked(at).includes(id)))], bins = Object.fromEntries(v.crates.map(c => [c.id, order.includes(c.id) ? 'now' : 'later'])), S = sail(v, order, { from: at }), j = judge(v, bins, S, early);
      const t0 = performance.now(), b = stronger({ v, bins, order, at, early }, 99); slow = Math.max(slow, performance.now() - t0); if (!at) { runs++; n3 += b.stars === 3; } else { seaN++; sea += b.stars > j.stars || j.stars === 3 ? 1 : 0; }
      ok(b.stars >= j.stars && (j.stars === 3 || b.steps.length) && (!b.steps.length || (b.steps[0].from === j.end && b.steps.every((x, i) => !i || x.from === b.steps[i - 1].to))), `${p.id}/${s}: every step can be followed, and the end is no worse (${j.stars} to ${b.stars}, ${j.end}: ${b.steps.map(x => x.from + '>' + x.to)})`);
      if (/undefined|null|NaN/.test(JSON.stringify(b.steps.map(x => [x.you, x.better])) + starLines(v, j).map(l => l.why).join() + S.log.map(e => tell(v, e)?.text || '').join() + lostLine(lostDays(v, S, 1e9, early)).map(x => x.text).join())) words++;
    }
    console.log(`  stronger: ${n3} of ${runs} random plans are talked up to three stars, ${sea} of ${seaN} do better after news; slowest ${slow.toFixed(0)} ms`);
    ok(n3 / runs > 0.9, 'the steps lead a poor plan to a good one'); ok(words === 0, 'and they never say "undefined"');
  }

  /* ---------- progress ---------- */
  ok(levelOpen(1) && !levelOpen(2) && !levelOpen(4), 'only level 1 is open at first');
  const l1 = PUZZLES.filter(p => p.level === 1), before = DRILLS.hist.length;
  const play = (id, skip = 0) => { const v = makeVoyage(id, 21), o = bestPlan(v).order.slice(0, skip ? -skip : undefined), bins = Object.fromEntries(v.crates.map(c => [c.id, o.includes(c.id) ? 'now' : c.bin === 'now' || c.bin === 'opt' ? 'later' : c.bin])); return judge(v, bins, sail(v, o)); };
  let o = play(l1[0].id), out = finishSail(l1[0].id, o);
  ok(o.stars === 3 && out.best && out.cleared && starsFor(l1[0].id) === 3 && DOCKS.tries === 1, 'a finished voyage keeps its stars');
  ok(DRILLS.hist.length === before + 1 && DRILLS.hist.at(-1).kind === 'decomp', 'it counts toward Decomposition on the skill map');
  o = play(l1[0].id, 1); out = finishSail(l1[0].id, o);
  ok(o.stars < 3 && !out.best && starsFor(l1[0].id) === 3, 'a worse voyage keeps the best stars');
  ok(DRILLS.hist.at(-1).misses.some(m => /^missing:/.test(m)), 'the skill map hears what was missed');
  ok(!levelOpen(2), 'one cleared job is not enough to open level 2');
  out = finishSail(l1[1].id, { ...play(l1[1].id), stars: 2 });
  ok(out.cleared && levelOpen(2) && out.opened.includes(2), 'two cleared jobs open the next level, and the result says so');
  ok(clearedCount() === 2 && totalStars() === 5 && /2 of 12/.test(docksLine()), 'counts and the summary line follow progress');
  ok(nextPuzzle(l1[0].id)?.id === l1[1].id, 'the next job is the next one still under three stars');
  markDefended(l1[0].id); markDefended('nope'); ok(defendedFor(l1[0].id) === 1 && !('nope' in DOCKS.dv), 'a voyage you can defend is marked');
  const map = skillMap(), dec = map.find(s => s.id === 'decomp');
  ok(map.length === SKILLS.length && dec && dec.level > 0 && dec.docks, 'Decomposition has evidence on the skill map, and points to the Docks');
  ok(kindOf('decomp')?.label === 'Decomposition Docks' && !DRILL_KINDS.some(k => k.id === 'decomp'), 'decomp is a practice kind, not a five-minute drill');
  loadDocks(); ok(starsFor(l1[0].id) === 3 && starsFor(l1[1].id) === 2 && DOCKS.tries === 3 && defendedFor(l1[0].id) === 1, 'progress survives a reload');
  const ps = parseSave(exportText()); ok(ps.ok && ps.data.drills.some(d => d.kind === 'decomp') && ps.data.side.docks.dv[l1[0].id] === 1, 'the save file keeps Docks results, defended ones too');

  /* ---------- First Crate ---------- */
  const d1 = drillSet(5);
  ok(JSON.stringify(d1) === JSON.stringify(drillSet(5)) && d1.length === DRILL_N && JSON.stringify(d1) !== JSON.stringify(drillSet(6)), 'a First Crate set is eight seeded calls, new for each seed');
  ok(new Set(d1.map(q => q.pid)).size === DRILL_N, 'eight calls from eight different jobs');
  const spots = [0, 0, 0], calls = new Set(); let fair = 0, total = 0;
  for (let sd = 1; sd < 60; sd++) for (const q of drillSet(sd)) { total++; spots[q.answer]++; calls.add(q.pid + q.ids.slice().sort().join() + q.who); if (q.options.length === 3 && q.options[2] === BOTH && q.says && q.why && q.labels[0] !== q.labels[1]) fair++; }
  ok(fair === total, 'each call has something the customer said, two crates, "both at the same time" and a reason');
  ok(spots.every(s => s / total > 0.25 && s / total < 0.42) && calls.size > 200, `each of the three answers is right about as often (${spots.join(', ')}), over ${calls.size} different calls`);
  ok(drillSet(5).every(q => q.answer !== 2 || q.lanes[0] !== q.lanes[1]), 'two crates only run side by side when different people do them');
  const fd = finishDrill(5, d1.map((q, i) => (i < 6 ? q.answer : (q.answer + 1) % 3)), 30);
  ok(fd.right === 6 && fd.total === 8 && fd.best && fd.fast && DOCKS.drill.best === 6, 'First Crate counts right calls and keeps the best');
  ok(fd.res.every(r => r.why), 'each call comes back with its reason');

  /* ---------- old and broken saves ---------- */
  globalThis.localStorage.setItem('fdeg2.docks', JSON.stringify({ best: { invoices: 3, telecom: 2 }, tries: 4, drill: { tries: 1, best: 7 } }));
  loadDocks(); ok(starsFor('invoices') === 3 && levelOpen(2) && DOCKS.drill.best === 7 && defendedFor('invoices') === 0, 'a save from before the change keeps its stars and its open levels');
  globalThis.localStorage.setItem('fdeg2.docks', JSON.stringify({ best: { nope: 3, invoices: 9, telecom: 'x' }, tries: -4, drill: 7, dv: { nope: 2, invoices: 40, telecom: 'x' } }));
  loadDocks(); ok(!DOCKS.best.nope && DOCKS.best.invoices === 3 && starsFor('telecom') === 0 && DOCKS.tries === 0 && DOCKS.drill.best === 0, 'bad saved state is cleaned on load');
  ok(defendedFor('invoices') === 9 && !('nope' in DOCKS.dv) && !defendedFor('telecom'), 'and so are the defended marks');
  globalThis.localStorage.setItem('fdeg2.docks', '{not json');
  loadDocks(); ok(totalStars() === 0, 'unreadable saved state loads empty');
  resetDocks(); ok(totalStars() === 0 && !levelOpen(2), 'reset clears progress');
  return n;
}
