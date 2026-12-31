// Which drawing a tree uses (tools/art/flora.py). Street trees come in five kinds (plane, hornbeam, maple, cherry,
// birch) and pines in three. A tree's kind is picked from where it stands, so the same tree always looks the same: most
// trees in one stretch of street or lawn are the same kind, the way a street is planted, with a stranger here and there.
const KINDS = { tree_round: ['', '_b', '_c', '_d', '_e'], tree_pine: ['', '_b', '_c'],
  // shrubs, benches and cafe tables differ from street to street too (tools/art/street.py)
  bush: ['', '_b', '_c', '_d'], bench: ['', '_b', '_c'], bench_n: ['', '_b', '_c'], cafe_table: ['', '_b', '_c'] };
const hash = (a, b) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
export function treeFrameName(name, x, y) {
  const kinds = KINDS[name]; if (!kinds) return name;
  const own = hash(Math.round(x), Math.round(y)), here = hash(Math.floor(x / 208) + 7, Math.floor(y / 176) + 3);
  return name + kinds[(own % 10 < 6 ? here : own >>> 4) % kinds.length];
}
