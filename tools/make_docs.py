#!/usr/bin/env python3
"""Write the game master sheets and the player briefs from the scenarios, so they never drift from the game.

  python3 tools/make_docs.py          docs/gm-NN-<id>.md, docs/briefs.md and scenarios/briefs/<id>.yaml for every company
  python3 tools/make_docs.py --check  fails when one is out of date

The sheets hold every answer. The briefs are safe to show a player.
"""
import glob, os, re, sys
import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCN = os.path.join(ROOT, 'scenarios')
LAB = {'anthropic': 'Anthropic', 'openai': 'OpenAI'}


def one(t):
    return re.sub(r'\s+', ' ', str(t or '')).strip()


def cell(t):
    return one(t).replace('|', '\\|')


def load():
    out = []
    for p in sorted(glob.glob(os.path.join(SCN, '*.yaml'))):
        y = yaml.safe_load(open(p))
        if isinstance(y, dict) and y.get('id') and y.get('hidden'):
            out.append(y)
    return out


def numbered(scs):
    """The first thirteen keep the number they were filed under; the rest follow by tier."""
    had = {re.sub(r'^gm-\d+-|\.md$', '', os.path.basename(p)): int(os.path.basename(p)[3:5]) for p in glob.glob(os.path.join(ROOT, 'docs', 'gm-*.md'))}
    n = max(had.values(), default=-1) + 1
    for s in sorted(scs, key=lambda s: (s['tier'], s['id'])):
        if s['id'] not in had:
            had[s['id']] = n
            n += 1
    return had


def says(x):
    return one(x.get('say') or x.get('text'))


def follow(f):
    fu = f.get('follow_up')
    if not fu:
        return []
    ask = ' / '.join(fu.get('sample_questions') or []) or ', '.join(fu.get('triggers') or [])
    return [f"- Then, if the player follows it up ({ask}): {one(fu.get('say') or fu.get('text'))}"]


