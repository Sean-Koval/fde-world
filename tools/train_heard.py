#!/usr/bin/env python3
"""Learn to tell a question asked again from one that asks for more, from scenarios/asked/_heard.yaml and the wordings in
scenarios/asked/<company>.yaml. Needs numpy. Run it after tools/train_asked.py, or after changing those lines:

    python3 tools/train_heard.py && python3 tools/compile_scenarios.py

It works with the words tools/train_asked.py has learned and changes none of them, nor any topic a first question is read by. Every
finding with something behind it gets a second pair of vectors, one for the finding and one for what lies behind it, used only once
the player has heard the finding (heardRef in core/referee.js). Same lines, same result. Writes scenarios/asked/heard.json, which the
compiler puts into scenarios.json. `--check` only says whether it is up to date.
"""
import base64, hashlib, json, os, re, sys
import yaml
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from train_asked import ROOT, ASKED, NONE, PAIR, feats, wordings, pack, is_fact
OUT, EPOCHS, RATE, BATCH, DROP, NEW, STAY = os.path.join(ASKED, 'heard.json'), 30, .01, 128, .4, 3, .02

def heard():
    with open(os.path.join(ASKED, '_heard.yaml'), encoding='utf8') as fh:
        return yaml.safe_load(fh)

def model():
    with open(os.path.join(ASKED, 'model.json'), encoding='utf8') as fh:
        return json.load(fh)

stamp = lambda sid, m, h: hashlib.sha1(json.dumps([m[sid]['from'], hashlib.sha1(m[sid]['v'].encode()).hexdigest(), h.get(sid)], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:12]

fifth = lambda q: hashlib.md5(q.encode()).digest()[0] % 5

if __name__ == '__main__':
    m, h = model(), heard()
    ids = [s for s in m if s[0] != '_']
    if '--check' in sys.argv:
        old = json.load(open(OUT, encoding='utf8')) if os.path.exists(OUT) else {}
        bad = [s for s in ids if (old.get(s) or {}).get('from') != stamp(s, m, h)]
        print('heard model: ' + (f'out of date for {", ".join(bad)}: run tools/train_heard.py' if bad else 'up to date'))
        sys.exit(1 if bad else 0)
    import numpy as np
    raw = lambda b: np.frombuffer(base64.b64decode(b), np.int8).astype(np.float32)
    js = open(os.path.join(ROOT, 'game/src/data/wordvecs.js'), encoding='utf8').read()
    dim, scale = (float(re.search(k + r': ([\d.]+)', js).group(1)) for k in ('dim', 'scale'))
    words = re.search(r"words: '([^']*)'", js).group(1).split(' ')
    E = raw(re.search(r", v: '([^']+)' };", js).group(1)).reshape(len(words), int(dim))
    none = re.search(r"none: \{ unit: ([\d.e-]+), v: '([^']+)'", js)
    N, at = raw(none.group(2)) * float(none.group(1)), {w: i for i, w in enumerate(words)}
    def vec(q):
        v = np.zeros(int(dim), np.float32)
        got = [(at.get(k, at['?']), z) for k, z in feats(q).items() if k in at or '_' not in k][:24]
        return [i for i, _ in got], [z for _, z in got]
    data = {s['id']: s for s in json.load(open(os.path.join(ROOT, 'game/src/data/scenarios.json'), encoding='utf8'))['scenarios']}
    # For tools/train_again.mjs: the same, blind to every fifth line (--without=0 to 4 --to=file).
    skip = next((int(x[10:]) for x in sys.argv if x.startswith('--without=')), None)
    dest = next((x[5:] for x in sys.argv if x.startswith('--to=')), OUT)
    out = {}
    for sid in ids:
        rng, sc, w = np.random.default_rng(0), data[sid], wordings(sid)
        who = {}
        for f in sc['facts']:
            who[f['id']] = who[f['id'] + '+'] = f['holder']
        for c in sc['cast']:
            for x in c['red_herrings'] + (c.get('knows') or []):
                who[x['id']] = c['id']
            for a in c.get('asides') or {}:
                who[f"A_{c['id']}_{a}"] = c['id']
        for d in sc['delivery']:
            who[d['id']] = d['holder']
        topics = m[sid]['topics']
        T = np.vstack([raw(m[sid]['v']).reshape(len(topics), -1) * m[sid]['unit'], N])
        own = [i for i, t in enumerate(topics) if t.endswith('+') or t + '+' in topics]
        H, base = T.copy(), T.copy()
        rows = [(t, q, 1) for t in w for q in w[t]] + [(i + ('+' if k == 'more' else ''), q, NEW) for i, x in (h.get(sid) or {}).items() for k in x for q in x[k] if skip is None or fifth(q) != skip]
        rows = [r for r in rows if r[0] in who]
        L = 24
        X, Z = np.zeros((len(rows), L), int), np.zeros((len(rows), L), np.float32)
        for r, (_, q, _) in enumerate(rows):
            i, z = vec(q)
            X[r, :len(i)], Z[r, :len(z)] = i, z
        y = np.array([topics.index(r[0]) for r in rows])
        people = sorted(set(who.values()))
        may = {p: np.array([who[t] == p or bool(is_fact(t)) for t in topics] + [True]) for p in people}
        M = np.stack([may[who[r[0]]] for r in rows])
        order = np.repeat(np.arange(len(rows)), [r[2] for r in rows])
        mask = np.zeros((len(topics) + 1, 1), np.float32)
        mask[own] = 1
        a, b, step = np.zeros_like(H), np.zeros_like(H), 0
        for e in range(EPOCHS):
            rng.shuffle(order)
            for s in range(0, len(order), BATCH):
                ix = order[s:s + BATCH]
                z = Z[ix] * (rng.random(Z[ix].shape) > DROP)
                u = np.einsum('bl,bld->bd', z, E[X[ix]])
                u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-6
                p = u @ H.T * scale
                p[~M[ix]] = -1e9
                p = np.exp(p - p.max(1, keepdims=True))
                p /= p.sum(1, keepdims=True)
                p[np.arange(len(ix)), y[ix]] -= 1
                g = (p.T @ u * scale / len(ix) + STAY * (H - base)) * mask
                step += 1
                a, b = .9 * a + .1 * g, .99 * b + .01 * g * g
                H -= RATE * (1 - e / EPOCHS) * (a / (1 - .9 ** step)) / (np.sqrt(b / (1 - .99 ** step)) + 1e-8) * mask
        unit, v = pack(H[own])
        out[sid] = {'from': stamp(sid, m, h), 'topics': [topics[i] for i in own], 'unit': unit, 'v': v}
    with open(dest, 'w', encoding='utf8') as fh:
        json.dump(out, fh, separators=(',', ':'))
        fh.write('\n')
    print(f'learned {sum(len(x["topics"]) for x in out.values())} vectors for what has been heard')
