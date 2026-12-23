#!/usr/bin/env python3
"""Learn what questions are after, from the wordings in scenarios/asked/*.yaml. Needs numpy. Run it after changing those
files, any fact's sample questions or any `knows` entry:

    python3 tools/compile_scenarios.py && python3 tools/train_asked.py && python3 tools/compile_scenarios.py

Every word and word pair gets a small vector, shared by all companies, and every topic (a fact, a follow-up, a side issue,
a small answer) gets one too. A question is the sum of its words' vectors; the topic it points at most is what it's after.
They are trained together (softmax over what one person can answer, plus the facts their colleagues hold, so a question put
to the wrong person is recognised). A quarter of the questions are also put to nobody in particular, against every topic at
the company, so a person can tell that a question is a colleague's. Same seed, same result. Writes:

    game/src/data/wordvecs.js      the shared word vectors (8 bits a number)
    scenarios/asked/model.json     each company's topic vectors, which the compiler puts into scenarios.json

Half of the labeled questions in tests/round/asked/*.json (the even lines) are learned from; the odd ones are the exam in
tests/round/asked.test.mjs. `--check` only says whether the model is up to date. `--exam` prints scores.
"""
import base64, collections, hashlib, json, math, os, re, sys
import yaml
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASKED = os.path.join(ROOT, 'scenarios', 'asked')
DIM, EPOCHS, RATE, DROP, SCALE, BATCH, SEED = 48, 14, .01, .4, 8., 512, 0
ALL = '*'  # asked of the room: every topic of everybody at the company, so a question can be told to be a colleague's
NONE, ASKERS = 'NONE', 6  # how many people each empty question is put to
MIN_WORD, MIN_PAIR, PAIR, CROSS, ROOM, NATURAL = 2, 8, .5, .35, .25, 3

js = open(os.path.join(ROOT, 'game/src/core/asked.js'), encoding='utf8').read()
STOP = set(re.search(r'const STOP = new Set\(`([^`]+)`', js).group(1).split())
SUFFIX = re.findall(r"'([a-z]+)'", re.search(r'const SUFFIX = \[([^\]]+)\]', js).group(1))
LEAD = re.compile(re.search(r'const LEAD = /(.*)/;', js).group(1))

def stem(w):
    for x in SUFFIX:
        if w.endswith(x) and len(w) - len(x) >= 3:
            w = w[:-len(x)]
            break
    return w[:6]

def feats(q):
    raw = re.findall('[a-z0-9]+', re.sub("['\u2019]", '', LEAD.sub('', q.lower(), count=1)))
    t, f = [stem(w) for w in raw], {}
    for i, s in enumerate(t):
        if raw[i] not in STOP:
            f[s] = 1
        if i:
            f.setdefault(t[i - 1] + '_' + s, PAIR)
    return f