def sheet(s, n):
    P, H, K = s['public'], s['hidden'], s['answer_key']
    who = {c['id']: c for c in H['stakeholders']}
    name = lambda i: who[i]['name'] if i in who else one(i)
    o = [f"# {n}. {s['title']}", '', 'Written by `tools/make_docs.py` from the scenario. Every answer is in here.', '',
         f"`{s['id']}` · tier {s['tier']} · {LAB.get(s['flavor'], s['flavor'])} · {s['vertical']} · subskills {', '.join(s.get('subskills') or [])}", '',
         f"**They ask for:** {one(P['stated_ask'])}", '', '## The people', '']
    for c in H['stakeholders']:
        o += [f"### {c['name']}, {one(c['role'])}", '', one(c['persona']), '']
        o += [f"- **Wants:** {'; '.join(c['goals']) if isinstance(c.get('goals'), list) else one(c.get('goals'))}"] if c.get('goals') else []
        o += [f"- **Talks:** {one(c['speaking_style'])}"] if c.get('speaking_style') else []
        o += [f"- **Holds:** {', '.join(c.get('holds') or [])}"]
        o += [f"- **Believes, wrongly:** {one(c['misbelief'] if isinstance(c['misbelief'], str) else c['misbelief'].get('text') or c['misbelief'])}"] if c.get('misbelief') else []
        for k, l in (('opening_line', 'Opens with'), ('broad_answer', 'Asked something broad'), ('redirect', "Asked about someone else's area"), ('if_pitched', 'If pitched a solution')):
            o += [f"- **{l}:** {one(c[k])}"] if c.get(k) else []
        o += [f"- **Red herring {r['id']}:** {one(r['text'])} *Why it misleads:* {one(r.get('why_misleading'))}" for r in c.get('red_herrings') or []]
        o += [f"- **Small talk:** {one(a.get('say') or a.get('text'))}" for a in c.get('asides') or [] if isinstance(a, dict)]
        o += [f"- **Can also tell you** ({one(k['about'])}): {one(k['say'])}" for k in c.get('knows') or []]
        o += ['']
    o += ['## What there is to find', '']
    for f in H['facts']:
        o += [f"### {f['id']} ({f['tier']}, {name(f['holder'])})", '', one(f['text']), '', f"- Says: \"{says(f)}\""]
        o += [f"- Questions that get it: {' / '.join(f.get('sample_questions') or [])}"]
        o += [f"- Too broad: {one(f['partial']['text'])}"] if f.get('partial') else []
        o += follow(f)
        o += [f"- Should change the plan by: {one(f.get('design_impact'))}"] if f.get('design_impact') else []
        o += [f"- Stays hidden until: {', '.join(f['requires'])}"] if f.get('requires') else []
        o += ['']
    for t in H.get('traps') or []:
        o += [f"### {t['id']} (trap, {name(t['holder'])})", '', one(t['text']), '', f"- Says: \"{says(t)}\"", f"- Questions that get it: {' / '.join(t.get('sample_questions') or [])}"]
        o += follow(t) + [f"- Handled if: {one(t.get('handled_if'))}", f"- Missed if: {one(t.get('failure_signal'))}", '']
    d = H.get('delivery') or {}
    if d:
        o += ['## Delivery', ''] + [f"- **{k.replace('_', ' ').capitalize()}** ({name(v['holder'])}): {one(v['text'])}" for k, v in d.items() if isinstance(v, dict) and v.get('text')] + ['']
    o += ['## What changes', '']
    for x in H.get('shifts') or []:
        o += [f"**{x['id']} ({x['phase']}).** {one(x['text'])}", '', f"- What changes: {one(x.get('changes'))}", f"- A 4 does: {one(x.get('good_adjustment'))}", '']
    for k, l in (('curveball', 'The surprise'), ('curveball_2', 'The second requirement')):
        c = H.get(k)
        if c:
            o += [f"**{l}.** {one(c['text'])}", '', f"- Good recovery: {one(c.get('good_recovery'))}", f"- What else it breaks: {one(c.get('ripple'))}"]
            o += [f"- Weak: {one(w['plan'])} *Why:* {one(w['why'])}" for w in c.get('weak_recoveries') or []]
            o += [f"- Teammate then asks: {one(c['teammate_probe'])}"] if c.get('teammate_probe') else []
            o += ['']
    p = H.get('scope_push')
    if p:
        o += [f"**An extra ask ({name(p['from'])}).** {one(p['text'])}", '', f"- Why not now: {one(p.get('why_not_now'))}", f"- A 4 says: {one(p.get('good_hold'))}"]
        o += [f"- Or takes it, when that is right: {one(p['take_it'] if isinstance(p['take_it'], str) else p['take_it'].get('good_yes') or p.get('good_yes'))}"] if p.get('take_it') else []
        o += ['']
    b = H.get('bad_news')
    if b:
        o += [f"**Bad news.** {one(b['text'])}", '', f"- A 4 writes: {one(b.get('good_note'))}", '']
    e = H.get('executive') or {}
    if e:
        o += [f"**The executive: {one(e.get('name'))}, {one(e.get('role'))}.** {one(e.get('stance'))}", '']
    m, sl, de, ev, sq = K['primary_metric'], K['first_slice'], K['design'], K['eval'], K['ship_question']
    o += ['## Answer key', '', f"**Problem:** {one(K['problem_statement'])}", '', f"**Metric:** {one(m['name'])}. From {one(m['baseline'])} to {one(m['target'])}. {one(m.get('how_measured'))}", '']
    o += [f"- Also full marks: {one(a)}" for a in m.get('also_accept') or []] + ([''] if m.get('also_accept') else [])
    o += [f"**Guardrails:** {'; '.join(one(g) for g in K['guardrails'])}. **Gameable by:** {one(K.get('gameable_by'))}", '', f"**What they have wrong:** {one(K.get('misbelief_handling'))}", '', '**The work, cut up:**', '']
    o += [f"{i}. {one(x)}" for i, x in enumerate(K['reference_decomposition'], 1)]
    o += ['', f"**First slice ({one(sl['duration'])}):** {one(sl['what'])} **Done when:** {one(sl['exit_criterion'])}", '', f"**Later:** {'; '.join(one(x) for x in K.get('deferred') or [])}", '', f"**Design:** {one(de['shape'])}.", '']
    o += [f"{i}. {one(x)}" for i, x in enumerate(de['steps'], 1)] + ['', f"**Models:** {one(de.get('model_per_step'))}", '']
    if de.get('shape_fit'):
        o += ['**Shapes, 1 to 4:** ' + ', '.join(f'{k} {v}' for k, v in de['shape_fit'].items()) + f". {one(de.get('shape_note'))}", '']
    o += [f"**Tools:** {'; '.join(one(t['name']) + ' (' + one(t['access']) + ')' for t in de.get('tools') or [])}", '', f"**Safety:** {'; '.join(one(x) for x in de.get('safety_controls') or [])}", '',
          f"**Must have:** {'; '.join(one(x) for x in K['must_haves'])}", '', f"**Red flags:** {'; '.join(one(x) for x in K['red_flags'])}", '',
          f"**Test set:** {one(ev['eval_set'])} Graders: {one(ev.get('graders'))}", '', f"**The judge:** {one(ev.get('judge_verdict'))}", '', f"**Ship rule:** {one(ev.get('ship_rule'))}", '',
          f"**Ship question:** {one(sq['prompt'])}", '', f"**A 4 answers:** {one(sq['answer_4'])}", '']
    est = (K.get('cost') or {}).get('estimate') or {}
    if est:
        o += [f"**Cost:** about ${est['monthly_usd']:,.0f} a month. {one(K['cost'].get('notes'))}", '']
    o += [f"**To the executive:** {one(K['executive_explanation'])}", '', '**A short way through discovery:**', '']
    o += [f"{i}. {name(q['to'])}: \"{one(q['q'])}\" gets {', '.join(q['hits'])}" for i, q in enumerate(K['discovery']['ideal_path'], 1)]
    o += ['', f"**Usually missed:** {' '.join(one(x) for x in K['discovery'].get('common_misses') or [])}", '']
    return '\n'.join(o).rstrip() + '\n'


