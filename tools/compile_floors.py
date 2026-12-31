#!/usr/bin/env python3
"""Compiles scenarios/floors/*.yaml (what you can learn by looking round a company) into game/src/data/floors.json.
Kept apart from scenarios.json so the two can be edited side by side. The rules a file must follow are checked by
tests/round/floors.test.mjs; the format is described in docs/FLOORS.md."""
import glob, json, os, sys
import yaml
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, 'scenarios', 'floors'), os.path.join(ROOT, 'game', 'src', 'data', 'floors.json')

def main():
    out = {}
    for p in sorted(glob.glob(os.path.join(SRC, '*.yaml'))):
        out[os.path.basename(p)[:-5]] = yaml.safe_load(open(p))
    s = json.dumps(out, ensure_ascii=False, indent=0, separators=(',', ':')) + '\n'
    if '--check' in sys.argv:
        ok = os.path.exists(OUT) and open(OUT).read() == s
        print('floors.json is up to date' if ok else 'floors.json is stale: run python3 tools/compile_floors.py'); sys.exit(0 if ok else 1)
    open(OUT, 'w').write(s); print(f'{len(out)} floors, {len(s)} characters')
main()