def digest(wordings):
    return hashlib.sha1(json.dumps(wordings, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:12]

def nothing():
    with open(os.path.join(ASKED, '_none.yaml'), encoding='utf8') as fh:
        return [str(q) for q in yaml.safe_load(fh)]

def wordings(sid):
    with open(os.path.join(ASKED, sid + '.yaml'), encoding='utf8') as fh:
        return {k: [str(q).strip() for q in v] for k, v in yaml.safe_load(fh).items()}

is_fact = lambda t: re.fullmatch(r'[A-Z]\d+[a-z]?', t) and not t.startswith('R')

def load():
    """[(company, person, topic, question, weight)] and {company: {topic: person}}"""
    data = json.load(open(os.path.join(ROOT, 'game/src/data/scenarios.json'), encoding='utf8'))['scenarios']
    rows, who, exam = [], {}, []
    for sc in data:
        sid = sc['id']
        if not os.path.exists(os.path.join(ASKED, sid + '.yaml')):
            continue
        w, extra = {}, {}
        for f in sc['facts']:
            w[f['id']], extra[f['id']] = f['holder'], (f.get('triggers') or []) + (f.get('sample_questions') or [])
            fu = f.get('follow_up')
            if fu:
                w[f['id'] + '+'], extra[f['id'] + '+'] = f['holder'], (fu.get('triggers') or []) + (fu.get('sample_questions') or [])
        for c in sc['cast']:
            for r in c['red_herrings']:
                w[r['id']], extra[r['id']] = c['id'], r['triggers']
            for k in c.get('knows') or []:
                w[k['id']], extra[k['id']] = c['id'], [k['about']] + k['sample_questions']
            for a in c.get('asides') or {}:
                w[f"A_{c['id']}_{a}"] = c['id']
        for d in sc['delivery']:
            w[d['id']], extra[d['id']] = d['holder'], d['triggers']
        qs = wordings(sid)
        who[sid] = {t: w[t] for t in qs}
        for t in qs:
            rows += [(sid, w[t], t, q, 1) for q in dict.fromkeys(qs[t] + extra.get(t, []))]
        p = os.path.join(ROOT, 'tests/round/asked', sid + '.json')
        for i, x in enumerate(json.load(open(p, encoding='utf8')) if os.path.exists(p) else []):
            if i % 2:
                exam.append((sid, x))
            elif x['want'] and x['want'][0] in qs:
                rows.append((sid, x['who'], x['want'][0], x['q'], NATURAL))
    # One topic everybody shares: nothing they could answer. Each of its questions is put to a few people.
    people = sorted({(s, p) for s in who for p in who[s].values()})
    for i, q in enumerate(nothing()):
        rows += [(*people[(i * 7 + j * 19) % len(people)], NONE, q, 1) for j in range(ASKERS)]
    return rows, who, exam

def train(rows, who):
    import numpy as np
    rng = np.random.default_rng(SEED)
    fs = [feats(r[3]) for r in rows]
    n = collections.Counter(k for r, f in zip(rows, fs) if r[2] != NONE for k in f)  # words people use about work
    words = sorted(k for k, c in n.items() if c >= (MIN_PAIR if '_' in k else MIN_WORD))
    # A word nobody used twice still says something: that it's an odd one. They share a vector.
    words = ['?'] + words
    at = {k: i + 1 for i, k in enumerate(words)}
    topics = [(s, t) for s in who for t in who[s]] + [NONE]
    tid = {k: i for i, k in enumerate(topics)}
    people = sorted({(s, p) for s in who for p in who[s].values()})
    pick = {g: [tid[g[0], t] for t, p in who[g[0]].items() if p == g[1] or is_fact(t)] + [tid[NONE]] for g in people}
    for c in who:
        pick[c, ALL] = [tid[c, t] for t in who[c]] + [tid[NONE]]
    people = people + [(c, ALL) for c in who]
    wide = max(map(len, pick.values()))
    gi, G, K = {g: i for i, g in enumerate(people)}, np.zeros((len(people), wide), int), np.zeros((len(people), wide), bool)
    for g, v in pick.items():
        G[gi[g], :len(v)], K[gi[g], :len(v)] = v, True
    pos = {g: {t: i for i, t in enumerate(v)} for g, v in pick.items()}
    rest = {g: [h for h in people if h[0] == g[0] and h != g and h[1] != ALL] for g in people}
    L = 24
    X, Z = np.zeros((len(rows), L), int), np.zeros((len(rows), L), np.float32)
    for i, f in enumerate(fs):
        for j, (k, z) in enumerate([(at.get(k, 1), z) for k, z in f.items() if k in at or '_' not in k][:L]):
            X[i, j], Z[i, j] = k, z
    T = np.array([tid[NONE] if r[2] == NONE else tid[r[0], r[2]] for r in rows])
    g0 = np.array([gi[r[0], r[1]] for r in rows])
    y0 = np.array([pos[r[0], r[1]][t] for r, t in zip(rows, T)])
    fact = np.array([bool(is_fact(r[2])) for r in rows])
    order = np.repeat(np.arange(len(rows)), [r[4] for r in rows])
    E, C = (rng.normal(0, .1, (m, DIM)).astype(np.float32) for m in (len(words) + 1, len(topics)))
    E[0] = 0
    mom, step = [[np.zeros_like(W), np.zeros_like(W)] for W in (E, C)], 0
    for e in range(EPOCHS):
        rng.shuffle(order)
        turns = np.concatenate([order, -1 - rng.choice(order, int(len(order) * ROOM))])  # below zero: put to nobody in particular
        rng.shuffle(turns)
        rate = RATE * (1 - e / EPOCHS)
        for a in range(0, len(turns), BATCH):
            room = turns[a:a + BATCH] < 0
            ix = np.where(room, -1 - turns[a:a + BATCH], turns[a:a + BATCH])
            z = Z[ix] * (rng.random(Z[ix].shape) > DROP)
            g, y = g0[ix].copy(), y0[ix].copy()
            for r in np.nonzero(fact[ix] & (rng.random(len(ix)) < CROSS) & ~room)[0]:  # the same question, put to a colleague
                o = rest[people[g[r]]]
                if o:
                    h = o[rng.integers(len(o))]
                    g[r], y[r] = gi[h], pos[h][T[ix[r]]]
            for r in np.nonzero(room)[0]:
                g[r] = gi[people[g[r]][0], ALL]
                y[r] = pos[people[g[r]]][T[ix[r]]]
            h = (E[X[ix]] * z[:, :, None]).sum(1)
            size = np.linalg.norm(h, axis=1, keepdims=True) + 1e-6
            u, cc = h / size, C[G[g]]
            s = np.einsum('bd,bgd->bg', u, cc) * SCALE
            s[~K[g]] = -1e9
            p = np.exp(s - s.max(1, keepdims=True))
            p /= p.sum(1, keepdims=True)
            p[np.arange(len(ix)), y] -= 1
            p = (p / len(ix)).astype(np.float32) * SCALE
            gu = np.einsum('bg,bgd->bd', p, cc)
            gh = (gu - (gu * u).sum(1, keepdims=True) * u) / size
            gE, gC = np.zeros_like(E), np.zeros_like(C)
            np.add.at(gE, X[ix].ravel(), (gh[:, None, :] * z[:, :, None]).reshape(-1, DIM))
            np.add.at(gC, G[g].ravel(), (p[:, :, None] * u[:, None, :]).reshape(-1, DIM))
            gE[0] = 0
            step += 1
            for W, gr, (m, v) in ((E, gE, mom[0]), (C, gC, mom[1])):
                m *= .9
                m += .1 * gr
                v *= .99
                v += .01 * gr * gr
                W -= rate * (m / (1 - .9 ** step) / (np.sqrt(v / (1 - .99 ** step)) + 1e-8) + 1e-5 * W)
    return words, E[1:], topics, C

def pack(W):
    import numpy as np
    top = float(np.abs(W).max())
    return round(top / 127, 6), base64.b64encode(np.clip(np.round(W / top * 127), -127, 127).astype(np.int8).tobytes()).decode()

def stale():
    p = os.path.join(ASKED, 'model.json')
    m = json.load(open(p, encoding='utf8')) if os.path.exists(p) else {}
    ids = sorted(f[:-5] for f in os.listdir(ASKED) if f.endswith('.yaml') and f[0] != '_')
    bad = [] if m.get('_none') == digest(nothing()) else ['off-topic lines']
    return bad + [s for s in ids if (m.get(s) or {}).get('from') != digest(wordings(s))]

if __name__ == '__main__':
    if '--check' in sys.argv:
        old = stale()
        print('asked model: ' + (f'out of date for {", ".join(old)}: run tools/train_asked.py' if old else 'up to date'))
        sys.exit(1 if old else 0)
    rows, who, exam = load()
    words, E, topics, C = train(rows, who)
    unit, vecs = pack(E)
    nunit, nvec = pack(C[-1:])
    with open(os.path.join(ROOT, 'game/src/data/wordvecs.js'), 'w', encoding='utf8') as fh:
        fh.write('// Written by tools/train_asked.py. Word and word-pair vectors for core/asked.js.\n'
                 f"export default {{ dim: {DIM}, scale: {SCALE:g}, unit: {unit}, none: {{ unit: {nunit}, v: '{nvec}' }}, words: '{' '.join(words)}', v: '{vecs}' }};\n")
    out = {'_none': digest(nothing())}
    for s in who:
        ix = [i for i, k in enumerate(topics) if k != NONE and k[0] == s]
        u, v = pack(C[ix])
        out[s] = {'from': digest(wordings(s)), 'topics': [topics[i][1] for i in ix], 'unit': u, 'v': v}
    with open(os.path.join(ASKED, 'model.json'), 'w', encoding='utf8') as fh:
        json.dump(out, fh, separators=(',', ':'))
        fh.write('\n')
    print(f'learned {len(topics)} topics and {len(words)} words from {len(rows)} questions')
