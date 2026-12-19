"""How often the scripted referee is right when it is sure: the case for asking a model only when it isn't.

Held-out keywords (chosen from the fact triggers alone, as the compiler's held-out check does), then the natural
questions (sample questions and the ideal path) the keywords never saw. For each scripted answer kind: how many
questions got it, and how many of those match the label.
  python3 tools/perf/gate_heldout.py
"""
import copy, glob, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import compile_scenarios as cs  # noqa: E402
import yaml  # noqa: E402

idx = json.load(open(cs.INDEX))
paths = sorted(p for p in glob.glob(os.path.join(cs.SCN_DIR, '*.yaml')) if not p.endswith('index.yaml'))
scs = [cs.build_base(yaml.safe_load(open(p)), idx) for p in paths]
df = cs.df_table([it for sc in scs for it in cs.items_of(sc)])
by = {}
n = 0
for sc in scs:
    if sc['quality'] != 'auto':
        continue
    sc2 = copy.deepcopy(sc)
    cs.select_kw(sc2, df, heldout=True)
    hc = [c for c in cs.make_cases(sc2) if c['src'] in ('sample', 'ideal_path', 'generic')]
    for c, got, ok in cs.run_cases(sc2, hc):
        n += 1
        b = by.setdefault(got[0], [0, 0, {}])
        b[0] += 1
        b[1] += ok
        if not ok:
            b[2][c['want'][0]] = b[2].get(c['want'][0], 0) + 1
print(json.dumps({'questions': n, 'by_scripted_kind': {k: {'n': v[0], 'right': v[1], 'wrong_were': v[2]} for k, v in sorted(by.items())}}, indent=1))
