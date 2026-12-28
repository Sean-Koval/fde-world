// The company floors: every plan can be walked, and what looking round tells you follows docs/FLOORS.md.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { floorOf, standFor, PLANS } from '../../game/src/floors/index.js';
import { PIECES } from '../../game/src/art/hd/furniture.js';
import { MOUNTS } from '../../game/src/art/hd/mounts.js';
import { FLOORS, WALLS } from '../../game/src/art/hd/grounds.js';
import { blocked, slide, route } from '../../game/src/floors/walk.js';
import { takeLook, ledBy, argues, LED_MAX } from '../../game/src/core/floor.js';
import { newRound } from '../../game/src/core/round-state.js';
import { scriptedRef } from '../../game/src/core/referee.js';
import { ANIMS } from '../../game/src/art/people/poses.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIR = path.join(ROOT, 'game/src/floors/plans');
const json = f => JSON.parse(readFileSync(path.join(ROOT, 'game/src/data', f), 'utf8'));
const KINDS = ['screen', 'chart', 'pile', 'binder', 'board', 'notice', 'shadow'], SAYS = ['fact', 'clue', 'counter', 'color'];
const SETS = path.join(ROOT, 'game/src/art/hd/sets');
export async function loadPlans(only) {
  for (const f of readdirSync(SETS)) if (f !== 'index.js') try { await import(pathToFileURL(path.join(SETS, f)).href); } catch (e) { if (!only) throw e; console.log(`(${f} does not load: ${e.message})`); }
  for (const f of readdirSync(DIR)) try { const m = await import(pathToFileURL(path.join(DIR, f)).href), id = m.default.id; if (!only || only.includes(id) || id === 'fs-onboard-01') PLANS[id] = m.default; } catch (e) { if (!only) throw e; console.log(`(${f} does not load: ${e.message})`); }
  return PLANS;
}
export const scenarios = () => { const s = json('scenarios.json'), l = Array.isArray(s) ? s : Object.values(s.scenarios || s), f = json('floors.json'); return l.map(x => ({ ...x, floor: f[x.id] || null })); };
const words = t => String(t).toLowerCase().replace(/[^a-z0-9%$. ]+/g, ' ').replace(/\.(\s|$)/g, ' ').split(/\s+/).filter(Boolean);
export const strings = o => typeof o === 'string' ? [o] : typeof o === 'number' ? [String(o)] : Array.isArray(o) ? o.flatMap(strings) : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [];
const nums = t => new Set((String(t).match(/\$?\d[\d,]*(?:\.\d+)?%?/g) || []).map(n => n.replace(/[$,]/g, '')).filter(n => n.replace(/\D/g, '').length > 1 || n.endsWith('%')));
const WORDNUM = /\b(?:in|of) (?:ten|five|four|three)\b|\bhalf\b|\bthird of\b/i;
const runs = (t, n) => { const w = words(t), s = new Set(); for (let i = 0; i + n <= w.length; i++) s.add(w.slice(i, i + n).join(' ')); return s; };

