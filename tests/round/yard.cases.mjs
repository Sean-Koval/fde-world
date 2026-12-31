// The Integration Yard's rules, run by yard.test.mjs after bundling (core modules import JSON).
import './ls-mock.mjs';
import { SYSTEMS, LOG_N, LOG_CLEAR, YARD, loadYard, resetYard, levelOf, serviceLog, metCount,
  roundSystem, finishRound, setDefended, logCase, judgeLog, finishLogs, logStars, RANKS, rankOf, yardPoints, MAX_POINTS, pointsOf, redOf, reds, secondRun } from '../../game/src/core/yard.js';
import { mapBoard, runMap, rightWires, mapDefence, sameName, TREATS, EXPORTS, LEVELS, applyOne, mapPattern, dryRun, seenBefore, STALE_FROM } from '../../game/src/core/yard-map.js';
import { JOBS, DIALS, jobDials, nightJob, runNight, nightDefence, nightWhy, nightPattern, RISKS_SHORT, nightLog, logDefence, LOG_KINDS, RISKS } from '../../game/src/core/yard-night.js';
import { SPOT, spotOf } from '../../game/src/core/yard-spot.js';
import { defendSet, rng } from '../../game/src/core/side.js';
import { DRILLS, loadDrills, skillMap, SKILLS, exportText, parseSave } from '../../game/src/core/career.js';
import { kindOf, DRILL_KINDS } from '../../game/src/core/drills.js';
import { ZONES } from '../../game/src/world/zones.js';

