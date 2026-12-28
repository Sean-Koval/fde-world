// The problems people in Harbor Park's shops have for you, without a page: core/visits.js.
//   node tests/world/houses.test.mjs
// Every one has exactly one right way through, says why each wrong one is wrong, and can't be guessed by its length or its
// place; words are short enough for the sheet; what you've solved survives a broken or older save; keepsakes follow.
const kept = new Map(); globalThis.localStorage ||= { getItem: k => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: k => { kept.delete(k); }, key: i => [...kept.keys()][i] ?? null, get length() { return kept.size; }, clear: () => kept.clear() };
const { store } = await import( '../../game/src/core/storage.js');
const { VISITS, VISIT_IDS, BUCKETS, ASKS, judge, solved, nextCase, loadVisits, keepsakes } = await import('../../game/src/core/visits.js');

let fails = 0, n = 0; const check = (ok, msg) => { n++; if (!ok) { fails++; console.error('FAIL', msg); } };
const short = (s, max, at) => { check(typeof s === 'string' && s.trim() && s.length <= max, `${at}: ${s ? s.length : 'no'} letters, ${max} at most: ${s}`); check(!/[\u2013\u2014]/.test(s || ''), `${at}: no long dashes`); };
check(VISIT_IDS.length === 4 && new Set(VISIT_IDS.map(id => VISITS[id].kind)).size === 4, 'four shops, a different kind of problem in each');
check(new Set(VISIT_IDS.map(id => VISITS[id].who.id)).size === 4 && new Set(VISIT_IDS.map(id => VISITS[id].keep.id)).size === 4, 'four people, four keepsakes');

const place = [], longest = [];                          // where the right answer stands, and whether it is the longest
const one = (opts, right, at) => { const L = opts.map(o => o.length); place.push([at.split(' ')[0], right]); longest.push(L[right] === Math.max(...L)); };
for (const id of VISIT_IDS) {
  const V = VISITS[id]; check(V.cases.length === 3 && new Set(V.cases.map(c => c.id)).size === 3, `${id}: three problems with names of their own`);
  short(V.thanks, 110, id); short(V.who.name, 24, id);
  for (const c of V.cases) {
    const at = `${id} ${c.id}`; short(c.says, 190, at); short(c.rule, 170, at); if (c.why) short(c.why, 190, at);
    if (V.kind === 'ask') {
      const keys = c.qs.map((q, i) => (q.key ? i : -1)).filter(i => i >= 0), dull = [0, 1, 2, 3].filter(i => !keys.includes(i));
      check(c.qs.length === 4 && keys.length === ASKS && c.names.length === 3, `${at}: four questions, two of them open it up, three causes`); one(c.names, c.real, at);
      c.qs.forEach(q => { short(q.q, 80, at); short(q.a, 130, at); });
      check(judge(id, c, { asked: keys, name: c.real }).ok, `${at}: the good way through is right`);
      check(!judge(id, c, { asked: dull, name: c.real }).ok, `${at}: a lucky guess after two questions that found nothing isn't enough`);
      [0, 1, 2].filter(i => i !== c.real).forEach(i => check(!judge(id, c, { asked: keys, name: i }).ok, `${at}: cause ${i} is wrong`));
    }
    if (V.kind === 'count') {
      const y = c.rows.findIndex(r => r.yes); check(c.rows.filter(r => r.yes).length === 1 && c.rows.every(r => r.yes || r.no) && c.next.length === 3, `${at}: one number that answers it, a reason on each of the others`); one(c.rows.map(r => r.n), y, at);
      c.rows.forEach(r => { short(r.n, 60, at); if (r.no) short(r.no, 150, at); });
      for (let r = 0; r < c.rows.length; r++) for (let a = 0; a < 3; a++) check(judge(id, c, { row: r, act: a }).ok === (r === y && a === c.act), `${at}: number ${r} and step ${a}`);
    }
    if (V.kind === 'cut') {
      const ids = BUCKETS.map(b => b[0]); check(c.parts.length === 6 && c.parts.filter(p => p.to[0] === 'week').length === c.room, `${at}: six pieces, and this week is just full`);
      check(c.parts.every(p => p.to.length && p.to.every(t => ids.includes(t)) && !(p.to.includes('week') && p.to.length > 1)), `${at}: no piece is both this week's and not`); c.parts.forEach(p => { short(p.t, 60, at); short(p.y, 120, at); });
      const good = c.parts.map(p => p.to[0]); check(judge(id, c, { put: good }).ok, `${at}: the good cut is right`);
      good.forEach((_, i) => { const put = [...good]; put[i] = ids.find(b => !c.parts[i].to.includes(b)); const j = judge(id, c, { put }); check(!j.ok && j.wrong.length === 1 && j.wrong[0] === i, `${at}: piece ${i} in the wrong place is the one it names`); });
      check(!judge(id, c, { put: good.slice(0, 5) }).ok, `${at}: a piece left over isn't a plan`); check(!judge(id, c, {}).ok, `${at}: nothing isn't a plan`);
    }
    if (V.kind === 'trade') { const y = c.say.findIndex(r => r.yes); check(c.say.length === 3 && c.say.filter(r => r.yes).length === 1, `${at}: three things to say, one that holds`); one(c.say.map(s => s.t), y, at); c.say.forEach((s, i) => { short(s.t, 100, at); short(s.r, 150, at); check(judge(id, c, { say: i }).ok === (i === y), `${at}: saying ${i}`); }); }
    check(!judge(id, c, {}).ok, `${at}: no answer is not a right answer`);
  }
}
for (const id of ['shop_cafe', 'shop_bakery', 'shop_flowers']) check(new Set(place.filter(p => p[0] === id).map(p => p[1])).size >= 2, `${id}: the right answer isn't always in the same place`);
check(longest.filter(Boolean).length <= 4, `the longest answer is right ${longest.filter(Boolean).length} times out of ${longest.length}`);

// what you've done
store.set('houses', null); check(keepsakes().every(k => !k.got && !k.gold), 'a new player has an empty shelf');
for (const bad of [5, 'x', [], { done: 3 }, { done: { shop_cafe: 'machine', shop_nowhere: ['a'], shop_books: ['gone', 'fair', 'fair', 7] } }]) { store.set('houses', bad); const d = loadVisits(); check(VISIT_IDS.every(id => Array.isArray(d[id])) && d.shop_cafe.length === 0 && d.shop_books.length <= 1, `a broken save reads clean: ${JSON.stringify(bad)}`); }
store.set('houses', null); const [a, b, c] = VISITS.shop_cafe.cases.map(q => q.id);
check(nextCase('shop_cafe').id === a, 'the first problem comes first'); check(solved('shop_cafe', a).first, 'the first one solved gives the keepsake'); check(!solved('shop_cafe', a).first && loadVisits().shop_cafe.length === 1, 'once');
check(nextCase('shop_cafe').id === b && nextCase('shop_cafe', b).id === c, 'then the next, and "another one" skips the one in front of you'); check(!solved('shop_cafe', 'nothing').first && !solved('shop_nowhere', a).first, 'a problem nobody has gives nothing');
solved('shop_cafe', b); check(solved('shop_cafe', c).all && keepsakes()[0].gold && !keepsakes()[1].got, 'all three: a plate under the keepsake, in that shop alone'); check(!!nextCase('shop_cafe', c), 'and they come round again');
store.set('houses', null);
console.log(fails ? `${fails} of ${n} failed` : `houses: ${n} checks passed`); process.exit(fails ? 1 : 0);