// One plan: rooms joined, everyone reachable, nothing standing in the furniture. Returns the problems.
export function planProblems(id, plan, sc) {
  const bad = [], say = m => bad.push(`${id}: ${m}`); let f; const w = plan.map[0].length;
  plan.map.forEach((r, i) => { if (r.length !== w) say(`map row ${i} is ${r.length} wide, not ${w}`); }); if (bad.length) return bad;
  for (const [n] of plan.items || []) if (!PIECES[n]) say(`no furniture called ${n}`); for (const [n] of plan.walls || []) if (!MOUNTS[n]) say(`no wall piece called ${n}`);
  for (const [k, r] of Object.entries(plan.rooms)) { if (!FLOORS[r.floor]) say(`room ${k}: no floor ${r.floor}`); if (!WALLS[r.wall]) say(`room ${k}: no wall ${r.wall}`); if (!r.name) say(`room ${k} has no name`); }
  // weather belongs in outside walls; between two rooms it's a pane of glass
  for (const [n, x, y] of plan.walls || []) if (/^window/.test(n)) { const up = (plan.map[y - 1] || '')[Math.floor(x + 0.5)] || ' ', here = (plan.map[y] || '')[Math.floor(x + 0.5)]; if (up !== ' ') say(`${n} at ${x}, ${y} hangs between two rooms (use glass)`); if (here !== '#') say(`${n} at ${x}, ${y} isn't on a wall`); }
  if (bad.length) return bad;
  try { f = floorOf(id, plan); } catch (e) { say('does not parse: ' + e.message); return bad; }
  const g = f.g, okAt = (x, y) => { const c = f.nav.nearestWalkable(Math.floor(x / 8), Math.floor(y / 8), 2); return !!c && !!f.ok[f.nav.idx(...c)]; };
  if (blocked(f.solids, f.door.inside.x, f.door.inside.y)) say('the front door opens onto furniture');
  for (const k of Object.keys(plan.rooms)) { let n = 0, all = 0; for (let y = 0; y < f.nav.h; y++) for (let x = 0; x < f.nav.w; x++) if (g.at(x >> 1, y >> 1) === k && f.nav.walkable(x, y)) { all++; if (f.ok[f.nav.idx(x, y)]) n++; } if (!all) say(`room ${k} has no floor to walk on`); else if (n / all < 0.8) say(`${plan.rooms[k].name}: only ${Math.round(100 * n / all)}% of its floor can be reached from the door`); }
  // push every way for a long while, from a few seeds: you never end up inside anything
  const D8 = [[2, 0], [-2, 0], [0, 2], [0, -2], [1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]; for (let seed = 1; seed < 5; seed++) { let x = f.door.inside.x, y = f.door.inside.y, r = 12345 * seed; for (let i = 0; i < 24000; i++) { if (i % 6 === 0) r = (r * 1103515245 + 12345) & 0x7fffffff; const [dx, dy] = D8[(r >> 8) % 8]; ({ x, y } = slide(f.solids, x, y, dx, dy)); if (blocked(f.solids, x, y)) { say(`walking gets you inside something at ${Math.round(x)}, ${Math.round(y)}`); seed = 9; break; } } }
  const near = (what, q, max = 44) => { const s = standFor(f, q), d = Math.hypot(s.x - q.x * 16, s.y - q.y * 16); if (!okAt(s.x, s.y)) say(`${what} can't be walked up to`); else if (d > max) say(`${what}: the nearest place to stand is ${Math.round(d)} units away`); return s; };
  const inside = (what, q) => { if (!plan.rooms[g.at(Math.floor(q.x), Math.floor(q.y - 0.1))]) say(`${what} stands in a wall`); };
  for (const c of sc ? sc.cast : []) { const q = (plan.people || {})[c.id]; if (!q) say(`${c.id} has no place`); else { near(c.id, q); inside(c.id, q); } }
  for (const s of plan.staff || []) { inside(s.id, s); if (!s.walk) near(s.id, s); else for (const [x, y] of s.walk) { inside(`${s.id}'s walk`, { x, y }); if (!okAt(x * 16, y * 16)) say(`${s.id} walks to ${x}, ${y}, which can't be reached`); } }
  // the walkers' whole way is clear, not only their stops
  for (const s of (plan.staff || []).filter(q => q.walk)) s.walk.forEach(([x, y], i) => { const [a, b] = s.walk[(i + 1) % s.walk.length], pts = route(f.nav, x * 16, y * 16, a * 16, b * 16); let [px, py] = [x * 16, y * 16]; if (!pts) return say(`${s.id} finds no way from ${x}, ${y} to ${a}, ${b}`); for (const [qx, qy] of pts) { const d = Math.hypot(qx - px, qy - py), n = Math.ceil(d / 3); for (let k = 1; k <= n; k++) if (blocked(f.solids, px + (qx - px) * k / n, py + (qy - py) * k / n)) { say(`${s.id} walks through something at ${((px + (qx - px) * k / n) / 16).toFixed(1)}, ${((py + (qy - py) * k / n) / 16).toFixed(1)}`); return; } [px, py] = [qx, qy]; } });
  // colleagues at work: in a room, doing something there is, on a seat if they sit, and never where you stand to talk or look
  const stands = [...(sc ? sc.cast.map(c => (plan.people || {})[c.id]).filter(Boolean) : []), ...(plan.staff || []).filter(s => !s.walk)].map(q => standFor(f, q)).concat(Object.values(f.spots).filter(s => s.stand).map(s => ({ x: s.stand[0], y: s.stand[1] })));
  const seats = (plan.items || []).filter(([n]) => /chair|stool|bench|sofa|seat|pew|log|bed|couch|recliner|swing|bean/.test(n));
  for (const q0 of plan.extras || []) { const q = Array.isArray(q0) ? { x: q0[0], y: q0[1], face: q0[2], do: q0[3] } : q0, what = `colleague at ${q.x}, ${q.y}`, act = q.do || 'type', sit = ['sit', 'sittalk', 'type', 'eat'].includes(act); inside(what, q); if (!ANIMS[act]) say(`${what} does ${act}?`);
    if (sit && q.z == null && !seats.some(([n, x, y, o = {}]) => q.x > x - 0.3 && q.x < x + (o.w || PIECES[n].fw) + 0.3 && q.y > y - 0.6 && q.y < y + (o.h || PIECES[n].fd) + 1.2)) say(`${what} sits on nothing`); if (!sit && q.z == null && blocked(f.solids, q.x * 16, q.y * 16)) say(`${what} stands in the furniture`);
    if (!sit && stands.some(s => Math.hypot(s.x - q.x * 16, s.y - q.y * 16) < 13)) say(`${what} stands where you would`); if ([...Object.values(plan.people || {}), ...(plan.staff || [])].some(p => Math.hypot(p.x - q.x, p.y - q.y) < 0.8)) say(`${what} is on top of someone`); }
  for (const k of ['exec', 'teammate', 'desk']) { if (!plan[k]) say(`no place for ${k}`); else { inside(k, plan[k]); if (!okAt(plan[k].x * 16, plan[k].y * 16)) say(`${k}'s place can't be reached`); } }
  if ((plan.meet || []).length < (sc ? sc.cast.length : 2)) say('not enough places round the table'); (plan.meet || []).forEach((m, i) => inside(`meeting place ${i + 1}`, { x: m[0], y: m[1] }));
  if (!f.spots.desk) say("nothing has id 'desk' (where the problem card gets written)");
  for (const s of Object.values(f.spots)) if (!s.stand) say(`${s.id} can't be walked up to`); else if (Math.hypot(s.stand[0] - s.x, s.stand[1] - s.y) > 46) say(`${s.id}: the nearest place to stand is too far`);
  const st = Object.values(f.spots).filter(s => s.stand); st.forEach((a, i) => st.slice(i + 1).forEach(b => { if (Math.hypot(a.stand[0] - b.stand[0], a.stand[1] - b.stand[1]) < 9) say(`${a.id} and ${b.id} are looked at from the same spot`); }));
  return bad;
}
// One company's looking-round file. Returns the problems.
export function dataProblems(sc, plan) {
  const d = sc.floor, id = sc.id, bad = [], say = m => bad.push(`${id}: ${m}`); if (!d) return bad;
  const f = floorOf(id, plan), staffIds = (plan.staff || []).map(s => s.id), looks = d.looks || [], n = k => looks.filter(l => l.says === k).length;
  if (looks.length < 6 || looks.length > 9) say(`${looks.length} things to look at, not 6 to 9`); if (n('fact') < 2) say('fewer than 2 facts'); if (n('clue') < 2) say('fewer than 2 clues'); if (n('counter') < 1) say('nothing argues with a red herring'); if (n('color') < 1) say('nothing is just colour');
  if (new Set(looks.map(l => l.id)).size !== looks.length || new Set(looks.map(l => l.at)).size !== looks.length) say('an id is used twice');
  const hard = sc.facts.filter(x => ['critical', 'trap'].includes(x.kind)), key = runs(strings(sc.answer_key).join(' . '), 6);
  for (const l of looks) {
    const at = `${l.id}`, text = [l.title, l.source, l.remark, l.note, ...strings(l.data)].join(' . '), fact = sc.facts.find(x => x.id === l.about);
    if (!KINDS.includes(l.kind)) say(`${at}: no kind ${l.kind}`); if (!SAYS.includes(l.says)) say(`${at}: says ${l.says}?`); if (!l.title || !l.source || !l.note || !l.data) say(`${at}: title, source, note and data are all needed`);
    if (l.kind === 'shadow' ? !staffIds.includes(l.at) : !f.spots[l.at]) say(`${at}: nothing in the plan is called ${l.at}`);
    if (l.kind === 'shadow' && !(d.staff || []).some(s => s.id === l.at && s.look === l.id)) say(`${at}: ${l.at} doesn't offer it`);
    if (l.says === 'fact') { if (!fact || !['important', 'bonus'].includes(fact.kind)) say(`${at}: only an important or bonus fact can be shown in full`); else { const want = nums(fact.short), got = nums(text); if (want.size && ![...want].some(v => got.has(v))) say(`${at}: shows none of ${l.about}'s numbers`); } }
    if (l.says === 'clue' && !fact) say(`${at}: a clue to what? ${l.about}`); if (l.says === 'counter' && (!l.against || !sc.cast.some(c => c.id === l.against.who))) say(`${at}: argues with nobody`);
    // a critical fact or a trap never leaks: not its numbers, not its sentences
    for (const h of hard) { const shown = l.says === 'fact' ? nums(fact ? [fact.text, fact.short].join(' ') : '') : new Set(), pub = nums(strings(sc.brief).join(' ')); for (const v of nums([h.text, h.short].join(' '))) if (nums(text).has(v) && !shown.has(v) && !pub.has(v)) say(`${at}: gives away ${h.id}'s number ${v}`); for (const r of runs([h.say, h.text, h.short].join(' . '), 6)) if (runs(text, 6).has(r)) say(`${at}: repeats ${h.id}: "${r}"`); }
    for (const r of runs(text, 6)) if (key.has(r) && !(fact && runs([fact.text, fact.say, fact.short].join(' . '), 6).has(r))) { say(`${at}: uses the answer key's words: "${r}"`); break; }
    if (/—|–/.test(text)) say(`${at}: has a dash`);
    // naming the thing isn't a question that earns anything
    for (const c of sc.cast) { const r = scriptedRef(sc, newRound(sc), `I was looking at "${l.title}".`, c.id); if ((r.hits || []).length) say(`${at}: its title alone gets ${r.hits} out of ${c.id}`); }
  }
  for (const s of d.staff || []) { if (!staffIds.includes(s.id)) say(`staff ${s.id} isn't in the plan`); if (!s.name || !s.role || !s.lines || !s.lines.length || s.lines.length > 4) say(`staff ${s.id}: a name, a role and 1 to 4 lines`); for (const t of s.lines || []) { if (t.length > 140) say(`staff ${s.id}: a line is ${t.length} characters`); for (const h of hard) for (const v of nums(h.text)) if (nums(t).has(v)) say(`staff ${s.id} gives away ${h.id}'s number ${v}`); } if (sc.cast.some(c => c.name.split(' ')[0] === String(s.name).split(' ')[0])) say(`staff ${s.id} shares a first name with a stakeholder`); }
  for (const s of staffIds) if (!(d.staff || []).some(x => x.id === s)) say(`${s} is in the plan but has nothing to say`);
  for (const c of sc.cast) if (!d.back || !d.back[c.id]) say(`${c.id} has nothing to say when you come back`);
  return bad;
}
export function run(check) {
  const list = scenarios();
  for (const [id, plan] of Object.entries(PLANS)) { const sc = list.find(s => s.id === id), p = planProblems(id, plan, sc); check(!p.length, p.length ? p.slice(0, 12).join('\n       ') : `${id}: every room, person and thing can be reached`); if (sc && sc.floor) { const q = dataProblems(sc, plan); check(!q.length, q.length ? q.slice(0, 20).join('\n       ') : `${id}: ${sc.floor.looks.length} things to look at, nothing given away`); } }
  // how looking counts, on the first company
  const sc = list.find(s => s.id === 'fs-onboard-01'), R = newRound(sc); R.scr = 'discovery'; const L = k => sc.floor.looks.filter(l => l.says === k);
  const a = takeLook(sc, R, L('fact')[0].id); check(a.first && a.found === L('fact')[0].about && R.found.includes(a.found), 'an important fact on show counts as found'); check(!takeLook(sc, R, L('fact')[0].id).first && R.found.length === 1, 'looking twice counts once');
  const c = L('clue')[0], b = takeLook(sc, R, c.id); check(b.first && !b.found && R.found.length === 1, 'a clue earns nothing by itself'); check(ledBy(sc, R, [c.about]) === c.id && !ledBy(sc, R, ['nope']), 'the question it leads to is recognised'); check(!ledBy(sc, newRound(sc), [c.about]), 'and only if you had seen it');
  R.log = Array.from({ length: LED_MAX }, () => ({ led: 'x' })); check(!ledBy(sc, R, [c.about]), `at most ${LED_MAX} a round`);
  const k = L('counter')[0]; R.log = []; check(!argues(sc, R, k), 'a counter says nothing until you have heard the claim'); R.log = [{ to: k.against.who, id: k.against.id, q: 'x' }]; check(!!argues(sc, R, k), 'and says so once you have');
  const R2 = newRound(sc); R2.scr = 'plan'; takeLook(sc, R2, L('fact')[0].id); check(!R2.found.length && R2.seen.length === 1, 'after discovery a look is a note, not a finding');
}