const BRANDS = /microsoft|office 365|outlook|excel|ms word|google|gmail|salesforce|zendesk|jira|servicenow|snowflake|okta|sharepoint|epic\b|slack|hubspot|workday|sap\b|oracle/i;

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  resetYard(); loadDrills();
  ok(SYSTEMS.length === 9, 'nine systems');
  ok(new Set(SYSTEMS.map(s => s.id)).size === 9, 'system ids are unique');
  for (const s of SYSTEMS) {
    ok(Array.isArray(s.logs) && s.logs.length === 2 && s.logs[0] === s.log && s.logs[1] && s.logs[1].lines.join() !== s.log.lines.join(), `${s.id}: two different run logs`);
    const text = [s.name, s.kind, s.job, s.quirk, s.card, s.why, ...s.plans, ...s.logs.flatMap(L => [...L.lines, ...L.fixes, L.why, L.trapWhy])].join(' ');
    ok(!BRANDS.test(text), `${s.id}: names no real product (${(text.match(BRANDS) || [])[0] || ''})`);
    ok(s.plans.length === 3 && s.logs.every(L => L.fixes.length === 3), `${s.id}: three plans and three fixes per log`);
    ok(s.logs.every(L => L.culprit >= 0 && L.culprit < L.lines.length && L.lines.length >= 5), `${s.id}: each culprit is a line of its log`);
    ok(s.logs.every(L => L.why.length > 40 && L.lines.every(l => l.length <= 72)), `${s.id}: each log says why, and its lines fit the terminal`);
    // no length tell: the right option is never the longest by much, nor the only long one
    for (const [name, opts] of [['plans', s.plans], ...s.logs.map((L, k) => [`log ${k + 1} fixes`, L.fixes])]) {
      const lens = opts.map(o => o.length), max = Math.max(...lens), min = Math.min(...lens);
      ok(max - min <= 24, `${s.id} ${name}: options within 24 characters of each other (${lens.join(', ')})`);
      ok(new Set(opts).size === opts.length, `${s.id} ${name}: options differ`);
    }
  }
  ok(ZONES.find(z => z.id === 'yard')?.open === true && ZONES.find(z => z.id === 'yard').dir === 'east', 'the Yard is open, east of the city');

  const avg = a => a.reduce((x, y) => x + y, 0) / a.length, report = (g, o) => console.log(`  ${g}: ${Object.entries(o).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')}`);
  const any = (r, a) => a[Math.floor(r() * a.length)];

  // Map the Fields: seeded, the right wiring always holds, and no lazy way of wiring gets far
  ok(Object.keys(EXPORTS).length === 9 && SYSTEMS.every(s => EXPORTS[s.id]), 'every system has an export');
  ok(JSON.stringify(mapBoard('quarry', 42, 2)) === JSON.stringify(mapBoard('quarry', 42, 2)), 'same seed, same board');
  const S = { strong: [], 'same name': [], random: [], 'copy last': [], 'as it is': [] }, wantsBy = {}, pos = { long: 0, short: 0, n: 0 }, last = {}; let decoys = true, clean = true, seenWhy = true;
  for (const lv of [0, 2, 4]) for (const s of SYSTEMS) for (let k = 1; k <= 14; k++) {
    const B = mapBoard(s.id, k * 7919 + lv, lv), right = rightWires(B), r = rng(k * 31 + lv), stars = w => runMap(B, w).stars;
    ok(B.fields.length === LEVELS[lv].fields && B.sample.length === 10, `${s.id}: a board has the fields its rank calls for`);
    if (B.columns.length <= B.fields.length + 2) decoys = false;
    for (const f of B.fields) { (wantsBy[`${s.id}.${f.target}`] ||= new Set()).add(`${f.src}|${f.treat}`); if (!f.why || !f.note || !f.treats.includes(f.treat)) seenWhy = false; }
    if (BRANDS.test(JSON.stringify([B.columns, B.fields.map(f => [f.want, f.why, f.note])]))) clean = false;
    S.strong.push(stars(right));
    S['same name'].push(stars(Object.fromEntries(B.fields.map(f => [f.target, { src: sameName(f.target, f.cols), treat: f.treats[0] }]))));
    S.random.push(stars(Object.fromEntries(B.fields.map(f => [f.target, { src: any(r, f.cols).name, treat: any(r, f.treats) }]))));
    S['as it is'].push(stars(Object.fromEntries(B.fields.map(f => [f.target, { src: f.src, treat: f.treats[0] }]))));
    S['copy last'].push(stars(Object.fromEntries(B.fields.map(f => [f.target, last[`${s.id}.${f.target}`] || { src: sameName(f.target, f.cols), treat: f.treats[0] }]))));
    B.fields.forEach(f => { last[`${s.id}.${f.target}`] = { src: f.src, treat: f.treat }; });
    for (const q of defendSet(k, mapDefence(B))) { const L = q.options.map(o => o.length); pos.n++; pos.long += L[q.answer] === Math.max(...L); pos.short += L[q.answer] === Math.min(...L); }
  }
  const M = Object.fromEntries(Object.entries(S).map(([k, v]) => [k, avg(v)])); report('Map the Fields, average stars', M);
  ok(M.strong === 3, 'the right wiring holds on every board');
  for (const k of ['same name', 'random', 'copy last', 'as it is']) ok(M[k] < 1.5, `${k} averages under 1.5 stars (${M[k].toFixed(2)})`);
  ok(decoys && seenWhy, 'every board has decoy fields, and every field says why');
  ok(clean, 'no real product on any board');
  ok(Object.values(wantsBy).filter(w => w.size > 1).length >= Object.keys(wantsBy).length * 0.9, 'the same field on the same system doesn\'t always want the same wiring');
  ok(pos.long / pos.n < 0.45 && pos.short / pos.n < 0.45, `the right reason is not given away by its length (longest ${(pos.long / pos.n).toFixed(2)}, shortest ${(pos.short / pos.n).toFixed(2)})`);
  { const B = mapBoard('policycore', 5, 0), w = rightWires(B), f = B.fields.find(x => !x.rows), out = runMap(B, { ...w, [f.target]: undefined }); ok(out.broken === 1 && out.stars === 2 && out.lines.find(l => l.target === f.target).empty, 'a field left out costs its star'); ok(applyOne(B, f.target, w[f.target], B.sample[0]) === B.sample[0].truth[f.target], 'the preview shows what will arrive'); }

  // the dry run shows what a connection does to the records you've seen; a wrong one is told with different examples
  { let twice = false, dry = true, seen = 0, all = 0;
    for (const s of SYSTEMS) for (let k = 1; k <= 12; k++) { const B = mapBoard(s.id, k * 7919, 1), w = rightWires(B); for (const f of B.fields) { if (f.rows) { if (dryRun(B, f.target, w[f.target], 4).length) dry = false; continue; }
      if (dryRun(B, f.target, w[f.target], 7).length !== 7 || seenBefore(B, f.target, w[f.target], 10) !== -1) dry = false;
      const bad = { src: f.src, treat: f.treats.find(t => t !== f.treat) }, l = runMap(B, { ...w, [f.target]: bad }).lines.find(x => x.target === f.target); if (new Set(l.bad.map(b => b.cell)).size !== l.bad.length) twice = true; if (!l.ok) { all++; seen += seenBefore(B, f.target, bad, 10) >= 0; } } }
    ok(dry, 'the dry run follows the wiring, and the right one is right on every record you can see'); ok(!twice, 'a broken field is told with different examples'); ok(seen > all * 0.5, `most wrong treatments can be caught in the records you can pull (${seen} of ${all})`); }
  // from Yard lead on, one line of the note is out of date: it is marked, the first records rule it out, and believing it costs a star
  { let marked = 0, n4 = 0, early = 0, plain = 0, fooled = 0, tried = 0;
    for (const s of SYSTEMS) for (let k = 1; k <= 25; k++) { if (mapBoard(s.id, k * 7919, STALE_FROM - 1).stale) early++; const B = mapBoard(s.id, k * 7919, STALE_FROM), f = B.fields.find(x => x.target === B.stale); n4++; if (!f) continue; marked++; assert.ok(B.facts.includes(f.stale) && f.stale !== f.note && !B.facts.includes(f.note));
      const w = rightWires(B); for (const t of f.treats.filter(t => t !== f.treat)) { const o = seenBefore(B, f.target, { src: f.src, treat: t }, 4); tried++; plain += o >= 0; } fooled += f.treats.filter(t => t !== f.treat).some(t => runMap(B, { ...w, [f.target]: { src: f.src, treat: t } }).stars < 3); }
    ok(!early && marked > n4 * 0.45, `an out-of-date line turns up at Yard lead and not before (${marked} of ${n4})`); ok(fooled === marked && plain > tried * 0.7, `the first four records speak against it (${plain} of ${tried})`); }
  { const t = SYSTEMS.flatMap(s => [...Array(30).keys()].flatMap(k => { const B = mapBoard(s.id, k * 311 + 1, 2); return [...B.fields.flatMap(f => [f.note, f.why, f.want]), ...B.columns.map(c => c.about)]; })); ok(!t.some(x => /\b[Aa] (?!is )[aeio]|\b[Aa]n (?!hour)[^aeiouAEIOU\s]|undefined/.test(x)), `every line reads right ${t.find(x => /\b[Aa] (?!is )[aeio]|\b[Aa]n (?!hour)[^aeiouAEIOU\s]|undefined/.test(x)) || ''}`); }
  // every kind of trouble says how you'd spot it at a customer
  ok(Object.values(EXPORTS).flatMap(E => E.fields).every(f => spotOf('map', f.kind).length > 40) && DIALS.every(d => spotOf('night', d.id).length > 40) && [...LOG_KINDS, ...SYSTEMS.map(s => s.id)].every(k => spotOf('log', k).length > 30), 'every field, lever and log says how to spot it at a customer');
  { const t = Object.values(SPOT).flatMap(o => Object.values(o)); ok(new Set(t).size === t.length && !t.some(x => BRANDS.test(x) || /[\u2013\u2014]/.test(x)), 'each in its own words, naming no real product'); }

  // Night Run: a careful plan always gets three stars, and no single setting wins across jobs
  ok(JOBS.length === 18 && SYSTEMS.every(s => JOBS.filter(j => j.sys === s.id).length === 2), 'two jobs per system');
  ok(!BRANDS.test(JSON.stringify([JOBS, DIALS, RISKS])), 'no real product in Night Run');
  const jobs = []; for (const lv of [0, 2, 4]) for (const s of SYSTEMS) for (let k = 1; k <= 8; k++) jobs.push(nightJob(s.id, k * 104729 + lv, lv));
  ok(JSON.stringify(nightJob('quarry', 9, 1)) === JSON.stringify(nightJob('quarry', 9, 1)), 'same seed, same night');
  let combos = [{}]; for (const d of DIALS) combos = combos.flatMap(c => d.opts.map(o => ({ ...c, [d.id]: o.id })));
  const fixed = combos.map(c => [avg(jobs.map(j => runNight(j, c).stars)), c]).sort((a, b) => b[0] - a[0]);
  const N = { strong: avg(jobs.map(j => runNight(j, j.best).stars)), 'best fixed setting': fixed[0][0], random: avg(fixed.map(f => f[0])), 'copy last': avg(jobs.map((j, i) => runNight(j, jobs[(i + 1) % jobs.length].best).stars)),
    'longest option': avg(jobs.map(j => runNight(j, Object.fromEntries(DIALS.map(d => [d.id, d.opts.reduce((a, o) => (o.say.length > a.say.length ? o : a)).id]))).stars)), 'first option': avg(jobs.map(j => runNight(j, Object.fromEntries(DIALS.map(d => [d.id, d.opts[0].id]))).stars)) };
  report('Night Run, average stars', N); console.log(`  the best fixed setting: ${Object.values(fixed[0][1]).join(', ')}`);
  ok(N.strong === 3, 'the careful plan gets through every night');
  for (const k of ['best fixed setting', 'random', 'copy last', 'longest option', 'first option']) ok(N[k] < 1.5, `${k} averages under 1.5 stars (${N[k].toFixed(2)})`);
  for (const d of DIALS) { const used = new Set(jobs.filter(j => jobDials(j).includes(d)).map(j => j.best[d.id])); ok(used.size >= 2, `${d.id}: which setting is right changes with the job (${[...used].join(', ')})`); }
  ok(jobs.every(j => j.facts.length >= 3 && j.hits.every(h => j.risks.includes(h)) && jobDials(j).every(d => nightWhy(j, d.id))), 'you are told what the job needs and what may happen, and why each setting fits');
  { const j = jobs[0], r = runNight(j, { ...j.best, bad: j.best.bad === 'blank' ? 'park' : 'blank' }); ok(r.stars < 3 && r.faults.some(f => f.dial === 'bad') && r.feed.length > 2 && r.curve.length > 60, 'a wrong lever costs a star, names itself, and shows on the feed'); }
  const nd = { long: 0, short: 0, n: 0 }; jobs.forEach((j, i) => { for (const q of defendSet(i + 1, nightDefence(j))) { const L = q.options.map(o => o.length); nd.n++; nd.long += L[q.answer] === Math.max(...L); nd.short += L[q.answer] === Math.min(...L); } });
  ok(nd.long / nd.n < 0.5 && nd.short / nd.n < 0.5, `nor here (longest ${(nd.long / nd.n).toFixed(2)}, shortest ${(nd.short / nd.n).toFixed(2)})`);

  // the customers don't say the same three things: every kind of job is described in many ways, and the voice changes, never the meaning
  { const said = {}; for (const s of SYSTEMS) for (let k = 1; k <= 60; k++) { const j = nightJob(s.id, k * 6151, 2); j.facts.forEach((f, i) => { const key = i === 0 ? `job ${j.shape}` : i === 1 ? `alarm ${j.want.tell}` : i === 2 ? `twice ${j.rewrite ? 'same' : j.keys ? 'keys' : 'none'}` : `late ${j.load}`; (said[key] ||= new Set()).add(f.says.replace(/\d+:\d\d [AP]M/, 'T')); }); }
    ok(Object.entries(said).every(([k, v]) => v.size >= (/^job|^alarm/.test(k) ? 7 : 3)) && Object.keys(said).length === 11, `many voices for each thing a customer can mean (${Object.entries(said).map(([k, v]) => `${k} ${v.size}`).join(', ')})`);
    const all = Object.values(said).flatMap(v => [...v]); ok(new Set(all).size === all.length && !all.some(t => BRANDS.test(t) || /[\u2013\u2014]|undefined/.test(t)), 'no line means two things, and none names a real product'); }
  ok(Object.keys(RISKS).every(k => RISKS_SHORT[k]), 'every risk has a short name for a phone');
  // what you take away is about this round: the lever or the field that hurt, and what was true here
  { const nights = new Set(), maps = new Set();
    for (const j of jobs) { const p = nightPattern(j); nights.add(p.text); assert.ok(jobDials(j).some(d => d.id === p.dial) && p.text.length > 60 && !/undefined/.test(p.text)); const bad = runNight(j, { ...j.best, bad: j.best.bad === 'blank' ? 'park' : 'blank' }).faults, q = nightPattern(j, bad); assert.equal(q.dial, bad[0].dial, 'the lever that hurt first'); }
    for (const s of SYSTEMS) for (let k = 1; k <= 10; k++) { const B = mapBoard(s.id, k * 7919, 2), w = rightWires(B), f = B.fields[k % B.fields.length], p = mapPattern(B, runMap(B, w).lines), q = mapPattern(B, runMap(B, { ...w, [f.target]: { src: B.columns.find(c => c.name !== f.src).name, treat: f.treat } }).lines); maps.add(p.text); assert.ok(p.text.includes(B.fields.find(x => x.target === p.target).why) && !/undefined|Here: Here/.test(p.text + q.text)); assert.ok(q.target === f.target || runMap(B, w).broken === 0); }
    ok(nights.size >= 8 && maps.size >= 40, `the thing to remember changes with the round (${nights.size} for nights, ${maps.size} for exports)`); }
  { let zero = 0, low = 0, dots = 0; for (let k = 1; k <= 120; k++) { const B = mapBoard('chartbridge', k * 101, 4), f = B.fields.find(x => x.target === 'pulse'); if (f) { zero += f.treat === 'zero'; low += B.sample.some(x => x.truth.pulse !== '' && +x.truth.pulse < 40); } const all = runMap(B, Object.fromEntries(B.fields.map(x => [x.target, { src: x.src, treat: x.treats[0] }]))); dots += all.lines.some(l => l.bad.some(b => /\."\./.test(b.text))); }
    ok(!zero && !low && !dots, 'an empty heart rate never means zero, nobody has a pulse of 3, and no sentence ends twice'); }

  // which system comes up: all nine, and never the one you just had
  const came = new Set(); let again = false; for (let sd = 1; sd < 200; sd++) { const a = roundSystem(sd, 'quarry'); came.add(a); if (a === 'quarry') again = true; }
  ok(came.size === 8 && !again, 'any system but the last one can come up');

  // finishing a round records the service log and a skill-map entry
  const before = DRILLS.hist.length;
  let out = finishRound('maps', 'quarry', 42, 1, 'money');
  ok(yardPoints() === 0 && out.gained === 0 && redOf('quarry')?.k === 'money', 'a round that went wrong gives no point, and leaves a red card');
  ok(!out.cleared && YARD.maps.tries === 1 && YARD.maps.clears === 0 && levelOf('quarry') === 1, 'one star leaves a system at Seen');
  out = finishRound('maps', 'quarry', 43, 3);
  ok(out.cleared && out.best && YARD.maps.stars === 3 && levelOf('quarry') === 2 && YARD.sys.quarry.right === 2, 'three stars count twice');
  ok(!redOf('quarry') && yardPoints() === 2, 'getting it right takes the red card off');
  out = finishRound('nights', 'relaydesk', 44, 2);
  ok(YARD.nights.tries === 1 && YARD.nights.clears === 1 && levelOf('relaydesk') === 2 && out.gained === 2, 'two stars count once, and the points show');
  finishRound('nights', 'quarry', 45, 2); ok(levelOf('quarry') === 3, 'three right makes a system Known');
  for (const id of ['paperline', 'gatekeeper']) out = finishRound('nights', id, 46, 0, 'slow');
  ok(yardPoints() === 5 && !out.promoted && reds().length === 2, 'meeting systems doesn\'t move you up');
  { const v = YARD.sys.relaydesk; v.right += 5; ok(rankOf().name === 'Coupler', 'getting them right does'); v.right -= 5; }
  setDefended('quarry'); setDefended('nope'); ok(YARD.dv.quarry === 1 && !('nope' in YARD.dv), 'a defended system is remembered');
  ok(DRILLS.hist.length === before + 6 && DRILLS.hist.at(-1).kind === 'integration', 'it counts toward the skill map');
  ok(metCount() === 4 && levelOf('ticketdesk') === 0, 'systems you have not met stay Not met');
  const map = skillMap(), integ = map.find(s => s.id === 'integration');
  ok(map.length === SKILLS.length && integ && integ.level > 0, 'Integrating with customer systems has evidence on the skill map');
  ok(kindOf('integration')?.label === 'Integration Yard' && !DRILL_KINDS.some(k => k.id === 'integration'), 'integration is a practice kind, not a five-minute drill');
  // reload keeps it
  loadYard(); ok(metCount() === 4 && YARD.maps.tries === 2 && YARD.nights.tries === 4 && YARD.nights.stars === 2 && YARD.dv.quarry === 1 && redOf('paperline')?.g === 'night' && yardPoints() === 5, 'the service log survives a reload');
  // levels climb with right answers
  const id = 'relaydesk'; for (let k = 0; k < 6; k++) { const v = YARD.sys[id]; v.seen++; v.right++; }
  ok(levelOf(id) === 4, 'six or more right makes a system Expert');
  ok(serviceLog().length === 9 && serviceLog().find(s => s.id === id).level === 4, 'the service log lists all nine with levels');
  // Yard rank: points are the sum of levels; ranks climb in order and the bar points at the next one
  ok(MAX_POINTS === 36 && RANKS[0].at === 0 && RANKS.every((r, k) => !k || r.at > RANKS[k - 1].at) && RANKS.at(-1).at <= MAX_POINTS, 'five ranks in order, the top one reachable');
  ok(yardPoints() === 7 && rankOf().name === 'Coupler' && rankOf().need === 7 && rankOf().next === 'Signal tech', `points follow the service log (${yardPoints()})`);
  ok(rankOf(0).name === 'Yard hand' && rankOf(0).pct === 0 && rankOf(36).name === 'Yard master' && rankOf(36).next === null && rankOf(36).pct === 1, 'rank ends: Yard hand at 0, Yard master at the top');
  ok(rankOf(10).pct > 0 && rankOf(10).pct < 1, 'the bar fills between ranks');
  ok(RANKS.every(r => r.says.length > 20 && r.work.length > 40), 'every rank says what it means and what changes in your rounds');
  ok(secondRun(0, 3) === 2 && secondRun(0, 2) === 1 && secondRun(2, 1) === 2, 'a second run earns one star less, and never takes one away');

  // every system has a customer's own words, without the plan's wording
  ok(SYSTEMS.every(s => s.ask && s.ask.who && s.ask.says.length > 40 && !s.plans.some(p => s.ask.says.includes(p.slice(0, 30)))), 'every system has a customer answer that is not a plan');

  // guessing doesn't pay, a blind second try included
  { let n = 0, night = 0, map = 0; const r = rng(5);
    for (const s of SYSTEMS) for (let k = 1; k <= 25; k++) { n++;
      const j = nightJob(s.id, k * 77, 0), p = Object.fromEntries(jobDials(j).map(d => [d.id, any(r, d.opts).id])), a = runNight(j, p), q = { ...p }; for (const f of a.faults) q[f.dial] = any(r, DIALS.find(d => d.id === f.dial).opts.filter(o => o.id !== p[f.dial])).id; night += secondRun(a.stars, runNight(j, q).stars) >= 2;
      const B = mapBoard(s.id, k * 77, 0), g = f => ({ src: any(r, f.cols).name, treat: any(r, f.treats) }), w = Object.fromEntries(B.fields.map(f => [f.target, g(f)])), x = runMap(B, w); x.lines.forEach((l, i) => { if (!l.ok) w[l.target] = g(B.fields[i]); }); map += secondRun(x.stars, runMap(B, w).stars) >= 2; }
    ok(night / n < 0.27 && map / n < 0.1, `blind guessing with a second try seldom counts (nights ${(night / n).toFixed(2)}, maps ${(map / n).toFixed(2)})`); }

  // Log Detective
  const c1 = logCase(7);
  ok(JSON.stringify(c1) === JSON.stringify(logCase(7)) && c1.length === LOG_N && new Set(c1.map(c => c.id)).size === LOG_N, 'a case is three seeded logs from different systems');
  const fixAt = new Set(); for (let sd = 1; sd < 60; sd++) logCase(sd).forEach(c => fixAt.add(c.fix));
  ok(fixAt.size === 3, 'the right fix shows up in every position across cases');
  const it = c1[0];
  ok(judgeLog(it, it.culprit, it.fix).ok, 'right line and right fix solves a log');
  ok(!judgeLog(it, it.culprit, (it.fix + 1) % 3).ok && judgeLog(it, it.culprit, (it.fix + 1) % 3).lineOk, 'right line with the wrong fix does not');
  ok(!judgeLog(it, (it.culprit + 1) % it.lines.length, it.fix).ok, 'right fix on the wrong line does not');
  const right = c1.map(c => ({ line: c.culprit, fix: c.fix }));
  const lo = finishLogs(7, [right[0], right[1], { line: (c1[2].culprit + 1) % c1[2].lines.length, fix: c1[2].fix }], 90);
  ok(lo.cleared && lo.right === LOG_CLEAR && lo.fast, 'two of three clears the logs; under a minute a log counts as fast');
  ok(lo.rank && lo.rank.points === yardPoints() && lo.gained >= 0, 'the log result carries your rank and the points gained');
  ok(!finishLogs(7, [right[0], {}, {}], 0).cleared, 'one of three does not');
  ok(YARD.logs.tries === 2 && YARD.logs.clears === 1, 'log tries and clears are counted');
  // stars: right line, right fix, no hint; the best total is kept
  ok(lo.stars === 7 && lo.maxStars === 9, `two solved without hints and one right fix make 7 of 9 stars (${lo.stars})`);
  ok(YARD.logs.stars === 7, 'the best star total is kept');
  const jr = judgeLog(it, it.culprit, it.fix);
  ok(logStars(jr, false) === 3 && logStars(jr, true) === 2 && logStars(judgeLog(it, it.culprit, (it.fix + 1) % 3), false) === 1, 'a hint costs one star; a half-right log earns one');
  // every log names a loud symptom line that is not the cause, says why, and Dex's shortlist keeps the cause in play
  ok(SYSTEMS.every(s => s.logs.every(L => Number.isInteger(L.trap) && L.trap !== L.culprit && L.trap >= 0 && L.trap < L.lines.length && L.trapWhy.length > 40)), 'every log has a symptom line that is not where it broke, with a reason');
  // one log in three is written by hand, and all eighteen turn up; the others come from a night with one setting wrong
  const shown = new Set(), kinds = new Set(), G = { 'strong': [], 'loudest line': [], 'line after the first trouble': [], 'longest fix': [], random: [] }; let match = true, mix = true, sound = true, wide = 0; const made = new Set();
  for (let sd = 1; sd < 400; sd++) {
    const c = logCase(sd, sd % 5), r = rng(sd), hand = c.filter(x => !x.made); if (hand.length !== 1 || new Set(c.filter(x => x.made).map(x => x.made)).size !== 2) mix = false;
    hand.forEach(x => { shown.add(`${x.id}:${x.v}`); const L = SYSTEMS.find(s => s.id === x.id).logs[x.v], j = judgeLog(x, x.culprit, x.fix); if (!j.ok || j.why !== L.why || j.trap !== L.trap || x.lines.join() !== L.lines.join()) match = false; });
    c.filter(x => x.made).forEach(x => { kinds.add(x.made); made.add(x.lines.join('\n')); const j = judgeLog(x, x.culprit, x.fix); if (!j.ok || !j.why || !j.trapWhy || !j.card || x.trap <= x.culprit || !x.note?.says || BRANDS.test(x.lines.join(' ') + x.fixes.join(' '))) sound = false; wide = Math.max(wide, ...x.lines.map(l => l.length)); });
    const score = f => c.reduce((n, x) => { const [l, fx] = f(x); return n + logStars(judgeLog(x, l, fx), false); }, 0) / 3, longest = x => x.fixes.indexOf(x.fixes.reduce((a, b) => (b.length > a.length ? b : a)));
    const loud = x => { const k = x.lines.findIndex(l => /ERROR|429|401|403|timeout|no answer|WARN|reset|can't|not found/i.test(l)); return k < 0 ? 0 : k; };
    G.strong.push(score(x => [x.culprit, x.fix])); G['loudest line'].push(score(x => [Math.max(0, x.lines.findIndex(l => /ERROR/.test(l))) || x.lines.length - 1, longest(x)])); G['line after the first trouble'].push(score(x => [Math.min(x.lines.length - 1, loud(x) + 1), Math.floor(r() * 3)]));
    G['longest fix'].push(score(x => [Math.floor(r() * x.lines.length), longest(x)])); G.random.push(score(x => [Math.floor(r() * x.lines.length), Math.floor(r() * 3)]));
  }
  const LG = Object.fromEntries(Object.entries(G).map(([k, v]) => [k, avg(v)])); report('Log Detective, average stars a log', LG);
  ok(shown.size === 18, `every one of the 18 logs turns up in some case (${shown.size})`);
  ok(match, 'the reveal explains the log that was shown');
  ok(mix && sound && kinds.size === LOG_KINDS.length, `two made logs a case, never the same flaw twice, all ${LOG_KINDS.length} flaws turn up, and each explains itself`);
  ok(made.size > 700 && wide <= 74, `made logs don't repeat (${made.size}) and fit the terminal (${wide})`);
  ok(LG.strong === 3 && Object.entries(LG).every(([k, v]) => k === 'strong' || v < 1.5), 'only reading the log solves it');
  const len = lv => avg([...Array(60).keys()].map(k => nightLog('relaydesk', k + 1, lv).lines.length)); ok(len(4) > len(0) + 2, `higher ranks get longer logs (${len(0).toFixed(1)} to ${len(4).toFixed(1)} lines)`);
  ok(LOG_KINDS.every(k => { const d = logDefence(k); return d.q.length > 20 && d.good && d.bad.length >= 2 && !d.bad.includes(d.good); }), 'every flaw comes back as a question about another job');
  let short = true; for (let sd = 1; sd < 40; sd++) logCase(sd).forEach(c => { if (c.shortlist.length !== 3 || new Set(c.shortlist).size !== 3 || !c.shortlist.includes(c.culprit) || !c.shortlist.includes(c.trap)) short = false; });
  ok(short, "Dex's hint leaves three different lines, including where it broke and the symptom");
  // the save file keeps integration entries
  const ps = parseSave(exportText()); ok(ps.ok && ps.data.drills.some(d => d.kind === 'integration'), 'the save file keeps Yard results');

  // corrupt state loads clean
  globalThis.localStorage.setItem('fdeg2.yard', JSON.stringify({ sys: { nope: { seen: 3 }, quarry: { seen: 'x', right: -2 } }, wire: 5 }));
  loadYard(); ok(!YARD.sys.nope && levelOf('quarry') === 0 && YARD.wire.tries === 0, 'bad saved state is cleaned on load');
  globalThis.localStorage.setItem('fdeg2.yard', JSON.stringify({ wire: { tries: 2, best: 4, clears: 1, stars: 99 } }));
  loadYard(); ok(YARD.wire.stars === 4 && YARD.wire.tries === 2 && YARD.maps.tries === 0, 'an old save loads, with its Wire It Up record kept and capped');
  globalThis.localStorage.setItem('fdeg2.yard', JSON.stringify({ maps: { tries: 1, stars: 9 }, nights: 'x', dv: { quarry: 1, nope: 4 } }));
  loadYard(); ok(YARD.maps.stars === 3 && YARD.nights.tries === 0 && YARD.dv.quarry === 1 && !YARD.dv.nope, 'the new slots are cleaned on load too');
  // a save from before the rule keeps every point it had; a system met since then has to be got right
  globalThis.localStorage.setItem('fdeg2.yard', JSON.stringify({ sys: { quarry: { seen: 2, right: 0 }, vaultline: { seen: 4, right: 3 } } }));
  loadYard(); ok(yardPoints() === 4, 'an old save keeps its points'); finishRound('nights', 'clientmcp', 9, 0, 'bad'); loadYard(); ok(yardPoints() === 4 && pointsOf('quarry') === 1 && pointsOf('clientmcp') === 0, 'and keeps them after new rounds');
  globalThis.localStorage.setItem('fdeg2.yard', JSON.stringify({ v: 2, red: { quarry: { g: 'map', k: 'money' }, nope: { g: 'map', k: 'money' }, vaultline: { g: 'x', k: '<b>' }, relaydesk: 7 } }));
  loadYard(); ok(redOf('quarry') && reds().length === 1, 'red cards are cleaned on load');
  resetYard(); ok(metCount() === 0, 'reset clears the service log');
  return n;
}
