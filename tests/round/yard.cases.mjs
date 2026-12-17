// The Integration Yard's rules, run by yard.test.mjs after bundling (core modules import JSON).
import './ls-mock.mjs';
import { SYSTEMS, WIRE_N, WIRE_CLEAR, LOG_N, LOG_CLEAR, YARD, loadYard, resetYard, levelOf, serviceLog, metCount,
  wireBoard, runWire, finishWire, logCase, judgeLog, finishLogs, logStars, RANKS, rankOf, yardPoints, MAX_POINTS } from '../../game/src/core/yard.js';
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

  // Wire It Up: seeded, four distinct systems, the right plan moves around
  const b1 = wireBoard(42), b2 = wireBoard(42);
  ok(JSON.stringify(b1) === JSON.stringify(b2), 'same seed, same board');
  ok(b1.length === WIRE_N && new Set(b1.map(b => b.id)).size === WIRE_N, 'a board has four different systems');
  const where = new Set(); for (let sd = 1; sd < 60; sd++) wireBoard(sd).forEach(b => where.add(b.answer));
  ok(where.size === 3, 'the right plan shows up in every position across boards');
  const seen = new Set(); for (let sd = 1; sd < 60; sd++) wireBoard(sd).forEach(b => seen.add(b.id));
  ok(seen.size === 9, 'every system turns up on some board');
  for (const b of b1) ok(SYSTEMS.find(s => s.id === b.id).plans[0] === b.plans[b.answer], `${b.id}: answer index points at the right plan`);
  const allRight = b1.map(b => b.answer), oneWrong = b1.map((b, i) => i === 0 ? (b.answer + 1) % 3 : b.answer), twoWrong = b1.map((b, i) => i < 2 ? (b.answer + 1) % 3 : b.answer);
  ok(runWire(42, allRight).cleared && runWire(42, allRight).right === 4, 'all right clears the board');
  ok(runWire(42, oneWrong).cleared && runWire(42, oneWrong).right === WIRE_CLEAR, 'three of four clears it');
  ok(!runWire(42, twoWrong).cleared, 'two of four does not');
  ok(!runWire(42, [null, null, null, null]).cleared, 'no picks clears nothing');
  ok(runWire(42, oneWrong).res.every(r => r.quirk && r.why && r.card), 'each line comes back with its quirk, reason and pattern');

  // finishing records the service log and a skill-map entry
  const before = DRILLS.hist.length;
  const out = finishWire(42, oneWrong);
  ok(out.cleared && YARD.wire.tries === 1 && YARD.wire.clears === 1 && YARD.wire.best === 3, 'a finished board is counted');
  ok(out.stars === 3 && out.maxStars === 4 && out.best && YARD.wire.stars === 3, 'a board earns a star for each line that holds, and keeps the best');
  ok(out.gained === 7 && out.rank.points === 7 && out.promoted === 'Coupler', `first board: 4 met (1 each) + 3 used (1 more each) = 7 points, promoted to Coupler (${out.gained}, ${out.promoted})`);
  ok(DRILLS.hist.length === before + 1 && DRILLS.hist.at(-1).kind === 'integration', 'it counts toward the skill map');
  ok(metCount() === 4, 'the four systems on the board are now met');
  ok(levelOf(b1[0].id) === 1 && levelOf(b1[1].id) === 2, 'a miss leaves a system at Seen; a right answer makes it Used');
  ok(levelOf(SYSTEMS.find(s => !b1.some(b => b.id === s.id)).id) === 0, 'systems not on the board stay Not met');
  const map = skillMap(), integ = map.find(s => s.id === 'integration');
  ok(map.length === SKILLS.length && integ && integ.level > 0, 'Integrating with customer systems has evidence on the skill map');
  ok(kindOf('integration')?.label === 'Integration Yard' && !DRILL_KINDS.some(k => k.id === 'integration'), 'integration is a practice kind, not a five-minute drill');
  // reload keeps it
  loadYard(); ok(metCount() === 4 && YARD.wire.tries === 1, 'the service log survives a reload');
  // levels climb with right answers
  const id = b1[1].id; for (let k = 0; k < 6; k++) { const v = YARD.sys[id]; v.seen++; v.right++; }
  ok(levelOf(id) === 4, 'six or more right makes a system Expert');
  ok(serviceLog().length === 9 && serviceLog().find(s => s.id === id).level === 4, 'the service log lists all nine with levels');
  // Yard rank: points are the sum of levels; ranks climb in order and the bar points at the next one
  ok(MAX_POINTS === 36 && RANKS[0].at === 0 && RANKS.every((r, k) => !k || r.at > RANKS[k - 1].at) && RANKS.at(-1).at <= MAX_POINTS, 'five ranks in order, the top one reachable');
  ok(yardPoints() === 9 && rankOf().name === 'Coupler' && rankOf().need === 5 && rankOf().next === 'Signal tech', `points follow the service log (${yardPoints()})`);
  ok(rankOf(0).name === 'Yard hand' && rankOf(0).pct === 0 && rankOf(36).name === 'Yard master' && rankOf(36).next === null && rankOf(36).pct === 1, 'rank ends: Yard hand at 0, Yard master at the top');
  ok(rankOf(10).pct > 0 && rankOf(10).pct < 1, 'the bar fills between ranks');
  ok(RANKS.every(r => r.says.length > 20), 'every rank says what it means');

  // every system has a customer's answer for Wire It Up's questions, in the customer's voice, without the plan's wording
  ok(SYSTEMS.every(s => s.ask && s.ask.who && s.ask.says.length > 40 && !s.plans.some(p => s.ask.says.includes(p.slice(0, 30)))), 'every system has a customer answer that is not a plan');
  ok(wireBoard(42).every(b => b.ask && b.ask.says), 'the board carries each customer answer');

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
  // both logs of each system turn up across seeds, and the reveal reads from the log that was shown
  const shown = new Set(); for (let sd = 1; sd < 200; sd++) logCase(sd).forEach(c => shown.add(`${c.id}:${c.v}`));
  ok(shown.size === 18, `every one of the 18 logs turns up in some case (${shown.size})`);
  let match = true; for (let sd = 1; sd < 60; sd++) logCase(sd).forEach(c => { const L = SYSTEMS.find(s => s.id === c.id).logs[c.v], j = judgeLog(c, c.culprit, c.fix); if (!j.ok || j.why !== L.why || j.trap !== L.trap || c.lines.join() !== L.lines.join()) match = false; });
  ok(match, 'the reveal explains the log that was shown');
  let short = true; for (let sd = 1; sd < 40; sd++) logCase(sd).forEach(c => { if (c.shortlist.length !== 3 || new Set(c.shortlist).size !== 3 || !c.shortlist.includes(c.culprit) || !c.shortlist.includes(c.trap)) short = false; });
  ok(short, "Dex's hint leaves three different lines, including where it broke and the symptom");
  // the save file keeps integration entries
  const ps = parseSave(exportText()); ok(ps.ok && ps.data.drills.some(d => d.kind === 'integration'), 'the save file keeps Yard results');

  // corrupt state loads clean
  globalThis.localStorage.setItem('fdeg2.yard', JSON.stringify({ sys: { nope: { seen: 3 }, quarry: { seen: 'x', right: -2 } }, wire: 5 }));
  loadYard(); ok(!YARD.sys.nope && levelOf('quarry') === 0 && YARD.wire.tries === 0, 'bad saved state is cleaned on load');
  globalThis.localStorage.setItem('fdeg2.yard', JSON.stringify({ wire: { tries: 2, best: 4, clears: 1, stars: 99 } }));
  loadYard(); ok(YARD.wire.stars === WIRE_N && YARD.wire.tries === 2, 'saved wire stars are kept and capped');
  resetYard(); ok(metCount() === 0, 'reset clears the service log');
  return n;
}
