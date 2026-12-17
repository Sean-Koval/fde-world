// Cases for team.test.mjs: profile cleaning, the points formula, ranking and the team board sync against a fake db.
import './ls-mock.mjs';
import { quality, roundPoints, drillPoints, computeBoard, cleanRow, rowFor, rankRows, weekKey } from '../../game/src/core/points.js';
import { cleanName, cleanLook, saveProfile, PROFILE, clearProfile, DEFAULT_LOOK, lookKey, randomLook, PARTS } from '../../game/src/core/profile.js';
import { TEAM, connectTeam, maybeSync, _resetTeam } from '../../game/src/core/team.js';
import { PRO } from '../../game/src/core/progress.js';
import { DRILLS, parseSave, exportText } from '../../game/src/core/career.js';

// A small stand-in for the artifact db: one collection, rules enforced like players/{self}.
function fakeDb(me, opts = {}) {
  const docs = new Map(); const subs = new Set(); let writes = 0;
  const snap = () => ({ docs: [...docs].map(([id, d]) => ({ id, exists: true, data: () => Object.freeze(JSON.parse(JSON.stringify(d))) })), metadata: { fromCache: false } });
  const emit = () => subs.forEach(f => f(snap()));
  return {
    docs, get writes() { return writes; },
    collection: () => ({ onSnapshot(f) { subs.add(f); setTimeout(() => f(snap()), 0); return () => subs.delete(f); } }),
    doc(path) {
      const id = path.split('/')[1];
      return {
        async set(v) { if (opts.readonly || id !== me) { const e = new Error('denied'); e.code = 'invalid_argument'; throw e; } writes++; docs.set(id, v); emit(); },
        async delete() { if (id !== me) { const e = new Error('denied'); e.code = 'invalid_argument'; throw e; } writes++; docs.delete(id); emit(); },
      };
    },
  };
}
const tick = (ms = 80) => new Promise(r => setTimeout(r, ms));

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };

  /* profile */
  eq(cleanName('  Ada\u202e  Lovelace\u0000 '), 'Ada Lovelace', 'name strips control and bidi characters');
  eq(cleanName('x'.repeat(40)).length, 24, 'name capped at 24');
  eq(cleanLook({ skin: 9, hair: 'mohawk', acc: ['beard', 'headscarf', 'cape'] }).hair, DEFAULT_LOOK.hair, 'unknown hair falls back');
  eq(cleanLook({ acc: ['beard', 'headscarf', 'cape'] }).acc, ['beard'], 'beard and headscarf exclusive, unknown dropped');
  eq(cleanLook({ skin: '3' }).skin, 3, 'skin from string');
  ok(!saveProfile({ name: '   ' }).ok, 'empty name refused');
  const r = saveProfile({ name: 'Sean', look: { ...DEFAULT_LOOK, hair: 'curly' } }); ok(r.ok && PROFILE.p.board === true, 'profile saved, board on by default');
  ok(JSON.parse(localStorage.getItem('fdeg2.profile')).name === 'Sean', 'profile persisted');
  ok(lookKey(DEFAULT_LOOK) !== lookKey({ ...DEFAULT_LOOK, hair: 'curly' }), 'look keys differ');
  for (let i = 0; i < 30; i++) { const l = randomLook(); ok(Object.keys(PARTS).every(k => PARTS[k].includes(l[k])), 'random look valid'); }

  /* points */
  eq(quality(4), 1, 'q 4.0'); eq(quality(1), 0, 'q 1.0'); eq(quality(9), 1, 'q clamped');
  const R = (sid, avg, extra = {}) => ({ sid, name: sid, avg, date: '2026-12-14', at: 1000, verdict: 'Hire', af: 0, ...extra });
  eq(roundPoints(R('fs-dispute-01', 4)), 100, 'tier 3 perfect = 100');
  eq(roundPoints(R('fs-dispute-01', 3.25)), 56, 'tier 3 hire = 56');
  eq(roundPoints(R('fs-dispute-01', 3.5)), 69, 'tier 3 3.5 = 69');
  eq(roundPoints(R('fs-dispute-01', 2.75)), 34, 'tier 3 2.75 = 34');
  eq(roundPoints(R('fs-onboard-01', 4)), 80, 'tier 2 weight');
  eq(roundPoints(R('fs-ap-01', 4)), 150, 'tier 5 weight');
  eq(roundPoints(R('fs-dispute-01', 4, { af: 1 })), 50, 'auto-fail halves');
  eq(drillPoints([{ score: 1 }, { score: 1 }, { score: 4 }, { score: 4 }]), 17, 'drills use the last three');
  eq(drillPoints([{ score: 1 }, { score: 4 }, { score: 4 }, { score: 4 }]), 25, 'drill max 25');
  eq(weekKey('2026-12-17'), '2026-12-14', 'week starts Monday'); eq(weekKey('2026-12-14'), '2026-12-14', 'Monday is its own week');

  // replays: only the best round per company counts, more rounds never add for the same company
  const hist = [R('fs-dispute-01', 3.0), R('fs-dispute-01', 3.8), R('fs-dispute-01', 2.0), R('fs-onboard-01', 3.5, { date: '2026-12-01' })];
  const b = computeBoard(hist, [], '2026-12-17');
  eq(b.best.length, 2, 'one entry per company'); eq(b.rounds, roundPoints(R('fs-dispute-01', 3.8)) + roundPoints(R('fs-onboard-01', 3.5)), 'best per company summed');
  const many = computeBoard([...hist, ...Array(20).fill(R('fs-dispute-01', 3.0))], [], '2026-12-17');
  eq(many.total, b.total, 'grinding a company with weaker rounds adds nothing');
  eq(b.week, roundPoints(R('fs-dispute-01', 3.8)), 'this week counts only this week');
  const imp = computeBoard([R('fs-ap-01', 4, { imp: true })], [{ kind: 'judge', score: 4, imp: true, date: '2026-12-15' }], '2026-12-17');
  eq(imp.total, 0, 'imported rounds and drills do not score');
  // prev row from another device keeps a better score
  const prev = rowFor({ name: 'Sean', look: DEFAULT_LOOK }, computeBoard([R('legal-nda-01', 4)], [{ kind: 'stats', score: 4, date: '2026-12-15' }], '2026-12-17'), {});
  const merged = computeBoard(hist, [], '2026-12-17', prev);
  ok(merged.best.some(x => x.sid === 'legal-nda-01'), 'prev bests kept'); eq(merged.dr.stats, 25, 'prev drill points kept');

  // untrusted rows
  const bad = cleanRow({ name: '<img onerror=x>'.repeat(3), best: [{ sid: 'fs-ap-01', pts: 9e9, avg: 99 }, 'x', null], dr: { judge: 999 }, total: 1e9, weekKey: 'nope' });
  eq(bad.best[0].pts, 150, 'pts clamped'); eq(bad.dr.judge, 25, 'drill clamped'); eq(bad.total, 175, 'total recomputed, not trusted'); eq(bad.weekKey, '', 'bad week key'); eq(bad.name.length, 24, 'name capped');

  // ranking and ties
  const row = (name, pts, qual, reachedAt) => ({ ...cleanRow({ name, best: [{ sid: 's', pts, avg: qual }], qual, reachedAt }), id: name });
  const ranked = rankRows([row('B', 50, 3.0, 5), row('A', 50, 3.0, 9), row('C', 50, 3.6, 7), row('D', 80, 3.0, 1)], 'all');
  eq(ranked.map(r => r.name), ['D', 'C', 'B', 'A'], 'points, then quality, then earlier');
  eq(ranked.map(r => r.rank), [1, 2, 3, 3], 'equal points and quality share a rank');

  /* team sync against a fake db */
  PRO.hist.length = 0; PRO.hist.push(R('fs-dispute-01', 3.8, { date: '2026-12-16' })); DRILLS.hist.length = 0;
  _resetTeam();
  const db = fakeDb('u1');
  const win = { claude: { use: async n => n === 'db' ? db : { id: async () => 'u1', can: async () => true, profiles: async ids => Object.fromEntries(ids.map(i => [i, { name: 'Acct ' + i }])) } } };
  await connectTeam(win); await tick();
  eq(TEAM.state, 'on', 'connected'); ok(db.docs.has('u1'), 'own row written after load');
  eq(db.docs.get('u1').name, 'Sean', 'row has the chosen name'); eq(db.docs.get('u1').best[0].pts, 87, 'row has the best round');
  const w = db.writes; await maybeSync(); await tick(); eq(db.writes, w, 'no write when nothing changed');
  PRO.hist.push(R('fs-onboard-01', 4, { date: '2026-12-16' })); await maybeSync(); await tick(); eq(db.writes, w + 1, 'writes when points change');
  eq(TEAM.names.u1, 'Acct u1', 'account names resolved');
  saveProfile({ name: 'Sean', look: DEFAULT_LOOK, board: false }); await maybeSync(); await tick(); ok(!db.docs.has('u1'), 'opting out removes the row');
  // read-only teammate
  _resetTeam(); saveProfile({ name: 'Viewer', look: DEFAULT_LOOK });
  const ro = fakeDb('u2', { readonly: true });
  await connectTeam({ claude: { use: async n => n === 'db' ? ro : { id: async () => 'u2', can: async () => null } } }); await tick();
  eq(TEAM.state, 'readonly', 'rejected write turns the board read-only');
  _resetTeam(); await connectTeam({}); eq(TEAM.state, 'unavailable', 'outside claude.ai the board is unavailable');

  /* save files carry the profile and mark imports */
  const p = parseSave(exportText()); ok(p.ok && p.data.profile && p.data.profile.name === 'Viewer', 'profile in save file');
  ok(p.data.pro.hist.every(h => h.imp), 'imported rounds marked');
  clearProfile();
  return n;
}