def brief_md(s, n):
    P = s['public']
    return '\n'.join([f"### {n}. {s['title']}", '', f"`{s['id']}` · tier {s['tier']} · {LAB.get(s['flavor'], s['flavor'])} flavor · {s['vertical']} · {P['question_budget']} questions · {P['time_box_minutes']} minutes", '',
                      one(P['company']) + ' ' + one(P['situation']), '', f"**Stated ask:** \"{one(P['stated_ask'])}\"", '', f"**Cast:** {'; '.join(one(c['role']) for c in P['cast'])}", '',
                      f"**Public numbers:** {'; '.join(one(x) for x in P['public_numbers'])}", ''])


def brief_yaml(s):
    keep = {'id': s['id'], 'title': s['title'], 'vertical': s['vertical'], 'tier': s['tier'], 'flavor': s['flavor'], **s['public']}
    return f"# Player brief for {s['id']}. Safe to show the player. Written by tools/make_docs.py.\n" + yaml.safe_dump(keep, sort_keys=False, allow_unicode=True, width=110)


def main():
    scs = load()
    num = numbered(scs)
    files = {}
    for s in scs:
        n = num[s['id']]
        files[f"docs/gm-{n:02d}-{s['id']}.md"] = sheet(s, n)
        files[f"scenarios/briefs/{s['id']}.yaml"] = brief_yaml(s)
    files['docs/briefs.md'] = 'Player briefs, safe to show. Written by `tools/make_docs.py`.\n\n' + '\n'.join(brief_md(s, num[s['id']]) for s in sorted(scs, key=lambda s: num[s['id']]))
    stale = [p for p, t in files.items() if not os.path.exists(os.path.join(ROOT, p)) or open(os.path.join(ROOT, p)).read() != t]
    if '--check' in sys.argv:
        if stale:
            sys.exit('out of date, run python3 tools/make_docs.py: ' + ', '.join(stale[:6]) + (f' and {len(stale) - 6} more' if len(stale) > 6 else ''))
        print(f'{len(files)} pages up to date')
        return
    for p in stale:
        open(os.path.join(ROOT, p), 'w').write(files[p])
    print(f'{len(stale)} of {len(files)} pages written')


if __name__ == '__main__':
    main()
