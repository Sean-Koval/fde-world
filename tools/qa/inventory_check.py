"""Which things in the game have no line in any thread's inventory, and how far the inventories are.
  python3 tools/qa/inventory_check.py ALL-THINGS.md INVENTORY_DIR
"""
import glob, os, re, sys
rows = [[c.strip() for c in l.strip().strip('|').split('|')] for l in open(sys.argv[1]) if l.startswith('| ') and not l.startswith(('| thing', '| id'))]
inv = {os.path.basename(p): open(p).read().lower() for p in glob.glob(os.path.join(sys.argv[2], '*.md'))}
text = '\n'.join(inv.values())
missing = {}
for r in rows:
    if r[0].lower() not in text and not re.search(r'\b' + re.escape(r[0].lower().replace('_', ' ')) + r'\b', text): missing.setdefault(r[-1], []).append(r[0])
for name, t in sorted(inv.items()):
    n = sum(l.startswith('|') for l in t.splitlines()) - 2; print(f'{name}: about {n} lines, checked in game {t.count("checked in game")}, redone {t.count("redone")}')
print(f'{len(rows)} things, {sum(map(len, missing.values()))} with no inventory line')
for o, m in missing.items(): print(f'  {o}: {", ".join(m)}')
