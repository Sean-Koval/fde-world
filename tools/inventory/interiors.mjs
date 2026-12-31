// The list of everything indoors, from the floor plans themselves: every room, every kind of furniture, everything that
// hangs on a wall. States live in interiors.states.json; anything not named there reads "not looked at".
//   node tools/inventory/interiors.mjs > interiors.md
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PIECES } from '../../game/src/art/hd/furniture.js';
import { MOUNTS } from '../../game/src/art/hd/mounts.js';
import '../../game/src/art/hd/sets/index.js';
const root = fileURLToPath(new URL('../../', import.meta.url)), dir = root + 'game/src/floors/plans/';
const st = JSON.parse(readFileSync(new URL('./interiors.states.json', import.meta.url))), names = Object.fromEntries(JSON.parse(readFileSync(root + 'game/src/data/index.json')).scenarios.map(s => [s.id, s.company]));
const plans = []; for (const f of readdirSync(dir)) { const m = await import(dir + f), p = m.default || Object.values(m)[0]; if (p?.map) plans.push(p); }
const SIDE = { docks: 'Harbour Master\'s office', works: 'Drafting Hall', yard: 'Switch House' }; for (const k of Object.keys(SIDE)) { const p = (await import(`${root}game/src/floors/side/${k}.js`)).default; names[p.id] = SIDE[k]; plans.push(p); }   // the side areas' own buildings
plans.sort((a, b) => names[a.id].localeCompare(names[b.id]));
const state = (k, group) => st.items[k] || st[group] || 'not looked at', out = [], rooms = [], use = new Map(), wall = new Map(), bump = (m, k, p) => { const u = m.get(k) || { n: 0, at: new Set() }; u.n++; u.at.add(names[p.id]); m.set(k, u); };
for (const p of plans) {
  for (const [k, r] of Object.entries(p.rooms)) { const tiles = p.map.join('').split(k).length - 1; rooms.push([names[p.id], r.name || k, tiles, r.out ? 'open to the sky' : '', p.id, state(`${p.id}/${k}`, 'rooms')]); }
  for (const [n] of p.items || []) if (PIECES[n]) bump(use, n, p); for (const [n] of p.walls || []) if (MOUNTS[n]) bump(wall, n, p);
}
const say = (n) => n.replace(/^(cover|goods|grid|health|law|money|side)_/, '').replace(/_/g, ' '), where = (u) => (u.at.size > 3 ? `${u.at.size} companies` : [...u.at].join(', '));
const all = [...rooms.map(r => r[5]), ...[...use.keys()].map(k => state(k, 'pieces')), ...[...wall.keys()].map(k => state(k, 'mounts'))], done = all.filter(s => /checked in game/.test(s)).length;
out.push('# Interiors inventory (KAN-755)', '', `${done} of ${all.length} lines are checked in the game. Made from the floor plans by \`tools/inventory/interiors.mjs\`; states: not looked at, looked at, redone, checked in game.`, '',
  'Pictures, by company id, in `pics-interiors/`: `before/` is the one room each company had (cc00938), `day/` and `night/` are the floors now, with their people.', '',
  `## Rooms (${rooms.length} in ${plans.length} buildings)`, '', '| Company | Room | Tiles | | Before | Now | State |', '|---|---|---|---|---|---|---|', ...rooms.map(([c, r, t, o, id, s]) => `| ${c} | ${r} | ${t} | ${o} | before/${id}.png | day/${id}.png, night/${id}.png | ${s} |`), '',
  `## Furniture (${use.size} kinds)`, '', '| Kind | Placed | Where | State |', '|---|---|---|---|', ...[...use].sort().map(([k, u]) => `| ${say(k)} | ${u.n} | ${where(u)} | ${state(k, 'pieces')} |`), '',
  `## On the walls (${wall.size} kinds, windows and doors included)`, '', '| Kind | Placed | Where | State |', '|---|---|---|---|', ...[...wall].sort().map(([k, u]) => `| ${say(k)} | ${u.n} | ${where(u)} | ${state(k, 'mounts')} |`), '',
  '## The same in every room', '', '| What | State |', '|---|---|', ...Object.entries(st.shared).map(([k, s]) => `| ${k} | ${s} |`), '');
console.log(out.join('\n'));
