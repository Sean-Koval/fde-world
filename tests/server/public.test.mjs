// What a page may hold in server-backed modes: the public build (FDE_PUBLIC=1) and the round packs the server sends.
//  - the public build has every scenario's listing (company, brief, cast names) and no fact text, sample answers,
//    answer keys, expected recoveries or scope-push answers
//  - a round pack, and every fact view, carries none of the secret fields; facts arrive only as questions earn them
//   node tests/server/public.test.mjs [--no-build]
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { loadScenarios, publicPack, askLive } from '../../server/lib/rounds.mjs';
import { newRound } from '../../game/src/core/round-state.js';
import { listing, factView, SECRET_KEYS } from '../../game/src/core/packs.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIR = path.join(os.tmpdir(), 'fde-public-test'), PUB = path.join(DIR, 'index.html');
if (!process.argv.includes('--no-build') || !existsSync(PUB)) execSync(`npx vite build game --outDir ${JSON.stringify(DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit', env: Object.assign({}, process.env, { FDE_PUBLIC: '1' }) });

let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const S = loadScenarios(), pub = readFileSync(PUB, 'utf8');

// Every secret value of every scenario, as text a leak would carry (long enough not to match ordinary words).
function secrets(sc) {
  const out = [];
  const add = t => { t = String(t || '').trim(); if (t.length >= 30) out.push(t.slice(0, 50)); };
  const walk = o => { if (o == null) return; if (typeof o === 'string') return add(o); if (Array.isArray(o)) return o.forEach(walk); if (typeof o === 'object') Object.values(o).forEach(walk); };
  for (const f of sc.facts || []) { add(f.text); add(f.say); if (f.follow_up) add(f.follow_up.text); }
  for (const d of sc.delivery || []) add(d.text);
  walk(sc.samples); walk(sc.answer_key);
  if (sc.scope_push) { add(sc.scope_push.good_hold); add(sc.scope_push.why_not_now); }
  if (sc.bad_news) { add(sc.bad_news.good_note); add(sc.bad_news.cause); walk(sc.bad_news.weak_answers); }
  for (const c of [sc.curveball, sc.curveball2]) if (c) { add(c.good_recovery); walk(c.weak_recoveries); }
  for (const x of sc.shifts || []) add(x.good_adjustment);
  if (sc.executive) walk(sc.executive.answer_what);
  return out;
}
const leaks = [], packLeaks = [], keyLeaks = [];
const hasKey = (o, keys, at = '') => { if (!o || typeof o !== 'object') return []; let r = []; for (const [k, v] of Object.entries(o)) { if (keys.includes(k)) r.push(at + k); r = r.concat(hasKey(v, keys, at + k + '.')); } return r; };
let n = 0;
for (const sc of S.list) {
  // Text the player is meant to see anyway (the brief, what people say, the news as told, the judge check numbers).
  const open = JSON.stringify([sc.brief, sc.cast, sc.curveball && sc.curveball.text, sc.curveball2 && sc.curveball2.text, sc.scope_push && sc.scope_push.text, sc.bad_news && sc.bad_news.text,
    sc.executive && [sc.executive.opener, sc.executive.stance], sc.ship, (sc.shifts || []).map(x => x.text), sc.pressure && sc.pressure.push, publicPack(sc).judge]);
  const sec = secrets(sc).filter(t => !open.includes(JSON.stringify(t).slice(1, -1))); n += sec.length;
  for (const t of sec) if (pub.includes(t)) leaks.push(`${sc.id}: ${t.slice(0, 30)}`);
  const pk = JSON.stringify(publicPack(sc));
  for (const t of sec) if (pk.includes(t)) packLeaks.push(`${sc.id}: ${t.slice(0, 30)}`);
  keyLeaks.push(...hasKey(publicPack(sc), SECRET_KEYS).map(k => `${sc.id}.${k}`));
  keyLeaks.push(...hasKey(listing(sc), SECRET_KEYS).map(k => `${sc.id} listing.${k}`));
  for (const f of sc.facts) keyLeaks.push(...hasKey(factView(f, true), SECRET_KEYS).map(k => `${sc.id} fact ${f.id}.${k}`));
  if (!pub.includes(JSON.stringify(sc.company).slice(1, -1))) leaks.push(`${sc.id}: listing missing`);
}
check(n > 500 && !leaks.length, `public build: none of ${n} secret texts from ${S.list.length} scenarios, every company listed${leaks.length ? ' — ' + leaks.slice(0, 4).join(' | ') : ''}`);
check(!packLeaks.length, `round packs carry no secret text${packLeaks.length ? ' — ' + packLeaks.slice(0, 4).join(' | ') : ''}`);
check(!keyLeaks.length, `round packs, listings and fact views carry no secret fields${keyLeaks.length ? ' — ' + keyLeaks.slice(0, 4).join(' | ') : ''}`);
const full = readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8');
check(pub.length < full.length + 8e6 && pub.length > 1e6, `public build size ${(pub.length / 1e6).toFixed(2)} MB`);

// Facts arrive only as questions earn them, and each arrives as a fact view.
const sc = S.get('ins-claims-00'), R = newRound(sc, { mode: 'scripted' });
const f = sc.facts.find(x => x.hint_q);
const v = await askLive(sc, R, f.holder, f.hint_q);
check(v && v.facts.length >= 1 && v.facts.every(x => !x.triggers && !x.hint_q) && v.facts.some(x => x.id === f.id), `an earned fact arrives as a view (${v && v.facts.map(x => x.id)})`);
const w = await askLive(sc, R, sc.cast[0].id, 'What is the weather like?');
check(w && w.facts.length === 0, 'a question that earns nothing sends no fact');

console.log(failed ? '\npublic build tests FAILED' : '\npublic build tests passed');
process.exit(failed ? 1 : 0);
