// Decomposition Docks' rules, run by docks.test.mjs after bundling (core modules import JSON).
import './ls-mock.mjs';
import { PUZZLES, LEVELS, TAGS, DRILL_N, DOCKS, loadDocks, resetDocks, puzzleById, allCrates, crateOf, isDecoy, required, refOrder, depsOf,
  holdOf, loadDays, canSail, judgeLoad, finishLoad, starsFor, totalStars, levelOpen, clearedCount, nextPuzzle, docksLine,
  crateRules, drillSet, finishDrill } from '../../game/src/core/docks.js';
import { DRILLS, loadDrills, skillMap, SKILLS, exportText, parseSave } from '../../game/src/core/career.js';
import { kindOf, DRILL_KINDS } from '../../game/src/core/drills.js';
import { ZONES } from '../../game/src/world/zones.js';

const BRANDS = /microsoft|office 365|outlook|excel|ms word|google|gmail|salesforce|zendesk|jira|servicenow|snowflake|okta|sharepoint|epic\b|slack|hubspot|workday|sap\b|oracle|openai|anthropic|claude|gpt|aws|azure/i;

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  resetDocks(); loadDrills();
  const z = ZONES.find(x => x.id === 'docks');
  ok(z && z.open === true && z.dir === 'south', 'the Docks are open, south of the city');

  // the jobs: 12 over four levels, difficulty rising
  ok(PUZZLES.length >= 10 && PUZZLES.length <= 12, `10 to 12 jobs (${PUZZLES.length})`);
  ok(new Set(PUZZLES.map(p => p.id)).size === PUZZLES.length, 'job ids are unique');
  ok(LEVELS.length >= 3 && LEVELS.length <= 4 && LEVELS.every(l => PUZZLES.filter(p => p.level === l.n).length >= 2), 'three or four levels, each with jobs');
  ok(PUZZLES.every((p, i) => i === 0 || p.level >= PUZZLES[i - 1].level), 'jobs are listed in level order');
  ok(PUZZLES.filter(p => p.level === 3).every(p => p.change) && PUZZLES.filter(p => p.level === 4).every(p => p.hidden && p.asks), 'level 3 jobs change mid-game; level 4 jobs hide a dependency');
  ok(PUZZLES.filter(p => p.level <= 2).every(p => !p.change && !p.hidden), 'levels 1 and 2 have no surprises');
  const avg = l => { const ps = PUZZLES.filter(p => p.level === l); return ps.reduce((s, p) => s + p.crates.length, 0) / ps.length; };
  ok(avg(LEVELS.length) > avg(1), 'later levels have more crates to sort');

  for (const p of PUZZLES) {
    const cs = allCrates(p), ids = cs.map(c => c.id);
    const text = [p.company, p.job, p.brief, ...cs.flatMap(c => [c.label, c.need, c.why, c.cutWhy, ...Object.values(c.after || {})]), p.change?.says, p.hidden?.why, ...(p.asks || []).flatMap(a => [a.q, a.says])].filter(Boolean).join(' ');
    ok(!BRANDS.test(text), `${p.id}: names no real product or company (${(text.match(BRANDS) || [])[0] || ''})`);
    ok(new Set(ids).size === ids.length, `${p.id}: crate ids are unique`);
    ok(cs.every(c => c.label.length <= 40 && c.days >= 1 && c.days <= 8), `${p.id}: crate labels fit (40 chars) and take 1 to 8 days`);
    ok(cs.every(c => isDecoy(c) ? TAGS[c.tag] && c.why.length > 30 : c.need && c.need.length > 10), `${p.id}: every decoy says why it stays, every core crate why it sails`);
    const decoys = p.crates.filter(isDecoy);
    ok(decoys.length >= 3 && new Set(decoys.map(c => c.tag)).size >= 3, `${p.id}: at least three decoys of three kinds`);
    ok(cs.every(c => Object.keys(c.after || {}).every(on => ids.includes(on) && !isDecoy(crateOf(p, on)) && on !== c.id)), `${p.id}: dependencies point at real core crates`);
    // the reference: exactly the required crates, every dependency first, fits the hold, and earns three stars
    const ref = refOrder(p, false), req = required(p, false);
    ok(ref.length === req.length && req.every(id => ref.includes(id)), `${p.id}: the reference loads exactly the crates v1 needs`);
    ok(ref.every((id, i) => depsOf(p, id).every(d => ref.indexOf(d.on) < i && ref.includes(d.on))), `${p.id}: the reference loads every dependency first`);
    ok(loadDays(p, ref) <= p.hold && canSail(p, ref, false), `${p.id}: the reference fits the hold (${loadDays(p, ref)} of ${p.hold} days)`);
    const j = judgeLoad(p, ref, false);
    ok(j.stars === 3 && j.mistakes.length === 0 && j.cleared, `${p.id}: the reference earns three stars`);
    // every decoy is penalised and says why
    for (const d of decoys) {
      const jd = judgeLoad(p, [...ref, d.id], false);
      ok(jd.stars === 2 && jd.mistakes.length === 1 && jd.mistakes[0].kind === 'decoy' && jd.mistakes[0].tagName === TAGS[d.tag] && jd.mistakes[0].why === d.why, `${p.id}: loading the decoy "${d.label}" costs a star and says why`);
    }
    ok(judgeLoad(p, [...ref, ...decoys.map(d => d.id)], false).stars === 1, `${p.id}: every decoy aboard leaves one star`);
    ok(canSail(p, ref, false) === (loadDays(p, ref) <= p.hold) && !canSail(p, [...ref, ...decoys.map(d => d.id)], false), `${p.id}: the hold can't take every decoy as well`);
    // leaving a core crate on the dock is caught, with its reason
    const drop1 = ref[ref.length - 1], jm = judgeLoad(p, ref.slice(0, -1), false);
    ok(jm.mistakes.some(m => m.kind === 'missing' && m.id === drop1 && m.why), `${p.id}: leaving "${crateOf(p, drop1).label}" on the dock is caught`);
    // every written dependency, broken alone, is caught with its reason
    for (const c of cs.filter(c => ref.includes(c.id))) for (const d of depsOf(p, c.id)) {
      const swapped = ref.filter(id => id !== d.on); swapped.splice(swapped.indexOf(c.id) + 1, 0, d.on);
      const jo = judgeLoad(p, swapped, false);
      ok(jo.mistakes.some(m => m.kind === 'order' && m.id === c.id && m.on === d.on && m.why === d.why && m.hidden === d.hidden), `${p.id}: loading "${c.label}" before "${crateOf(p, d.on).label}" is caught`);
    }
    // the reverse of the reference breaks dependencies
    ok(judgeLoad(p, ref.slice().reverse(), false).mistakes.some(m => m.kind === 'order'), `${p.id}: loading backwards breaks the order`);
    ok(judgeLoad(p, [], false).mistakes.filter(m => m.kind === 'missing').length === req.length && !canSail(p, [], false), `${p.id}: an empty ship can't sail`);

    if (p.change) {
      const ch = p.change, after = refOrder(p, true), reqA = required(p, true);
      ok(ch.who && ch.says.length > 30 && ch.hold < p.hold, `${p.id}: the change says who and what, and shrinks the hold`);
      ok(after.length === reqA.length && reqA.every(id => after.includes(id)), `${p.id}: after the change the reference loads exactly what is needed`);
      ok(after.every((id, i) => depsOf(p, id).every(d => after.indexOf(d.on) < i)) && loadDays(p, after) <= ch.hold, `${p.id}: the re-plan keeps the order and fits the new hold (${loadDays(p, after)} of ${ch.hold})`);
      ok(judgeLoad(p, after, true).stars === 3, `${p.id}: the re-planned reference earns three stars`);
      ok(!canSail(p, ref, true) || Object.keys(ch.drop || {}).length, `${p.id}: the old plan no longer sails as it was`);
      for (const id of ch.cut || []) {
        const c = crateOf(p, id);
        ok(c && !isDecoy(c) && c.cutWhy && ref.includes(id) && !reqA.includes(id), `${p.id}: "${id}" sails before the change and may be cut after, with a reason`);
        ok(!canSail(p, [...after, id], true), `${p.id}: keeping "${id}" overfills the new hold, so it has to be cut`);
      }
      for (const [id, why] of Object.entries(ch.drop || {})) {
        const jd = judgeLoad(p, [...after, id], true);
        ok(jd.mistakes.some(m => m.kind === 'dropped' && m.id === id && m.why === why), `${p.id}: a crate the change blocks is caught if it stays aboard`);
      }
      for (const c of ch.add || []) ok(!required(p, false).includes(c.id) && reqA.includes(c.id), `${p.id}: "${c.id}" joins the dock only after the change`);
      // cutting a needed crate instead of a cuttable one is caught
      const needed = after.find(id => !(ch.add || []).some(a => a.id === id) && depsOf(p, id).length === 0);
      const wrongCut = after.filter(id => id !== needed);
      ok(judgeLoad(p, wrongCut, true).mistakes.some(m => m.kind === 'missing' && m.id === needed), `${p.id}: cutting "${needed}" instead is caught`);
      ok(holdOf(p, true) === ch.hold && holdOf(p, false) === p.hold, `${p.id}: the hold changes only after the change`);
    }
    if (p.hidden) {
      const h = p.hidden, reveal = p.asks.filter(a => a.reveals);
      ok(p.asks.length >= 2 && reveal.length === 1 && p.asks.every(a => a.q.endsWith('?') && a.says.length > 20), `${p.id}: two or more questions for the dock hand, one of them reveals the hidden dependency`);
      ok(!Object.keys(crateOf(p, h.crate).after || {}).includes(h.after), `${p.id}: the hidden dependency is not written on the crate`);
      ok(ref.indexOf(h.after) < ref.indexOf(h.crate), `${p.id}: the reference respects the hidden dependency`);
      const lens = p.asks.map(a => a.q.length); ok(Math.max(...lens) - Math.min(...lens) <= 25, `${p.id}: the questions are similar lengths, so the right one isn't a tell`);
    }
  }
  ok(PUZZLES.some(p => p.change?.drop) && PUZZLES.some(p => p.change?.add), 'some change blocks a crate and adds another');

  // progress: stars, levels opening, the skill map, reload
  ok(levelOpen(1) && !levelOpen(2) && !levelOpen(4), 'only level 1 is open at first');
  const l1 = PUZZLES.filter(p => p.level === 1);
  const before = DRILLS.hist.length;
  let out = finishLoad(l1[0].id, refOrder(l1[0], false));
  ok(out.stars === 3 && out.best && starsFor(l1[0].id) === 3 && DOCKS.tries === 1, 'a sailed ship keeps its stars');
  ok(DRILLS.hist.length === before + 1 && DRILLS.hist.at(-1).kind === 'decomp', 'it counts toward Decomposition on the skill map');
  out = finishLoad(l1[0].id, refOrder(l1[0], false).slice(0, -1));
  ok(out.stars === 2 && !out.best && starsFor(l1[0].id) === 3, 'a worse run keeps the best stars');
  ok(!levelOpen(2), 'one cleared job is not enough to open level 2');
  out = finishLoad(l1[1].id, [...refOrder(l1[1], false), l1[1].crates.find(isDecoy).id]);
  ok(out.stars === 2 && out.cleared && levelOpen(2) && out.opened.includes(2), 'two cleared jobs open the next level, and the result says so');
  ok(clearedCount() === 2 && totalStars() === 5 && /2 of 12/.test(docksLine()), 'counts and the summary line follow progress');
  ok(nextPuzzle(l1[0].id)?.id === l1[1].id, 'the next job is the next one still under three stars');
  const map = skillMap(), dec = map.find(s => s.id === 'decomp');
  ok(map.length === SKILLS.length && dec && dec.level > 0 && dec.docks, 'Decomposition has evidence on the skill map, and points to the Docks');
  ok(kindOf('decomp')?.label === 'Decomposition Docks' && !DRILL_KINDS.some(k => k.id === 'decomp'), 'decomp is a practice kind, not a five-minute drill');
  loadDocks(); ok(starsFor(l1[0].id) === 3 && starsFor(l1[1].id) === 2 && DOCKS.tries === 3, 'progress survives a reload');
  const ps = parseSave(exportText()); ok(ps.ok && ps.data.drills.some(d => d.kind === 'decomp'), 'the save file keeps Docks results');

  // First Crate: seeded, eight questions, both positions used, every answer is a real dependency
  const rules = crateRules();
  ok(rules.length > 40 && rules.every(r => r.why && r.firstLabel && r.thenLabel), 'every dependency becomes a First Crate rule with a reason');
  const d1 = drillSet(5);
  ok(JSON.stringify(d1) === JSON.stringify(drillSet(5)) && d1.length === DRILL_N, 'a First Crate set is eight seeded questions');
  ok(new Set(d1.map(q => q.pid)).size === DRILL_N, 'eight questions from eight different jobs');
  ok(d1.every(q => q.options[q.answer] === q.firstLabel && q.options[1 - q.answer] === q.thenLabel), 'the answer is the crate that loads first');
  const pos = new Set(); for (let sd = 1; sd < 30; sd++) drillSet(sd).forEach(q => pos.add(q.answer));
  ok(pos.size === 2, 'the right crate shows up on either side');
  const fd = finishDrill(5, d1.map((q, i) => (i < 6 ? q.answer : 1 - q.answer)), 30);
  ok(fd.right === 6 && fd.total === 8 && fd.best && fd.fast && DOCKS.drill.best === 6, 'First Crate counts right answers and keeps the best');
  ok(fd.res.every(r => r.why), 'each First Crate answer comes back with its reason');

  // corrupt state loads clean
  globalThis.localStorage.setItem('fdeg2.docks', JSON.stringify({ best: { nope: 3, invoices: 9, telecom: 'x' }, tries: -4, drill: 7 }));
  loadDocks(); ok(!DOCKS.best.nope && DOCKS.best.invoices === 3 && starsFor('telecom') === 0 && DOCKS.tries === 0 && DOCKS.drill.best === 0, 'bad saved state is cleaned on load');
  globalThis.localStorage.setItem('fdeg2.docks', '{not json');
  loadDocks(); ok(totalStars() === 0, 'unreadable saved state loads empty');
  resetDocks(); ok(totalStars() === 0 && !levelOpen(2), 'reset clears progress');
  return n;
}
