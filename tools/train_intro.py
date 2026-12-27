#!/usr/bin/env python3
"""Learn to tell an introduction ("what do you look after here?") from a question about the work ("who looks after returns?"),
from scenarios/asked/_intro.yaml. The questions about findings in scenarios/asked/<company>.yaml count as work too. Needs numpy.
Run it after changing those lines:

    python3 tools/train_intro.py

Every word, pair and triple of words gets a weight (logistic regression), and a question is an introduction when they add up to
enough. Same lines, same result. Writes game/src/data/introwords.js, read by core/intro.js. `--check` only says whether it is up to date.
"""
import collections, glob, hashlib, json, os, re, sys
import yaml
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASKED, OUT = os.path.join(ROOT, 'scenarios', 'asked'), os.path.join(ROOT, 'game/src/data/introwords.js')
SAME, STEPS, PULL, OTHERS, KEEP = {'u': 'you', 'ur': 'your', 'r': 'are', 'pls': 'please', 'plz': 'please'}, 260, .5, .3, .05
ENDS = re.compile(r'\b(role|job|title|position|part|function|remit|responsibility|responsibilities|duties|mandate|work|brief|capacity)[ ?.!]*$', re.I)

def tokens(q):  # core/intro.js does the same
    q = q.lower().replace('\u2019', "'").replace('{first}', 'someone').replace('{name}', 'someone').replace('{role}', 'theirjob').replace('{company}', 'ourplace')
    q = re.sub(r"\b(what|who|where|how|that|it|there)'s\b", r'\1 is', q)
    q = re.sub(r"\b(what|who|where)s\b", r'\1 is', q)
    q = re.sub(r"\b(you|they|we)'re\b", r'\1 are', q)
    q = re.sub(r"\bi'm\b", 'i am', q)
    q = re.sub(r"\bi'd\b", 'i would', q)
    return [SAME.get(w, w) for w in re.findall('[a-z0-9]+', q.replace("'", ''))][:40]

def feats(q, usual):
    t = ['^'] + tokens(q) + ['$']
    f = set(t[1:-1])
    f |= {' '.join(t[i:i + 2]) for i in range(len(t) - 1)} | {' '.join(t[i:i + 3]) for i in range(len(t) - 2)}
    # Words that people don't use to ask who somebody is ("refills", "approvals") say what the question is really about.
    odd = len([w for w in t[1:-1] if w not in usual])
    return f | {f'?{i}' for i in range(1, min(odd, 4) + 1)}

def lines():
    with open(os.path.join(ASKED, '_intro.yaml'), encoding='utf8') as fh:
        x = yaml.safe_load(fh)
    facts = []
    for p in sorted(glob.glob(os.path.join(ASKED, '[!_]*.yaml'))):
        with open(p, encoding='utf8') as fh:
            facts += [str(q) for t, qs in yaml.safe_load(fh).items() if re.fullmatch(r'[A-QS-Z]\d+[a-z]?\+?', t) for q in qs]
    pos, neg = [str(q) for q in x['intro']], [str(q) for q in x['work']]
    ends, more = [q.rstrip(' ?.!') for q in pos if ENDS.search(q)], x['tails']
    pos += [f"{q} {more['intro'][i % len(more['intro'])]}?" for i, q in enumerate(ends)]
    neg += [f"{q} {more['work'][(i * 7 + j * 19) % len(more['work'])]}?" for i, q in enumerate(ends) for j in range(3)]
    return pos, neg, facts

def train(pos, neg, facts):
    import numpy as np
    said = collections.Counter(w for q in pos for w in set(tokens(q)))
    usual = {w for w in said if said[w] >= 2}
    rows = [feats(q, usual) for q in pos + neg + facts]
    n = collections.Counter(k for f in rows for k in f)
    mine = collections.Counter(k for f in rows[:len(pos) + len(neg)] for k in f)
    names = sorted(k for k in n if n[k] >= 2 and mine[k])
    at = {k: i for i, k in enumerate(names)}
    pairs = np.array([(i, at[k]) for i, f in enumerate(rows) for k in sorted(f) if k in at])
    I, J = pairs[:, 0], pairs[:, 1]
    y = np.r_[np.ones(len(pos)), np.zeros(len(neg) + len(facts))]
    weight = np.r_[np.ones(len(pos) + len(neg)), np.full(len(facts), OTHERS)]
    th, m, v = (np.zeros(len(names) + 1) for _ in range(3))
    for s in range(1, STEPS + 1):
        g = (1 / (1 + np.exp(-(np.bincount(I, th[J], len(rows)) + th[-1]))) - y) * weight
        gr = np.r_[np.bincount(J, g[I], len(names)) + PULL * th[:-1], g.sum()]
        m, v = .9 * m + .1 * gr, .99 * v + .01 * gr * gr
        th -= .05 * (1 - .9 * s / STEPS) * (m / (1 - .9 ** s)) / (np.sqrt(v / (1 - .99 ** s)) + 1e-8)
    return {k: round(float(th[i]) * 100) for k, i in at.items() if abs(th[i]) >= KEEP}, round(float(th[-1]) * 100), sorted(usual)

if __name__ == '__main__':
    pos, neg, facts = lines()
    stamp = hashlib.sha1(json.dumps([pos, neg, facts], ensure_ascii=False).encode()).hexdigest()[:12]
    if '--check' in sys.argv:
        ok = os.path.exists(OUT) and stamp in open(OUT, encoding='utf8').read(400)
        print('introductions: ' + ('up to date' if ok else 'out of date: run tools/train_intro.py'))
        sys.exit(0 if ok else 1)
    w, base, usual = train(pos, neg, facts)
    by = collections.defaultdict(list)
    for k in sorted(w):
        by[w[k]].append(k)
    with open(OUT, 'w', encoding='utf8') as fh:
        fh.write(f'// Written by tools/train_intro.py (from {stamp}). Weights, in hundredths, for core/intro.js: words that share one stand together.\n'
                 f"export default {{ base: {base}, usual: '{' '.join(usual)}', w: " + json.dumps({str(k): '|'.join(by[k]) for k in sorted(by)}, ensure_ascii=False, separators=(',', ':')) + ' };\n')
    print(f'{len(w)} weights from {len(pos)} introductions, {len(neg)} near misses and {len(facts)} questions about findings')
