// Which drawing a tree uses. The street tree and the pine each come in two shapes (tools/art/trees.py); a tree's
// shape is picked from where it stands, so the same tree always looks the same and a row of them isn't all clones.
export function treeFrameName(name, x, y) {
  if (name !== 'tree_round' && name !== 'tree_pine') return name;
  const h = (Math.imul(Math.round(x) | 0, 73856093) ^ Math.imul(Math.round(y) | 0, 19349663)) >>> 0;
  return (h >>> 4) % 2 ? name + '_b' : name;
}
