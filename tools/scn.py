#!/usr/bin/env python3
"""Edit a scenario from a small patch file, keeping its header comment and layout.

  python3 tools/scn.py scenarios/ins-subro-01.yaml patch.yaml

The patch is YAML: a list of {at, set} (replace or add), {at, del: true} or {at, add} (append to a list). `at` is a
path. Lists of things with an id are addressed by id: hidden.facts.F1.say, hidden.stakeholders.marcus.lines,
answer_key.ship_question.options. A number addresses a list by position.
"""
import sys, yaml

def step(o, k):
    if isinstance(o, list):
        for i, x in enumerate(o):
            if isinstance(x, dict) and str(x.get('id')) == k:
                return i
        return int(k)
    return k

def main(path, patch):
    raw = open(path).read()
    head = ''.join(l + '\n' for l in raw.split('\n') if l.startswith('#'))
    doc = yaml.safe_load(raw)
    for p in yaml.safe_load(open(patch)):
        ks, o = str(p['at']).split('.'), doc
        for k in ks[:-1]:
            kk = step(o, k)
            if isinstance(o, dict) and kk not in o:
                o[kk] = {}
            o = o[kk]
        k = step(o, ks[-1]) if not (isinstance(o, dict)) else ks[-1]
        if p.get('del'):
            del o[k]
        elif 'add' in p:
            o.setdefault(k, []).append(p['add']) if isinstance(o, dict) else o[k].append(p['add'])
        else:
            o[k] = p['set']
    out = head + yaml.safe_dump(doc, sort_keys=False, allow_unicode=True, width=110)
    assert yaml.safe_load(out) == doc
    open(path, 'w').write(out)
    print('patched', path)

main(*sys.argv[1:3])
