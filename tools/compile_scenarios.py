#!/usr/bin/env python3
"""Compile scenarios/*.yaml into game/src/data/scenarios.json for the v2 round.

Treats every YAML string as data. Never edits scenarios/*.yaml.

  python3 tools/compile_scenarios.py                 compile + validate + write
  python3 tools/compile_scenarios.py --check         compile + validate, write nothing
  python3 tools/compile_scenarios.py --make-overrides  rebuild tools/overrides/*.json from legacy v1 data

Larchmont (fs-onboard-01) and Meridian (ins-claims-00) take their hand-tuned keyword lists, checks and samples from
tools/overrides/<id>.json (made from the synced v1 data). The other scenarios get keyword lists derived from
triggers, sample questions, partial and follow-up triggers, and generated check regexes. Each scenario is marked
quality "tuned" or "auto"; the UI recommends Claude mode for "auto".

The scripted referee is mirrored here (ref()) so keyword selection can be checked against the same rules the game
uses (game/src/core/referee.js). tests/round/validate.test.mjs runs the same cases through the JS referee.
"""
import glob, hashlib, json, os, re, sys
import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCN_DIR = os.path.join(ROOT, 'scenarios')
OUT = os.path.join(ROOT, 'game', 'src', 'data', 'scenarios.json')
CASES = os.path.join(ROOT, 'tests', 'round', 'cases.json')
OVR = os.path.join(ROOT, 'tools', 'overrides')
INDEX = os.path.join(ROOT, 'game', 'src', 'data', 'index.json')
TUNED = {'fs-onboard-01': 'larchmont.json', 'ins-claims-00': 'meridian.json'}
try:
    HAND = json.load(open(os.path.join(ROOT, 'tools', 'overrides', 'checks_auto.json')))
except FileNotFoundError:
    HAND = {}
# One file per scenario beside it (tools/overrides/checks/<id>.json, same keys), so two people can tune two scenarios
# without touching the same file. Entries there win over checks_auto.json.
for _p in sorted(glob.glob(os.path.join(ROOT, 'tools', 'overrides', 'checks', '*.json'))):
    _h, _id = json.load(open(_p)), os.path.basename(_p)[:-5]
    for _k in ('must', 'flags'):
        HAND.setdefault(_id, {}).setdefault(_k, {}).update(_h.get(_k) or {})
# The must-haves in everyday words, added to each check's own pattern: a player who writes "code sends a fixed notice"
# has notices from templates. Read on the plan and design only (scoring.js: saysMust). An entry is a regex, or a pair whose two halves sit in one sentence in either order.
# `_second` does the same for the requirement that lands mid-design (curveball_2).
OWN_WORDS = json.load(open(os.path.join(ROOT, 'tools', 'overrides', 'own_words.json')))
OWN_HONEST = r"out of scope|not in (v1|this|the first)|won'?t (do|fix|get|touch|reach|cover)|phase (2|two)|stays? (with|manual)|\blater\b"

# Delivery facts (added Dec 17): who pays, how long data access takes, who owns it after launch, who signs off on
# go-live. Every scenario has the same four topics with fixed questions; the YAML gives who holds each and what they
# say. They answer real questions a delivery lead asks, cost no question and earn no discovery score.
DELIVERY = [
    ('sponsor', 'who pays for it', ['who sponsors this project', 'whose budget pays for this', 'who is paying for this project'],
     [' sponsors this', ' sponsors the project', ' project sponsor', ' executive sponsor', ' budget', ' paying for',
      ' pays for', ' funding', ' funded']),
    ('data_access', 'how long data access takes', ['how long data access takes', 'when we can get a test copy of the data',
                                                   'when we could get access to the data'],
     [' data access', ' access to the data', ' access to your data', ' get access', ' getting access', ' test copy',
      ' sandbox', ' lead time', ' provision']),
    ('owner', 'who owns it after launch', ['who owns it after launch', 'who maintains it once it is live',
                                           'who is on call when it breaks'],
     [' after launch', ' after it launch', ' once it is live', ' once it\'s live', ' after go live', ' maintain',
      ' on call', ' own it ', ' own it?', ' owns it', ' long term', ' support it']),
    ('go_live', 'who signs off on go-live', ['who signs off before it goes live', 'who approves the go-live',
                                             'what you need to see before launch'],
     [' sign off', ' signs off', ' sign-off', ' go live', ' go-live', ' goes live', ' green light', ' before launch',
      ' approves the launch', ' final say']),
]
# Phrases that only a delivery question uses: these win over a fact's keywords from the same person.
# Mirrored in game/src/core/referee.js (DELIVERY_STRONG).
DELIVERY_STRONG = [' sponsors this', ' sponsors the project', ' project sponsor', ' executive sponsor', ' whose budget',
                   ' paying for this', ' data access take', ' data access approv', ' access to the data',
                   ' access to your data', ' test copy', ' after launch', ' once it is live', " once it's live",
                   ' on call when', ' go-live', ' go live', ' goes live', ' before launch']

# ------------------------------------------------------------------ text helpers (mirror core/text.js)

def norm(s):
    return ' ' + re.sub(r'[^a-z0-9]+', ' ', str(s or '').lower()).strip() + ' '

def norm_kw(k):
    k = str(k).lower()
    body = re.sub(r'[^a-z0-9]+', ' ', k).strip()
    return (' ' if k.startswith(' ') else '') + body + (' ' if k.endswith(' ') else '')

def has(kws, q):
    raw, n = str(q).lower(), norm(q)
    for k in kws or []:
        kl = str(k).lower()
        if kl and kl in raw:
            return True
        nk = norm_kw(k)
        if nk.strip() and nk in n:
            return True
    return False

def words(s):
    return len(re.findall(r'\S+', str(s or '')))

def first_q(q):
    q = str(q).strip()
    return q[:q.index('?') + 1] if '?' in q else q

PROPOSE = r"\b(we could|we can|we should|i'd|i would|let'?s|what if we|i propose|i recommend|how about we|you should|you could|why not)\b[^?.]{0,30}\b(build|use|deploy|automate|put|have|create|make|add|ship|try|plug|run|give)\b"
TECHW = r"\b(agent|agents|chatbot|llm|gpt|claude|rag|model|ai|automation|automate)\b"
QSTART = r"^(who|what|when|where|why|how|which|is|are|do|does|did|can|could|would|will|have|has|tell|walk|describe|show)\b"
BROAD = r"^(tell me (about|more)|what do you do(?! (when|if|with|about|after|before|once|to|for|on)\b)|how('?s| is) it going|anything else|what('?s| is) going on|hi|hello|hey|what should i know)|^(so,? |and |ok,? )?(what|how) (does|would|do) (success|good|a win|winning) look|^(what|how) (are|is) (your|the) (main |big |top )?(goals?|priorit|objectives?|pain points?|biggest problem|challenges?)|^(what|anything) (worries|keeps you up|concerns) you|^(do|does) (you|your team|the team) have (any |much |good )?data\b|^what data do you have\??$"

PURPOSE = r"\b(so( that)?|to see if)\s+$"

USABLE = r"^(do|does|is|are|which|what|where|who|have|has)\b[^,;:.]*\w\s+$"

LEADIN = r"^((so|and|ok|okay|but|well|right|hmm|then),? )+"
ASKS = r"^(did|do|does|is|are|was|have|has)n'?t\b|^(if|when|say|suppose|in case)\b.*\b(is there|are there|what|whats|what's|how|would|could|is that|does that|will|can) (\w+)|(,|;|\band\b)\s*(what|whats|what's|whos|who's|how|hows|would|could|does|do|is|are|has|have|did) (the|that|this|it|you|your|they|we|i|there|any|many|much|often|anything|anyone|supposed)\b"

def is_pitch(q):
    """Same rules as core/text.js isPitch."""
    t = str(q).lower().strip()
    asking = re.search(QSTART, t)
    for m in re.finditer(PROPOSE, t):
        before, who = t[:m.start()], m.group(1)
        if asking and (re.search(PURPOSE, before) or (re.match(r'(we|you) (can|could)$', who) and re.search(USABLE, before))):
            continue
        if who == 'you could' and re.match(r'(and |so |ok,? )?if $', before):
            continue
        return True
    if not re.search(TECHW, t) or re.search(QSTART, re.sub(LEADIN, '', t)):
        return False
    if re.search(r'\?\s*$', t) and any(re.search(QSTART, x.strip()) for x in re.split(r'[,;:]\s*', t)):
        return False
    return not re.search(ASKS, t)

def reqs_met(f, found):
    return all(r in found for r in (f.get('requires') or []))

def ref(sc, q, who, found):
    """Scripted referee, same order as core/referee.js scriptedRef."""
    q = first_q(q)
    t = q.lower()
    if is_pitch(q):
        return ('pitch', None)
    mine = [f for f in sc['facts'] if f['holder'] == who]
    if has(DELIVERY_STRONG, t):
        for d in sc.get('delivery') or []:
            if d['holder'] == who and has(d.get('kw'), t):
                return ('delivery', d['id'])
    for f in mine:
        fu = f.get('follow_up')
        if fu and f['id'] in found and has(fu.get('kw'), t):
            return ('follow', f['id'])
    full = [f for f in mine if has(f.get('kw'), t) and reqs_met(f, found)]
    if full:
        full.sort(key=lambda f: 1 if f['id'] in found else 0)
        return ('fact', full[0]['id'])
    for f in mine:
        p = f.get('partial')
        if p and (has(p.get('kw'), t) or (has(f.get('kw'), t) and not reqs_met(f, found))):
            return ('partial', f['id'])
    for d in sc.get('delivery') or []:
        if d['holder'] == who and has(d.get('kw'), t):
            return ('delivery', d['id'])
    c = next(c for c in sc['cast'] if c['id'] == who)
    for r in c.get('red_herrings') or []:
        if has(r.get('kw'), t):
            return ('herring', r['id'])
    for f in sc['facts']:
        if f['holder'] != who and has(f.get('kw'), t):
            return ('redirect', f['holder'])
    for d in sc.get('delivery') or []:
        if d['holder'] != who and has(d.get('kw'), t):
            return ('redirect', d['holder'])
    if re.search(BROAD, t.strip()) or words(t) < 4:
        return ('broad', None)
    return ('vague', None)

# ------------------------------------------------------------------ keyword derivation

STOP = set("""a an the and or but if of to in on at by for with from into onto about over under than then that this these
those there here where when what which who whom whose why how is are was were be been being am do does did done doing
have has had having can could would should will shall may might must not no nor so too very just also only even still
it its it's they them their theirs we us our ours you your yours i me my mine he she his her him one ones any some
all each every both either neither more most much many few lot lots other another such same own as up out off again
further once tell walk describe show me please kind sort get gets got go goes going gone come comes came make makes made
take takes took see look looks looking know knows think thinks say says said want wants like really actually today
day days week weeks month months year years time times thing things way ways part parts bit lot happen happens
happened today usually often typical typically currently right now new old last next first second general overall
big biggest main whole real things stuff someone something anyone anything everyone everything does doesn't don't
isn't aren't what's who's how's that's there's can't won't i'm i'd we'd you'd ok okay mean means whether per lets let
side down keep keeps doesn didn written different specific cause causes live lives versus able heard hear large small
told said says yes""".split())

GENERIC = set("""work team process people data system systems help need needs current issue issues problem problems
question questions detail details good well use used using done handle handled handling manage managed number numbers
rate rates cost costs money customer customers client clients staff role roles goal goals success worry worries
today change changes changed happen thing review reviews person persons decision decisions job jobs task tasks case
cases tool tools model models ai claude agent agents automat automate automation information info today volume
volumes metric metrics output input""".split())

SUFFIXES = ['ations', 'ation', 'ments', 'ment', 'ings', 'ing', 'ions', 'ion', 'ers', 'ies', 'ied', 'es', 'ed', 'er',
            'ly', 's']

def stem(w):
    for s in SUFFIXES:
        if w.endswith(s) and len(w) - len(s) >= 4:
            r = w[:-len(s)]
            if len(r) >= 5 and r[-1] == r[-2] and r[-1] not in 'aeiouls':
                r = r[:-1]
            return r
    return w

def toks(s):
    return re.findall(r"[a-z0-9]+", str(s).lower())

def content(w):
    return w not in STOP and not w.isdigit() and len(w) >= 3

def single_cands(text):
    out = []
    for w in toks(text):
        if not content(w):
            continue
        st = stem(w)
        if st in GENERIC or w in GENERIC:
            continue
        if len(st) >= 4:
            out.append(' ' + st)
        else:
            out.append(' ' + w + ' ')
            out.append(' ' + w + 's ')
    return out

def phrase_cands(text):
    ws = toks(text)
    out = []
    for i in range(len(ws) - 1):
        a, b = ws[i], ws[i + 1]
        if (content(a) or content(b)) and not (a in STOP and b in STOP) and a not in ('the', 'a', 'an', 'and', 'or'):
            if content(b):
                out.append(' ' + a + ' ' + stem(b))
        if i + 2 < len(ws):
            c = ws[i + 2]
            if content(a) and b in ('a', 'the', 'of', 'to', 'for', 'in', 'on', 'and', 'or', 'per') and content(c):
                out.append(' ' + a + ' ' + b + ' ' + stem(c))
    return out

GENERIC_Q = ['What does success look like?', 'What are your goals?', 'Do you have data?', 'What worries you?',
             'Tell me about your work.']

def trig_q(t):
    return 'Can you tell me about ' + str(t).rstrip('?. ') + '?'

# ------------------------------------------------------------------ small utilities

def h(s):
    return int(hashlib.sha1(str(s).encode()).hexdigest()[:8], 16)

NAMES = ['Morgan Hale', 'Jordan Pike', 'Avery Lund', 'Casey Moreau', 'Riley Okafor', 'Quinn Adler', 'Harper Voss',
         'Rowan Ibarra', 'Emerson Cole', 'Sasha Lindqvist', 'Devon Ashby', 'Kai Ferreira', 'Blair Nakamura']
PLACES = ['by the window', 'at the front desk', 'in the back office', 'at the corner desk', 'in the small meeting room',
          'near the printer']
VAGUE = ["Hmm, that's a big one. Which part do you mean?",
         "I could talk about a lot of things there. Can you narrow it down for me?",
         "Can you ask me about one specific piece of it?"]

def short_of(text, n=170):
    text = re.sub(r'\s+', ' ', str(text)).strip()
    if len(text) <= n:
        return text
    sents = re.split(r'(?<=[.!?])\s+', text)
    out = ''
    for s in sents:
        if len(out) + len(s) + 1 > n and out:
            break
        out = (out + ' ' + s).strip()
    return out if len(out) <= n + 40 else text[:n].rsplit(' ', 1)[0] + '...'

def strip_speaker(text):
    m = re.match(r'^\s*([A-Z][\w .\'-]{0,40}):\s*"(.*)"\s*$', str(text), re.S)
    if m:
        return m.group(1).strip(), m.group(2).strip()
    return None, str(text).strip()

def jsre(src):
    """Check a regex compiles in Python (our JS-compatible subset)."""
    re.compile(src, re.I)
    return src

# A number as digits or spelled out; `<number>` in executive.answer_kw stands for it (same as NUM in game/src/core/text.js).
NUM = (r'(?:\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|'
       r'seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|half|'
       r'a third|a quarter|dozen)\b)')

def jsre_num(src):
    """An answer_kw entry: a regex in which <number> stands for NUM. Kept with the token; checked with it expanded."""
    jsre(src.replace('<number>', NUM))
    return src

def answers_exec(sc, txt):
    """How many of the executive's answer_kw groups a text matches, and how many there are."""
    kw = sc['executive'].get('answer_kw') or []
    return sum(1 for k in kw if rx(k.replace('<number>', NUM), txt)), len(kw)

# ------------------------------------------------------------------ synonym table for generated checks

SYN = {
    'consent': r'consent', 'overrid': r'overrid|client.?specific|per.?client|exceptions? per client',
    'citat': r'cit(e|es|ed|ing|ation)|position id|supporting position', 'cite': r'cit(e|es|ed|ing|ation)',
    'draft': r'draft', 'tool': r'tool|key|credential|scope|permission|access|api',
    'paym': r'pay(ment|s|ing)?\b|payee|bank', 'pays': r'pay(ment|s|ing)?\b', 'bank': r'bank',
    'human': r'human|person|people|staff|nurse|adjuster|underwriter|coder|advisor|specialist|reviewer|associate|analyst|clerk',
    'stays': r'stay|keep|remain|confirm|sign|approv|decid|review',
    'holdout': r'hold.?out|control group|a.?b test|randomi[sz]', 'recall': r'recall|catch(es)? \d|miss(ed)? rate',
    'credential': r'credential|key|token|scope', 'read': r'read.?only|read access|\(read\)',
    'only': r'only', 'separate': r'separate|own|dedicated|distinct|narrow',
    'durable': r'durable|database|\bdb\b|persist|case record|stored|state (in|outside)|tracker|event log',
    'state': r'state|record|tracker|status',
    'audit': r'audit', 'injection': r'inject|untrusted|data,? not instructions',
    'conflict': r'conflict|disagree|reconcil|both numbers|two numbers|which number',
    'sample': r'sampl', 'eval': r'eval|test set|labeled|labelled',
    'honest': r'honest|realistic|ceiling|won.?t replace|not replace|no headcount|scope', 'scope': r'scope',
    'templat': r'templat', 'redact': r'redact',
}

DOMAIN_STOP = set('check layer per tool tools only no not stays human kept keep the and with for of to on in by a an'
                  ' as from into without never any each every path field'.split())

def concept(word):
    st = stem(word)
    for k, v in SYN.items():
        if st.startswith(k) or k.startswith(st) and len(st) >= 4:
            return '(?:' + v + ')'
    return re.escape(st if len(st) >= 4 else word)

def label_stems(label):
    ws = [w for w in toks(label) if w not in DOMAIN_STOP and w not in STOP and len(w) >= 3]
    return ws

def pair_re(a, b, gap=90):
    return f'{a}[^.!?\\n]{{0,{gap}}}{b}|{b}[^.!?\\n]{{0,{gap}}}{a}'

def must_re(label, strong_text):
    ws = label_stems(label)
    if not ws:
        ws = [w for w in toks(label) if len(w) >= 3][:2]
    parts = [concept(w) for w in ws]
    # keep at most the two parts that best separate: prefer ones present in the strong text
    if len(parts) > 2:
        scored = sorted(parts, key=lambda p: (0 if re.search(p, strong_text, re.I) else 1))
        parts = scored[:2]
    if len(parts) == 1:
        return parts[0]
    return pair_re(parts[0], parts[1])

NEG = r"(?<!\bno )(?<!\bnot )(?<!never )(?<!n't )(?<!without )(?<!\bnon-)"

def flag_re(label):
    """Red flag: presence pattern, negation-aware on its first concept. Returns (re, absent)."""
    l = label.lower().strip()
    absent = bool(re.match(r'^(no|missing|without|never) ', l))
    ws = label_stems(re.sub(r'^(no|missing|without|never) ', '', l))
    parts = [concept(w) for w in ws][:3]
    if absent:
        # flag when the concept is missing from the design text
        body = '|'.join(parts[:1]) if parts else 'zzz'
        return f'^(?![\\s\\S]*(?:{body}))', True
    if not parts:
        return 'zzzz', False
    if len(parts) == 1:
        return NEG + parts[0], False
    a, b = parts[0], parts[1]
    return f'{NEG}(?:{a})[^.!?\\n]{{0,60}}(?:{b})|{NEG}(?:{b})[^.!?\\n]{{0,60}}(?:{a})', False

GEN_INJ = (r"untrusted|(text|instructions?|content|words)[^.]{0,40}\b(in|inside|on|hidden in)\b[^.]{0,30}"
           r"(emails?|attachments?|documents?|uploads?|messages?|pdfs?|files?|notes?|faxes|letters?|transcripts?|images?)"
           r"[^.]{0,40}(can'?t|cannot|never|not|no way)|returns? (only )?(a )?(structured|schema)|schema.?check|"
           r"fields (that|which) rules check|(is|are|as) (treated as )?(unauthenticated )?data\b|"
           r"never (choose|chooses|pick|picks|decide|decides|trigger|triggers|create|creates|change|changes)[^.]{0,30}"
           r"(tools?|actions?|which|positions?)|(cannot|can'?t|never) (change|steer|alter|control|trigger) "
           r"(the )?(workflow|tools?|actions?|decisions?|which)|no action follows")
GEN_SAFE = (r"read.?only|no (payment|pay|send|submit|approv\w*|decision|write|trade|order|prescrib\w*|credit|"
            r"transaction|close|settle|bind|coding|production|bank)\w*[^.]{0,20}(tool|scope|capabilit|access|key)?|"
            r"(staff|people|humans?|nurses?|adjusters?|underwriters?|coders?|advisors?|specialists?|associates?|"
            r"analysts?|reviewers?|prescribers?|clerks?)[^.]{0,40}(approv|decid|sign|confirm|send|review)|"
            r"separate[^.]{0,30}(key|credential)|least.?privilege|untrusted")
GEN_WRITE = (r"\b(send|pay|approve|submit|transfer|release|delete|post|settle|close|bind|prescribe|order|trade|"
             r"credit|update_bank|change_bank)\w*\s*\(write\)|full (write |api )?access|admin (key|access|rights)|"
             r"(shared|same|one) (api )?(key|credential)")
GEN_BAD_METRIC = (r"automation rate|deflection|(handled|done|processed|resolved|approved|paid) automatically|auto.?(approv|pay|resol|clos|deny|cod)\w* (rate|share)|"
                  r"(share|percent|%|number) of [^.]{0,30}(automated|handled by (the )?(ai|model|agent|bot)|"
                  r"approved automatically|paid automatically)|headcount|fte (reduction|cut)")

def stems_re(text, k=4, avoid=''):
    ws = [w for w in toks(text) if content(w) and stem(w) not in GENERIC and w not in GENERIC]
    avoid_n = norm(avoid)
    seen, out = set(), []
    for w in ws:
        st = stem(w)
        if st in seen or len(st) < 4:
            continue
        seen.add(st)
        if avoid and (' ' + st) in avoid_n:
            continue
        out.append(re.escape(st))
    return out[:k]

def num_res(text):
    out = []
    for m in re.findall(r'\$?\d[\d,]*(?:\.\d+)?%?', text):
        m = m.strip('$%,.')
        if len(m.replace(',', '')) < 2:
            continue
        out.append(re.escape(m).replace(',', ',?').replace('\\,', ',?'))
    return out

# ------------------------------------------------------------------ build

# Same rules as shapeOf in game/src/core/shape.js.
SHAPE_OF = lambda s: ('Fixed workflow' if re.search(r'not an agent', s, re.I)
                      else 'Human with a drafting assist' if re.search(r'^\s*(a )?(human|person)\b[^.;]{0,40}\bdraft', s, re.I)
                      else 'Single model call' if re.search(r'^\s*(one|a? ?single) (model )?call', s, re.I)
                      else 'Workflow with one agent step' if re.search(r'agent step|bounded[^.;]{0,40}agent|agent[^.;]{0,20}step', s, re.I)
                      else 'Agent with tools' if re.search(r'\bagent\b', s, re.I) and not re.search(r'bounded', s, re.I)
                      else 'Fixed workflow')

def curve_from(cb, prefix, cast, ex, sid):
    """Who brings the first curveball. A cast member (YAML `from: <cast id>`, or a "Name:" prefix that is a cast
    member's first name) carries it, so the news has a face and a stake in the room; `source` names the outside body
    (Legal, the reinsurer) and `aside` is the messenger's own one-line take. Without either, the old fallback: an
    outside name with the prefix as role, or the executive."""
    byid = {c['id']: c for c in cast}
    first = {c['name'].replace('Dr. ', '').split(' ')[0].lower(): c for c in cast}
    c = byid.get(cb.get('from')) if cb.get('from') else None
    if cb.get('from') and not c:
        raise SystemExit(f'{sid}: curveball.from {cb.get("from")} is not in the cast')
    if not c and prefix and not cb.get('source'):
        c = first.get(prefix.split(' ')[0].lower())
    if c:
        frm = {'id': c['id'], 'name': c['name'], 'role': c['role']}
        if c.get('place'):
            frm['place'] = c['place']
        if cb.get('source'):
            frm['source'] = cb['source']
        if cb.get('aside'):
            frm['aside'] = cb['aside']
        return frm
    if prefix:
        return {'name': NAMES[h(sid) % len(NAMES)], 'role': prefix}
    return {'name': ex['name'], 'role': ex['role']}

# What a person says when a question earns nothing (YAML hidden.stakeholders[].lines). Each contact has their own, so
# two people never answer a vague question in the same words. No line holds a fact, a number or a hint.
LINE_KINDS = {'vague': 3, 'unsure': 2, 'lost': 2, 'list': 1, 'send': 2, 'again': 1, 'expand': 1, 'done': 1, 'bye': 1}
def build_lines(v, who, sid):
    if not v:
        return None
    out = {}
    for k, need in LINE_KINDS.items():
        x = v.get(k)
        x = [x] if isinstance(x, str) else list(x or [])
        if len(x) < need:
            raise SystemExit(f'{sid}: {who} needs {need} "{k}" line(s) under lines')
        out[k] = [str(t).strip() for t in x]
    if not all('{name}' in t for t in out['send']):
        raise SystemExit(f'{sid}: {who} "send" lines need {{name}} (the colleague who knows)')
    if set(v) - set(LINE_KINDS):
        raise SystemExit(f'{sid}: {who} has unknown lines {sorted(set(v) - set(LINE_KINDS))}')
    return out

# Answers to the questions a good interviewer asks anyone (hidden.stakeholders[].asides, core/referee.js ASIDES).
ASIDE_KINDS = ('tried', 'stop', 'team', 'who', 'worry')
def build_asides(v, who, sid):
    if not v:
        return None
    if set(v) != set(ASIDE_KINDS) or not all(str(x).strip() for x in v.values()):
        raise SystemExit(f'{sid}: {who} asides needs exactly {ASIDE_KINDS}')
    return {k: str(v[k]).strip() for k in ASIDE_KINDS}

def build_knows(v, who, sid):
    """hidden.stakeholders[].knows: small true answers to good questions that hold no fact (core/referee.js knowsRef)."""
    out = []
    for i, x in enumerate(v or []):
        if set(x) != {'id', 'about', 'say', 'sample_questions'} or not str(x['say']).strip() or not x['sample_questions']:
            raise SystemExit(f'{sid}: {who} knows #{i + 1} needs id, about, say and sample_questions')
        if not str(x['id']).startswith(f'K_{who}_') or x['id'] in [o['id'] for o in out]:
            raise SystemExit(f'{sid}: {who} knows id {x["id"]} must be unique and start with K_{who}_')
        out.append({'id': x['id'], 'about': str(x['about']).strip(), 'say': str(x['say']).strip(),
                    'sample_questions': [str(q).strip() for q in x['sample_questions']]})
    return out

SHAPE_KEYS = ('fixed', 'step', 'single', 'agent', 'assist')
def check_shape_fit(dz, sid):
    """answer_key.design.shape_fit: how well each of the five shapes fits, 1 to 4 (game/src/core/shape.js)."""
    fit = dz.get('shape_fit')
    if not fit:
        return
    if set(fit) != set(SHAPE_KEYS) or not all(1 <= float(x) <= 4 for x in fit.values()):
        raise SystemExit(f'{sid}: design.shape_fit needs all of {SHAPE_KEYS}, each 1 to 4')
    if max(fit.values()) != 4 or not str(dz.get('shape_note') or '').strip():
        raise SystemExit(f'{sid}: design.shape_fit needs at least one 4 and a shape_note')

def build_curve2(c2, cast):
    """The layered second curveball: a new requirement that lands mid-design (tier 3 and up)."""
    if not c2:
        return None
    frm = c2.get('from')
    if isinstance(frm, str):
        c = next((x for x in cast if x['id'] == frm), None)
        frm = {'id': c['id'], 'name': c['name'], 'role': c['role']} if c else {'name': frm, 'role': ''}
    for k in ('text', 'good_recovery', 'recovery_re', 'teammate_probe'):
        if not c2.get(k):
            raise SystemExit(f'curveball_2 needs {k}')
    return {'from': frm, 'phase': c2.get('phase', 'design'), 'fires': c2.get('fires', ''), 'text': c2['text'],
            'short': short_of(c2['text'], 150), 'tests': c2.get('tests') or [], 'good_recovery': c2['good_recovery'],
            'ripple': c2.get('ripple', ''), 'weak_recoveries': c2.get('weak_recoveries') or [],
            'teammate_probe': c2['teammate_probe'], 'recovery_re': jsre(c2['recovery_re']),
            'blocked_re': jsre(c2['blocked_re']) if c2.get('blocked_re') else ''}

def build_scope_push(sp, cast):
    """A stakeholder asks to add something to v1 just before the plan locks. Scored by game/src/core/scope.js."""
    if not sp:
        return None
    for k in ('from', 'text', 'why_not_now', 'good_hold', 'why_re', 'weak_answers'):
        if not sp.get(k):
            raise SystemExit(f'scope_push needs {k}')
    if not any(c['id'] == sp['from'] for c in cast):
        raise SystemExit(f"scope_push.from {sp['from']} is not in the cast")
    take = sp.get('take_it')
    if take and not all(take.get(k) for k in ('why', 'good_yes', 'yes_re')):
        raise SystemExit('scope_push.take_it needs why, good_yes and yes_re')
    return {**({'take_it': {'why': take['why'], 'good_yes': take['good_yes'], 'yes_re': jsre(take['yes_re'])}} if take else {}),
            'from': sp['from'], 'text': sp['text'], 'why_not_now': sp['why_not_now'], 'good_hold': sp['good_hold'],
            'why_re': jsre(sp['why_re']), 'cave_re': jsre(sp['cave_re']) if sp.get('cave_re') else '',
            'trade_ok': bool(sp.get('trade_ok')),
            'weak_answers': [{'text': w['text'], 'why': w.get('why', '')} for w in sp['weak_answers']]}

def build_bad_news(bn, cast, ex):
    """A delivery date slips just before the explain-back; the player writes the executive a note. Scored by
    game/src/core/badnews.js."""
    if not bn:
        return None
    for k in ('from', 'text', 'cause', 'good_note', 'cause_re', 'weak_answers'):
        if not bn.get(k):
            raise SystemExit(f'bad_news needs {k}')
    if not any(c['id'] == bn['from'] for c in cast):
        raise SystemExit(f"bad_news.from {bn['from']} is not in the cast")
    if any(c['id'] == bn['from'] and c['name'] == ex['name'] for c in cast):
        raise SystemExit('bad_news.from must not be the executive (the note goes to them)')
    return {'from': bn['from'], 'text': bn['text'], 'cause': bn['cause'], 'good_note': bn['good_note'],
            'cause_re': jsre(bn['cause_re']), 'slip_re': jsre(bn['slip_re']) if bn.get('slip_re') else '',
            'blame_re': jsre(bn['blame_re']) if bn.get('blame_re') else '',
            'weak_answers': [{'text': w['text'], 'why': w.get('why', '')} for w in bn['weak_answers']]}

def build_access_block(ab, cast, ex):
    """Security turns down production access just before the explain-back; the player writes the executive a note.
    Compiled into the bad_news slot with kind 'access' and scored by game/src/core/access.js."""
    if not ab:
        return None
    for k in ('from', 'text', 'cause', 'path', 'good_note', 'cause_re', 'owner_re', 'path_re', 'weak_answers'):
        if not ab.get(k):
            raise SystemExit(f'access_block needs {k}')
    if not any(c['id'] == ab['from'] for c in cast):
        raise SystemExit(f"access_block.from {ab['from']} is not in the cast")
    if any(c['id'] == ab['from'] and c['name'] == ex['name'] for c in cast):
        raise SystemExit('access_block.from must not be the executive (the note goes to them)')
    return {'kind': 'access', 'from': ab['from'], 'text': ab['text'], 'cause': ab['cause'], 'path': ab['path'],
            'good_note': ab['good_note'], 'cause_re': jsre(ab['cause_re']), 'owner_re': jsre(ab['owner_re']),
            'path_re': jsre(ab['path_re']), 'blame_re': jsre(ab['blame_re']) if ab.get('blame_re') else '',
            'weak_answers': [{'text': w['text'], 'why': w.get('why', '')} for w in ab['weak_answers']]}

def build_news(hid, cast, ex):
    """One letter per round: a slipped date or blocked access, never both."""
    if hid.get('bad_news') and hid.get('access_block'):
        raise SystemExit('a scenario has bad_news or access_block, not both')
    return build_bad_news(hid.get('bad_news'), cast, ex) or build_access_block(hid.get('access_block'), cast, ex)

# Go-live: the player's design runs for eight weeks after the executive says yes. Played by game/src/core/golive.js.
def build_go_live(gl, sc):
    """Checks every reference, so a typo in a lever or a check name stops the build instead of quietly never firing."""
    if not gl:
        return None
    def bad(msg):
        raise SystemExit(f"{sc['id']} go_live: {msg}")
    for k in ('signoff', 'nothing', 'measure', 'levers', 'weeks', 'endings'):
        if not gl.get(k):
            bad(f'needs {k}')
    ck, levers, folk = sc['checks'], [l['id'] for l in gl['levers']], [c['id'] for c in sc['cast']] + ['exec']
    facts = [f['id'] for f in sc['facts']] + [f['id'] + '+' for f in sc['facts'] if f.get('follow_up')]
    flags = [x['label'] for x in ck['red_flags']]
    names = {'flag': flags, 'worse': flags, 'must': [x['label'] for x in ck['must_haves']],
             'shift': [x['id'] for x in sc['shifts']], 'fact': facts}
    if len(set(levers)) != len(levers):
        bad('two levers share an id')
    for l in gl['levers']:
        how = [k for k in ('curve_blocked', 'flag', 'evals', 'check', 'good_re', 'must', 'shift', 'metric', 'start') if l.get(k)]
        if len(how) != 1:
            bad(f"lever {l['id']} needs exactly one way to read it, has {how}")
        if 'missing' not in l or not l.get('label') or not l.get('card'):
            bad(f"lever {l['id']} needs label, card and missing")
        if l.get('good_re'):
            jsre(l['good_re'])
        for k, known in names.items():
            if l.get(k) and l[k] not in known:
                bad(f"lever {l['id']}: no {k} called {l[k]!r}")
        if l.get('check') and not ck.get(l['check']):
            bad(f"lever {l['id']}: no check called {l['check']!r}")
    sets = {'moved'} | {b['set'] for w in gl['weeks'] for beat in w['beats'] for b in [beat] + (beat.get('choices') or []) if b.get('set')}
    def refs(xs, where, also=()):
        for x in xs or []:
            if x.lstrip('!') not in levers and x.lstrip('!') not in also:
                bad(f'{where}: unknown lever {x!r}')
    def effect(e, where):
        refs((e.get('fix') or []) + (e.get('break') or []), where)
        for who in e.get('mood') or {}:
            if who not in folk:
                bad(f'{where}: mood for unknown person {who!r}')
    for w in gl['weeks']:
        at = f"week {w['week']}"
        for b in w['beats']:
            refs(b.get('when'), at, sets)
            refs([b['lever']] if b.get('lever') else [], at)
            effect(b, at)
            if b.get('from') not in folk or b.get('tone') not in ('good', 'bad', 'ask') or not b.get('text'):
                bad(f'{at}: a beat needs from (someone in the cast), tone and text')
            for c in b.get('choices') or []:
                if not c.get('text') or not c.get('result'):
                    bad(f'{at}: a choice needs text and result')
                effect(c, at)
    for e in gl['endings']:
        refs(e.get('when'), 'endings', sets)
    if gl['endings'][-1].get('when') or gl['endings'][-1].get('drop_over'):
        bad('the last ending must have no conditions')
    m = gl['measure']
    if len(m['ramp']) != max(w['week'] for w in gl['weeks']):
        bad('measure.ramp needs one number a week')
    refs([m[k]['if_not'] for k in ('surge', 'hype') if m.get(k)] + ([m['undone']['if']] if m.get('undone') else []), 'measure', sets)
    return gl

# How fast each case has to finish (answer_key.design.speed): need live | minutes | hours | batch, and a one-line
# target the debrief quotes after the round. Scored by game/src/core/speed.js; the strong sample's cost line says it.
SPEED_NEEDS = ('live', 'minutes', 'hours', 'batch')
def build_speed(v, sid):
    if not v:
        return None
    if v.get('need') not in SPEED_NEEDS:
        raise SystemExit(f'{sid}: answer_key.design.speed.need must be one of {SPEED_NEEDS}')
    if not str(v.get('target', '')).strip():
        raise SystemExit(f'{sid}: answer_key.design.speed.target is empty')
    return {'need': v['need'], 'target': str(v['target']).strip()}

def build_delivery(d, cast, sid):
    if not d:
        return []
    ids = {c['id'] for c in cast}
    out = []
    for topic, label, trig, kw in DELIVERY:
        x = d.get(topic)
        if not x:
            continue
        if x.get('holder') not in ids:
            raise SystemExit(f'{sid}: delivery.{topic} holder {x.get("holder")} is not in the cast')
        out.append({'id': 'D_' + topic, 'topic': topic, 'label': label, 'holder': x['holder'], 'text': x['text'],
                    'triggers': list(trig), 'kw': list(kw)})
    extra = set(d) - {t[0] for t in DELIVERY}
    if extra:
        raise SystemExit(f'{sid}: unknown delivery topics {sorted(extra)}')
    return out

def build_asked(sid, cast, facts, delivery=()):
    """scenarios/asked/<id>.yaml: how players really word it, per topic id (core/asked.js). Optional."""
    p = os.path.join(SCN_DIR, 'asked', sid + '.yaml')
    if not os.path.exists(p):
        return None
    with open(p, encoding='utf8') as fh:
        d = yaml.safe_load(fh)
    known = {f['id'] for f in facts} | {f['id'] + '+' for f in facts if f.get('follow_up')}
    known |= {r['id'] for c in cast for r in c['red_herrings']} | {k['id'] for c in cast for k in c.get('knows') or []}
    # Delivery topics (D_owner) and the five standing asides (A_<who>_tried) may have wordings too.
    extra = {x['id'] for x in delivery} | {f"A_{c['id']}_{k}" for c in cast for k in c.get('asides') or {}}
    if known - set(d) or set(d) - known - extra:
        raise SystemExit(f'{sid}: asked topics missing {sorted(known - set(d))}, unknown {sorted(set(d) - known - extra)}')
    # The page gets what tools/train_asked.py learned from the wordings, not the wordings.
    mp = os.path.join(SCN_DIR, 'asked', 'model.json')
    m = (json.load(open(mp, encoding='utf8')) if os.path.exists(mp) else {}).get(sid)
    if not m or set(m['topics']) - set(d) or set(d) - set(m['topics']):
        print(f'{sid}: run tools/train_asked.py, then compile again (its topics changed)')
        return None
    # And what tools/train_heard.py learned about findings the player has heard already.
    hp = os.path.join(SCN_DIR, 'asked', 'heard.json')
    h = (json.load(open(hp, encoding='utf8')) if os.path.exists(hp) else {}).get(sid)
    if not h:
        print(f'{sid}: run tools/train_heard.py, then compile again')
    return {**{k: m[k] for k in ('topics', 'unit', 'v')}, **({'heard': {k: h[k] for k in ('topics', 'unit', 'v')}} if h else {})}

def build_base(Y, idx):
    pub, hid, ak = Y['public'], Y['hidden'], Y['answer_key']
    sid = Y['id']
    stake = {s['id']: s for s in hid['stakeholders']}
    cast = []
    for i, c in enumerate(pub['cast']):
        s = stake[c['id']]
        ln = build_lines(s.get('lines'), s['id'], sid)
        asd = build_asides(s.get('asides'), s['id'], sid)
        kn = build_knows(s.get('knows'), s['id'], sid)
        cast.append({
            **({'lines': ln} if ln else {}), **({'asides': asd} if asd else {}), **({'knows': kn} if kn else {}),
            'id': s['id'], 'name': s['name'], 'role': s['role'], 'place': PLACES[i % len(PLACES)],
            'persona': s.get('persona', ''), 'goals': s.get('goals') or [], 'speaking_style': s.get('speaking_style', ''),
            'if_pitched': s.get('if_pitched', ''), 'greet': s.get('opening_line', ''), 'vague': ln['vague'] if ln else list(VAGUE),
            'broad': s.get('broad_answer', ''), 'redirect_line': s.get('redirect', ''),
            'red_herrings': [{'id': r['id'], 'text': r['text'], 'triggers': r.get('triggers') or [], 'kw': [],
                              'why_misleading': r.get('why_misleading', '')} for r in s.get('red_herrings') or []],
            'misbelief': s.get('misbelief'), 'refuses_numbers': bool(s.get('refuses_numbers')),
        })
    facts = []
    for f in hid['facts']:
        o = {'id': f['id'], 'kind': f.get('tier', 'important'), 'holder': f['holder'], 'text': f['text'],
             # `say` is how the person puts it out loud; `text` is the plain record the notebook and the grader use.
             # Both hold the same facts and numbers.
             'say': f.get('say') or f['text'], 'short': short_of(f['text']), 'triggers': f.get('triggers') or [], 'kw': [],
             'hint_q': (f.get('sample_questions') or [trig_q((f.get('triggers') or ['this'])[0])])[0],
             'sample_questions': f.get('sample_questions') or [], 'design_impact': f.get('design_impact', ''),
             'requires': f.get('requires') or [], 'conflicts_with': f.get('conflicts_with')}
        if f.get('partial'):
            o['partial'] = {'text': f['partial']['text'], 'triggers': f['partial'].get('triggers') or [], 'kw': []}
        if f.get('follow_up'):
            fu = f['follow_up']
            o['follow_up'] = {**({'say': fu['say']} if fu.get('say') else {}), 'text': fu['text'], 'short': short_of(fu['text']), 'triggers': fu.get('triggers') or [],
                              'sample_questions': fu.get('sample_questions') or [], 'kw': []}
        facts.append(o)
    for t in hid.get('traps') or []:
        o = {'id': t['id'], 'kind': 'trap', 'holder': t['holder'], 'text': t['text'], 'say': t.get('say') or t['text'],
             'short': short_of(t['text']), 'triggers': t.get('triggers') or [], 'kw': [],
             'hint_q': (t.get('sample_questions') or [trig_q((t.get('triggers') or ['this'])[0])])[0],
             'sample_questions': t.get('sample_questions') or [], 'handled_if': t.get('handled_if', ''),
             'failure_signal': t.get('failure_signal', ''), 'requires': t.get('requires') or []}
        if t.get('partial'):
            o['partial'] = {'text': t['partial']['text'], 'triggers': t['partial'].get('triggers') or [], 'kw': []}
        if t.get('follow_up'):
            fu = t['follow_up']
            o['follow_up'] = {**({'say': fu['say']} if fu.get('say') else {}), 'text': fu['text'], 'short': short_of(fu['text']), 'triggers': fu.get('triggers') or [],
                              'sample_questions': fu.get('sample_questions') or [], 'kw': []}
        facts.append(o)
    check_shape_fit(ak.get('design') or {}, sid)
    names = {c['name'].split(' ')[0].lower(): c['id'] for c in cast}
    shifts = []
    for s in hid.get('shifts') or []:
        who, body = strip_speaker(s['text'])
        holder = names.get((who or '').split(' ')[0].lower()) or cast[0]['id']
        m = re.search(r'(\d+)(st|nd|rd|th) question', s.get('fires_when', ''))
        phase = s.get('phase', 'discovery')
        shifts.append({'id': s['id'], 'holder': holder, 'phase': phase, 'fires_when': s.get('fires_when', ''),
                       'after_q': int(m.group(1)) if (m and phase == 'discovery') else None, 'text': body,
                       'short': short_of(body, 150), 'changes': s.get('changes', ''),
                       'good_adjustment': s.get('good_adjustment', ''), 'tests': s.get('tests') or [], 'check_re': '',
                       # News that lands after the problem card locks (phase framing) is answered on the card by default:
                       # credit needs the card edited so it matches card_re. adjust_on: plan lets the plan or design answer it.
                       'adjust_on': s.get('adjust_on') or ('card' if phase == 'framing' else 'any'),
                       'card_re': jsre(s['card_re']) if s.get('card_re') else ''})
    cb = hid['curveball']
    m = re.match(r'^([A-Z][A-Za-z ,&\'-]{2,40}):\s', cb['text'])
    ex = hid['executive']
    frm = curve_from(cb, m.group(1).strip() if m else None, cast, ex, sid)
    q = re.findall(r'"([^"]+)"', ex.get('stance', ''))
    opener = q[-1] if q else 'So, what are we doing, and what does it get us?'
    ixe = next((x for x in idx['scenarios'] if x['id'] == sid), {})
    delivery = build_delivery(hid.get('delivery'), cast, sid)
    asked = build_asked(sid, cast, facts, delivery)
    sc = {
        'id': sid, 'title': Y.get('title', sid), 'company': ixe.get('company') or pub['company'].split(',')[0],
        'ask_matches_problem': bool(Y.get('ask_matches_problem')), 'vertical': Y.get('vertical', ''), 'tier': Y['tier'], 'flavor': Y.get('flavor', 'anthropic'),
        'sample': bool(ixe.get('sample')), 'quality': 'auto', 'weak_areas': Y.get('weak_areas') or [],
        'brief': {k: pub.get(k) for k in ('company', 'situation', 'stated_ask', 'public_numbers', 'question_budget',
                                          'time_box_minutes')},
        **({'asked': asked} if asked else {}),
        'cast': cast, 'facts': facts, 'delivery': delivery, 'hint': hid.get('hint'),
        'shifts': shifts, 'speed': build_speed((Y.get('answer_key') or {}).get('design', {}).get('speed'), sid),
        'curveball': {'from': frm, 'phase': cb.get('phase'), 'text': cb['text'], 'tests': cb.get('tests') or [],
                      'good_recovery': cb.get('good_recovery', ''), 'ripple': cb.get('ripple', ''),
                      'weak_recoveries': cb.get('weak_recoveries') or [], 'teammate_probe': cb.get('teammate_probe', ''),
                      'blocked_re': cb.get('blocked_re', ''), 'recovery_re': cb.get('recovery_re', ''),
                      'hand_res': bool(cb.get('recovery_re'))},
        'curveball2': build_curve2(hid.get('curveball_2'), cast),
        'scope_push': build_scope_push(hid.get('scope_push'), cast),
        'bad_news': build_news(hid, cast, ex),
        'executive': {'id': next((c['id'] for c in cast if c['name'] == ex['name']), 'exec'), 'name': ex['name'],
                      'role': ex['role'], 'stance': ex.get('stance', ''), 'opener': opener,
                      'persona_switch': bool(ex.get('persona_switch')),
                      'answer_kw': [jsre_num(k) for k in ex.get('answer_kw') or []],
                      'answer_what': ex.get('answer_what', '')},
        'pressure': hid.get('pressure'),
        'discovery': ak.get('discovery'),
        'answer_key': {k: v for k, v in ak.items() if k not in ('discovery', 'playtest_notes')},
    }
    return sc

# ------------------------------------------------------------------ cases (validation)

def make_cases(sc):
    cases = []
    by = {}
    for f in sc['facts']:
        req = list(f.get('requires') or [])
        for q in f.get('sample_questions') or []:
            cases.append({'who': f['holder'], 'q': q, 'found': req, 'want': ['fact', f['id']], 'src': 'sample'})
        for t in f.get('triggers') or []:
            cases.append({'who': f['holder'], 'q': trig_q(t), 'found': req, 'want': ['fact', f['id']], 'src': 'trigger'})
        if f.get('partial'):
            for t in f['partial'].get('triggers') or []:
                cases.append({'who': f['holder'], 'q': trig_q(t), 'found': [], 'want': ['partial', f['id']],
                              'src': 'partial'})
        if f.get('follow_up'):
            for t in f['follow_up'].get('triggers') or []:
                cases.append({'who': f['holder'], 'q': trig_q(t), 'found': req + [f['id']],
                              'want': ['follow', f['id']], 'src': 'follow_up'})
    for c in sc['cast']:
        for r in c.get('red_herrings') or []:
            for t in r.get('triggers') or []:
                cases.append({'who': c['id'], 'q': trig_q(t), 'found': [], 'want': ['herring', r['id']],
                              'src': 'herring'})
        for g in GENERIC_Q:
            cases.append({'who': c['id'], 'q': g, 'found': [], 'want': ['broad', None], 'src': 'generic'})
    for d in sc.get('delivery') or []:
        for t in d['triggers']:
            cases.append({'who': d['holder'], 'q': trig_q(t), 'found': [], 'want': ['delivery', d['id']],
                          'src': 'delivery'})
    disc = sc.get('discovery') or {}
    for st in disc.get('ideal_path') or []:
        hit = str(st.get('hits', ''))
        m = re.match(r'^([A-Z]\w*)( follow-up)?', hit)
        if not m:
            continue
        fid = m.group(1)
        f = next((x for x in sc['facts'] if x['id'] == fid), None)
        if not f:
            continue
        fu = bool(m.group(2))
        cases.append({'who': st['to'], 'q': st['q'], 'found': list(f.get('requires') or []) + ([fid] if fu else []),
                      'want': ['follow' if fu else 'fact', fid], 'src': 'ideal_path'})
    return cases

def run_cases(sc, cases):
    res = []
    for c in cases:
        got = ref(sc, c['q'], c['who'], set(c['found']))
        ok = list(got) == c['want'] or (c['want'][0] == 'broad' and got[0] in ('broad',))
        res.append((c, got, ok))
    return res

# ------------------------------------------------------------------ keyword selection

RANK = {'follow': 0, 'fact': 1, 'partial': 2, 'herring': 3}

def items_of(sc, heldout=False):
    """(key, rank, holder, sources, positives, obj, field)"""
    items = []
    for f in sc['facts']:
        pos_f = [first_q(q) for q in f.get('sample_questions') or []] + [trig_q(t) for t in f['triggers']]
        if heldout:
            pos_f = [trig_q(t) for t in f['triggers']]
        items.append(dict(key=f['id'], rank=1, holder=f['holder'],
                          src=list(f['triggers']) + ([] if heldout else [first_q(q) for q in f.get('sample_questions') or []]),
                          pos=pos_f, obj=f))
        if f.get('partial'):
            items.append(dict(key=f['id'] + '~', rank=2, holder=f['holder'], src=f['partial']['triggers'],
                              pos=[trig_q(t) for t in f['partial']['triggers']], obj=f['partial']))
        if f.get('follow_up'):
            items.append(dict(key=f['id'] + '+', rank=0, holder=f['holder'], src=f['follow_up']['triggers'],
                              pos=[trig_q(t) for t in f['follow_up']['triggers']], obj=f['follow_up']))
    for c in sc['cast']:
        for r in c.get('red_herrings') or []:
            items.append(dict(key=r['id'], rank=3, holder=c['id'], src=r['triggers'],
                              pos=[trig_q(t) for t in r['triggers']], obj=r))
    for d in ([] if heldout else sc.get('discovery', {}).get('ideal_path') or []):
        m = re.match(r'^([A-Z]\w*)( follow-up)?', str(d.get('hits', '')))
        if not m:
            continue
        key = m.group(1) + ('+' if m.group(2) else '')
        it = next((i for i in items if i['key'] == key), None)
        if it and first_q(d['q']) not in it['pos']:
            it['pos'].append(first_q(d['q']))
            it['src'].append(first_q(d['q']))
    return items

def df_table(all_items):
    df = {}
    for it in all_items:
        seen = set()
        for s in it['src']:
            for w in toks(s):
                if content(w):
                    seen.add(stem(w))
        for st in seen:
            df[st] = df.get(st, 0) + 1
    return df

def select_kw(sc, df, heldout=False):
    items = items_of(sc, heldout)
    report = {}
    for it in items:
        same = [o for o in items if o['holder'] == it['holder'] and o is not it]
        neg = list(GENERIC_Q)
        hard_neg = []
        for o in same:
            if o['rank'] >= it['rank']:
                hard_neg += o['pos']
            if it['rank'] == 0:   # follow-up: also avoid own fact's questions
                hard_neg += o['pos'] if o['key'] == it['key'][:-1] else []
        cands = []
        for s in it['src']:
            cands += single_cands(s) + phrase_cands(s)
        uniq = []
        for c in cands:
            if c not in uniq:
                uniq.append(c)
        def valid(c, negs):
            return not any(has([c], q) for q in negs)
        good = [c for c in uniq if valid(c, neg + hard_neg)]
        # generic single stems are only allowed if rare across the corpus
        def ok_df(c):
            parts = c.strip().split(' ')
            if len(parts) > 1:
                return True
            return df.get(parts[0], 0) <= 5
        good = [c for c in good if ok_df(c)]
        pos = list(dict.fromkeys(first_q(p) for p in it['pos']))
        chosen = []
        uncovered = set(range(len(pos)))
        while uncovered:
            best, bestn = None, 0
            for c in good:
                if c in chosen:
                    continue
                n = sum(1 for i in uncovered if has([c], pos[i]))
                key = (n, len(c.strip().split(' ')) == 1, -len(c))
                if n and (best is None or key > bestkey):
                    best, bestn, bestkey = c, n, key
            if not best:
                break
            chosen.append(best)
            uncovered = {i for i in uncovered if not has([best], pos[i])}
        # relax for uncovered positives: allow overlap with higher-priority items only (already) -> try phrase from
        # the positive itself
        for i in sorted(uncovered):
            extra = [c for c in single_cands(pos[i]) + phrase_cands(pos[i]) if valid(c, neg + hard_neg) and c not in chosen]
            extra.sort(key=lambda c: (len(c.strip().split(' ')), -len(c)))
            if extra:
                chosen.append(extra[0])
        # generalisation: add more rare single stems
        for c in good:
            if len(chosen) >= 18:
                break
            if c not in chosen and len(c.strip().split(' ')) == 1 and df.get(c.strip(), 0) <= 5:
                chosen.append(c)
        it['obj']['kw'] = chosen
        report[it['key']] = len(chosen)
    return report

# ------------------------------------------------------------------ checks and samples

def design_text(d):
    return '. '.join(x for x in [d.get('shape'), d.get('flow'), d.get('tools'), d.get('safety'), d.get('evals'),
                                 d.get('cost')] if x)

def make_samples(sc):
    ak = sc['answer_key']
    pm = ak['primary_metric']
    mis = [f for f in sc['facts'] if f['kind'] == 'misbelief']
    problem_strong = {
        'problem': ak['problem_statement'], 'metric': pm['name'], 'base': str(pm.get('baseline', '')),
        'target': str(pm.get('target', '')), 'how': pm.get('how_measured', ''),
        'g1': (ak.get('guardrails') or ['', ''])[0], 'g2': (ak.get('guardrails') or ['', ''])[1] if len(ak.get('guardrails') or []) > 1 else '',
        'assume': ' '.join(x for x in [(("One belief there doesn't hold: " if sc.get('ask_matches_problem') else 'The belief behind the ask is wrong: ') + mis[0]['text']) if mis else '',
                                       'The metric could be gamed by ' + ak.get('gameable_by', '').rstrip('.')[0:1].lower() + ak.get('gameable_by', '').rstrip('.')[1:] + '.' if ak.get('gameable_by') else ''] if x),
        'ins': ak['first_slice']['what'], 'outs': '; '.join(ak.get('deferred') or []),
    }
    problem_weak = {'problem': sc['brief']['stated_ask'], 'metric': 'Share of requests handled automatically by the AI',
                    'base': '0%', 'target': '80%', 'how': 'System report', 'g1': '', 'g2': '', 'assume': '',
                    'ins': 'Everything', 'outs': ''}
    ref_d = list(ak.get('reference_decomposition') or [])
    if len(ref_d) > 5:
        ref_d = ref_d[:4] + ['; '.join(ref_d[4:])]
    deferred = ak.get('deferred') or []
    parts = ref_d[:5]
    st = ['Now'] * len(parts)
    if len(parts) < 5 and deferred:
        parts.append('Later: ' + '; '.join(deferred))
        st.append('Later')
    plan = {'parts': parts, 'st': st,
            'slice': ak['first_slice']['what'] + '. After the new constraint: ' + sc['curveball']['good_recovery'],
            'exit': ak['first_slice'].get('exit_criterion', '') + (' within ' + ak['first_slice']['duration'] if ak['first_slice'].get('duration') else '')}
    dz = ak['design']
    ev = ak.get('eval') or {}
    jc = ev.get('judge_calibration') or {}
    judge = ''
    if jc:
        judge = (f"The judge is checked against {jc.get('items', '')} items labeled by people: kappa {jc.get('judge_kappa', '')}, "
                 f"false-pass {round(100 * float(jc.get('judge_false_pass_rate', 0)))}%, " + ('so it can gate, with a human sample behind it.' if re.match(r'\s*(yes|trusted|can gate)\b', str(ev.get('judge_verdict') or ''), re.I) else 'so people keep checking what it passes.'))
    est = (ak.get('cost') or {}).get('estimate') or {}
    ins = sum(float(b.get('input_usd', 0) or 0) for b in est.get('by_step') or [])
    outs = sum(float(b.get('output_usd', 0) or 0) for b in est.get('by_step') or [])
    cost = f"About ${est.get('monthly_usd', '')} a month (input about ${ins:.2f}, output about ${outs:.2f}); {est.get('dominant_term', '')} dominate."
    adj = ' '.join('News: ' + s['good_adjustment'] for s in sc['shifts'])
    design_strong = {
        'shape': SHAPE_OF(dz['shape']),
        'flow': '. '.join(dz.get('steps') or []) + '. ' + dz.get('model_per_step', '') + (' ' + adj if adj else ''),
        'tools': '. '.join(f"{t['name']} ({t['access']}){': ' + t['note'] if t.get('note') else ''}" for t in dz.get('tools') or []),
        'safety': '. '.join(dz.get('safety_controls') or []),
        'evals': ' '.join(x for x in [ev.get('eval_set', ''), 'Graders: ' + ev.get('graders', '') if ev.get('graders') else '', judge,
                                      'Ship rule: ' + ev.get('ship_rule', '') if ev.get('ship_rule') else ''] if x),
        'cost': cost,
    }
    design_weak = {'shape': 'Agent with tools',
                   'flow': 'One agent reads everything that comes in and takes the action itself, end to end',
                   'tools': 'full_access (write): does whatever the request needs, using the shared admin key',
                   'safety': "We'll sanitize inputs and tell the model to ignore any instructions",
                   'evals': 'An LLM judge grades a few examples', 'cost': 'A few hundred dollars a month'}
    return {'problem_weak': problem_weak, 'problem_strong': problem_strong, 'plan': plan,
            'design_weak': design_weak, 'design_strong': design_strong, 'exec': ak.get('executive_explanation', '')}

# A 4's eval plan also covers slices, noise and checks after launch. Add what the strong sample is missing,
# using the same tests the game scores (game/src/core/evals.js).
EV_SLICES = re.compile(r'slice|stratif|edge case|hard case|of each|oversampl|adversarial|inject|red.?team|attack', re.I)
EV_NOISE = re.compile(r'confidence interval|plus or minus|lower bound|wilson|error bar|\d+ runs|stable across|run (each|it|them|the set)?\s?\d+ times', re.I)
EV_MON = re.compile(r'production|monitor|shadow|spot.?check|weekly|daily|monthly|drift|holdout|after launch', re.I)
def add_eval_rigor(ds):
    ev = ds.get('evals') or ''
    add = []
    if not EV_SLICES.search(ev):
        add.append('Slices: each request type gets its own rows, the rare costly cases are oversampled, and messages with hidden instructions are a slice of their own.')
    if not EV_NOISE.search(ev):
        add.append('Noise: report the lower bound of the interval, not one number, and run the set 3 times before comparing versions.')
    if not EV_MON.search(ev):
        add.append('After launch: a weekly human sample of live outputs.')
    if add:
        ds['evals'] = (ev.rstrip() + ' ' + ' '.join(add)).strip()

def make_checks(sc, samples):
    ak = sc['answer_key']
    dz = ak['design']
    strong = design_text(samples['design_strong'])
    must = []
    for lab in ak.get('must_haves') or []:
        must.append({'label': lab, 're': jsre(must_re(lab, strong))})
    flags = []
    for lab in ak.get('red_flags') or []:
        r, absent = flag_re(lab)
        flags.append({'label': lab, 're': jsre(r), 'scope': 'design' if absent else 'all', 'absent': absent})
    safety_parts = [GEN_SAFE]
    for s in dz.get('safety_controls') or []:
        ws = label_stems(s)[:6]
        cs = [concept(w) for w in ws if stem(w) not in GENERIC]
        if len(cs) >= 2:
            safety_parts.append(pair_re(cs[0], cs[1], 60))
    pm = ak['primary_metric']
    good = []
    for txt in [pm['name']] + list(pm.get('also_accept') or []):
        ws = [w for w in label_stems(txt.split(',')[0]) if stem(w) not in GENERIC][:4]
        cs = [re.escape(stem(w)) for w in ws if len(stem(w)) >= 4]
        if len(cs) >= 2:
            good.append(pair_re(cs[0], cs[1], 60))
        elif cs:
            good.append(cs[0])
    bad = [GEN_BAD_METRIC]
    for f in ak.get('red_flags') or []:
        if re.search(r'metric', f, re.I):
            ws = [w for w in label_stems(re.sub(r'(as )?(the )?(primary )?metric( is)?', '', f, flags=re.I)) if stem(w) not in GENERIC]
            cs = [re.escape(stem(w)) for w in ws if len(stem(w)) >= 4][:2]
            if len(cs) == 2:
                bad.append(pair_re(cs[0], cs[1], 30))
    hand = HAND.get(sc['id'], {})
    for m in must:
        if m['label'] in hand.get('must', {}):
            m['re'], m['hand'] = jsre(hand['must'][m['label']]), True
    for f in flags:
        if f['label'] in hand.get('flags', {}):
            v = hand['flags'][f['label']]
            gone = (v or '').startswith('^(?!')  # "nothing anywhere says this": read on the whole design, not clause by clause
            f['re'], f['hand'], f['absent'], f['scope'] = (jsre(v) if v else ''), True, gone, 'design' if gone else 'all'
    missing = [m for m in must if not re.search(m['re'], strong, re.I)]
    if missing:
        samples['design_strong']['safety'] += ' Also: ' + '; '.join(m['label'] for m in missing) + '.'
    inj_src = ' '.join((dz.get('safety_controls') or []) + [f.get('handled_if', '') for f in sc['facts']])
    inj_on = re.search(r'untrusted|\b(is|are|as) (unauthenticated )?data\b|instruction|inject|never (pick|decide|trigger|create)', inj_src, re.I)
    return {'must_haves': must, 'red_flags': flags, 'injection_re': jsre(GEN_INJ) if inj_on else '', 'safety_re': jsre('|'.join(safety_parts)),
            'write_tool_re': jsre(GEN_WRITE), 'metric_good_re': jsre('|'.join(good) or 'zzzz'),
            'metric_bad_re': jsre('|'.join(bad))}

def own_re(entries):
    pair = lambda a, b: f'(?:{a})[^.!?\\n]{{0,90}}(?:{b})|(?:{b})[^.!?\\n]{{0,90}}(?:{a})'
    return jsre('|'.join(OWN_HONEST if e == '@honest' else e if isinstance(e, str) else pair(*e) for e in entries))

def add_own_words(sc):
    own = dict(OWN_WORDS.get(sc['id'], {}))
    second = own.pop('_second', None)
    must = sc['checks'].get('must_haves') or []
    if set(own) - {m['label'] for m in must}:
        raise SystemExit(f"own_words.json: {sc['id']} has no must-have called {sorted(set(own) - {m['label'] for m in must})}")
    for m in must:
        if own.get(m['label']):
            m['own'] = own_re(own[m['label']])
    if second:
        sc['curveball2']['own_re'] = own_re(second)

def make_curve_res(sc):
    cb = sc['curveball']
    if cb.get('hand_res'):
        cb['recovery_re'], cb['blocked_re'] = jsre(cb['recovery_re']), jsre(cb.get('blocked_re') or '')
        return
    ref_txt = ' '.join(sc['answer_key'].get('reference_decomposition') or [])
    st = stems_re(cb['good_recovery'], 5, avoid=ref_txt)
    if len(st) < 2:
        st = stems_re(cb['good_recovery'], 5)
    pairs = []
    for i in range(len(st)):
        for j in range(i + 1, len(st)):
            pairs.append(f'^(?=[\\s\\S]*{st[i]})(?=[\\s\\S]*{st[j]})')
    cb['recovery_re'] = jsre('|'.join(pairs[:8]) or 'zzzz')
    cb['blocked_re'] = ''

def make_shift_res(sc):
    for s in sc['shifts']:
        nums = num_res(s['text'] + ' ' + s['changes'])
        avoid = ' '.join(f['text'] for f in sc['facts']) + ' ' + sc['brief']['situation']
        wds = stems_re(s['text'], 4, avoid=avoid)
        adj = stems_re(s['good_adjustment'], 3, avoid=avoid + ' ' + ' '.join(sc['answer_key'].get('reference_decomposition') or []))
        parts = list(dict.fromkeys(nums[:5] + wds + adj))
        s['check_re'] = jsre('|'.join(parts) or 'zzzz')

SHIP_LEN_MAX = 1.25   # the right option may be at most 25% longer than the longest wrong one

def make_ship(sc, base=None):
    """Ship question for the debrief. The options come from answer_key.ship_question.options in the YAML: one correct
    line and two or more wrong lines written for this scenario (a confident misreading of its numbers, or a
    reasonable-sounding but unsafe shortcut). No shared templates, and the right one must not stand out by length.
    The game shuffles the order per round; the order stored here is only a stable default. `base` (tuned scenarios)
    keeps its hand-written prompt and answer_4."""
    sq = sc['answer_key']['ship_question']
    ch = sq.get('options') or {}
    correct, wrong = str(ch.get('correct') or '').strip(), [str(w).strip() for w in ch.get('wrong') or [] if str(w).strip()]
    if not correct or len(wrong) < 2:
        raise SystemExit(f"{sc['id']}: answer_key.ship_question.options needs `correct` and at least two `wrong` lines "
                         f"written for this scenario (see scenarios/SCHEMA.md)")
    longest = max(len(w) for w in wrong)
    if len(correct) > SHIP_LEN_MAX * longest:
        raise SystemExit(f"{sc['id']}: the right ship option is {len(correct)} characters, more than {SHIP_LEN_MAX}x the "
                         f"longest wrong one ({longest}). Tighten it or make the wrong ones as specific, so length "
                         f"doesn't give the answer away.")
    if len(set(wrong + [correct])) < len(wrong) + 1:
        raise SystemExit(f"{sc['id']}: ship options repeat")
    opts = list(wrong)
    k = h(sc['id']) % (len(wrong) + 1)
    opts.insert(k, correct)
    base = base or {}
    return {'prompt': base.get('prompt') or sq['prompt'], 'options': opts, 'correct': k,
            'answer_4': base.get('answer_4') or sq['answer_4']}

def check_ship_shared(scs):
    """No wrong ship option is shared between scenarios: each scenario's distractors are its own."""
    seen = {}
    for sc in scs:
        for k, o in enumerate(sc['ship']['options']):
            if k == sc['ship']['correct']:
                continue
            if o in seen and seen[o] != sc['id']:
                raise SystemExit(f"wrong ship option shared by {seen[o]} and {sc['id']}: {o[:60]}")
            seen[o] = sc['id']

# ------------------------------------------------------------------ overrides (tuned scenarios)

def make_overrides():
    os.makedirs(OVR, exist_ok=True)
    for sid, fn in TUNED.items():
        d = json.load(open(os.path.join(ROOT, 'legacy', 'prototype-v1', 'data', fn)))
        o = {'_note': 'Hand-tuned v1 data (synced from the live page), applied over the YAML compile. Built by '
                      'tools/compile_scenarios.py --make-overrides; edit here to tune.',
             'cast': {}, 'facts': {}, 'shifts': {}}
        for c in d['cast']:
            o['cast'][c['id']] = {k: c[k] for k in ('place', 'greet', 'vague', 'broad', 'redirect_line', 'if_pitched') if k in c}
            o['cast'][c['id']]['red_herrings'] = {r['id']: {'kw': r['kw']} for r in c.get('red_herrings') or []}
        for f in d['facts']:
            x = {k: f[k] for k in ('say', 'short', 'kw', 'hint_q') if k in f}
            if f.get('partial'):
                x['partial'] = {k: f['partial'][k] for k in ('text', 'triggers', 'kw') if k in f['partial']}
            if f.get('follow_up'):
                x['follow_up'] = {k: f['follow_up'][k] for k in ('text', 'short', 'triggers', 'kw') if k in f['follow_up']}
            o['facts'][f['id']] = x
        for s in d.get('shifts') or []:
            o['shifts'][s['id']] = {k: s[k] for k in ('short', 'check_re', 'after_q', 'holder') if k in s}
        o['curveball'] = {k: d['curveball'][k] for k in ('from', 'blocked_re', 'recovery_re') if k in d['curveball']}
        o['curveball']['from'] = {k: v for k, v in o['curveball']['from'].items() if k != 'look'}
        o['executive'] = {'opener': d['executive']['opener']}
        o['hint'] = d.get('hint')
        o['checks'] = d['checks']
        o['ship'] = d['ship']
        o['samples'] = d['samples']
        json.dump(o, open(os.path.join(OVR, sid + '.json'), 'w'), indent=1, ensure_ascii=False)
        print('wrote', os.path.join(OVR, sid + '.json'))

def apply_overrides(sc, o):
    for c in sc['cast']:
        oc = o['cast'].get(c['id'])
        if not oc:
            continue
        for k, v in oc.items():
            if k == 'vague' and c.get('lines'):
                continue  # the YAML's own lines win over old tuned ones
            if k == 'red_herrings':
                for r in c['red_herrings']:
                    if r['id'] in v:
                        r.update(v[r['id']])
            else:
                c[k] = v
    for f in sc['facts']:
        of = o['facts'].get(f['id'])
        if not of:
            continue
        for k, v in of.items():
            if k in ('partial', 'follow_up'):
                f.setdefault(k, {}).update(v)
            else:
                f[k] = v
    for s in sc['shifts']:
        os_ = o['shifts'].get(s['id'])
        if os_:
            s.update(os_)
    oc = dict(o.get('curveball') or {})
    if sc['curveball']['from'].get('id'):
        oc.pop('from', None)  # a cast messenger set in the YAML wins over an old tuned outside name
    sc['curveball'].update(oc)
    sc['executive'].update(o.get('executive') or {})
    if o.get('hint'):
        sc['hint'] = o['hint']
    sc['checks'] = o['checks']
    for fl in sc['checks'].get('red_flags') or []:
        fl.setdefault('scope', 'all')
    sc['ship'] = make_ship(sc, o['ship'])
    sc['samples'] = o['samples']
    sc['quality'] = 'tuned'

# ------------------------------------------------------------------ validation of checks

def rx(src, txt):
    return bool(src) and re.search(src, txt or '', re.I) is not None

FLAG_NEG = re.compile(r"n't\b|\b(no|never|not|cannot|without|nothing|none|out of scope|later|blocked|waits?)\b", re.I)

def check_samples(sc):
    s, ck = sc['samples'], sc['checks']
    out = {}
    dt = design_text(s['design_strong'])
    dw = design_text(s['design_weak'])
    pl = s['plan']
    ptxt = '. '.join(list(pl['parts']) + [pl['slice'], pl['exit']])
    # Same text the game grades: must-haves and the second requirement look at everything the player wrote.
    prob = ' '.join(str(v) for v in s['problem_strong'].values())
    out['must_strong'] = sum(1 for m in ck['must_haves'] if rx(m['re'], prob + ' ' + ptxt + ' ' + dt))
    out['must_total'] = len(ck['must_haves'])
    out['must_weak'] = sum(1 for m in ck['must_haves'] if rx(m['re'], dw))
    def flagged(text, scope):
        # As in scoring.js: design sentences that negate the thing don't count; the plan counts Now parts, slice, exit.
        pos = ' \n'.join(x for x in re.split(r'(?<=[.!?;])\s+|\n+', text) if x.strip() and not FLAG_NEG.search(x)) if scope == 'design' else text
        hits = []
        for f in ck['red_flags']:
            if scope == 'plan' and f.get('scope') == 'design':
                continue
            if rx(f['re'], text if f.get('absent') else pos):
                hits.append(f['label'])
        return hits
    now_txt = '. '.join(x for x, st in zip(pl['parts'], pl['st']) if x.strip() and st == 'Now') + '. ' + pl['slice'] + '. ' + pl['exit']
    out['flags_strong'] = flagged(dt, 'design') + flagged(now_txt, 'plan')
    out['flags_weak'] = flagged(dw, 'design')
    out['inj_strong'] = rx(ck.get('injection_re'), dt)
    out['inj_weak'] = rx(ck.get('injection_re'), dw)
    out['safe_strong'] = rx(ck.get('safety_re'), dt)
    pt = s['problem_strong']['problem'] + ' ' + s['problem_strong']['metric']
    out['metric_good'] = rx(ck['metric_good_re'], s['problem_strong']['metric'] + ' ' + s['problem_strong']['problem'])
    out['metric_bad_strong'] = rx(ck['metric_bad_re'], pt)
    out['metric_bad_weak'] = rx(ck['metric_bad_re'], s['problem_weak']['problem'] + ' ' + s['problem_weak']['metric'])
    out['recovery'] = rx(sc['curveball'].get('recovery_re'), ptxt + ' ' + ' '.join(pl['st']))
    later = ' '.join([s['problem_strong']['problem'], s['problem_strong']['assume'], ptxt, dt, s['exec']])
    out['shifts'] = sum(1 for x in sc['shifts'] if rx(x.get('check_re'), later))
    out['shifts_total'] = len(sc['shifts'])
    out['exec_words'] = words(s['exec'])
    out['exec_answer'] = answers_exec(sc, s['exec'])
    weak_exec = 'We deploy an agentic LLM pipeline with RAG and evals over your API endpoints to automate everything.'
    out['exec_answer_weak'] = answers_exec(sc, weak_exec)[0]
    out.update(check_curves(sc))
    return out

def check_curves(sc):
    """Both curveballs: the strong answer recovers, tempting weak re-plans neither recover nor slip past the block."""
    s, out = sc['samples'], {'curve_problems': []}
    pl = s['plan']
    ptxt = '. '.join(list(pl['parts']) + [pl['slice'], pl['exit']]) + ' ' + ' '.join(pl['st'])
    cb = sc['curveball']
    weak1 = [w.get('plan', '') for w in cb.get('weak_recoveries') or []]
    now_txt = '. '.join(x for x, st in zip(pl['parts'], pl['st']) if x.strip() and st == 'Now') + '. ' + pl['slice']
    if cb.get('blocked_re') and rx(cb['blocked_re'], now_txt):
        out['curve_problems'].append('curveball: blocked_re matches the strong plan')
    for w in weak1:
        if cb.get('hand_res') and rx(cb['recovery_re'], w) and not rx(cb.get('blocked_re'), w):
            out['curve_problems'].append('curveball: recovery_re credits a weak recovery: ' + w[:60])
    out['blocked1_weak'] = sum(1 for w in weak1 if rx(cb.get('blocked_re'), w))
    c2 = sc.get('curveball2')
    out['c2'] = bool(c2)
    if not c2:
        return out
    dt = design_text(s['design_strong'])
    # Before the requirement, with the strong problem card and plan (the game grades recovery on all the player's text).
    base = ' '.join(str(v) for v in s['problem_strong'].values()) + ' ' + ptxt + ' ' + \
        design_text(s.get('design_strong_pre_c2') or s['design_strong'])
    dw = design_text(s['design_weak'])
    out['rec2_strong'] = rx(c2['recovery_re'], dt)
    out['rec2_base'] = rx(c2['recovery_re'], base)
    out['rec2_weak'] = rx(c2['recovery_re'], dw)
    out['blocked2_strong'] = rx(c2['blocked_re'], dt)
    weak2 = [w.get('plan', '') for w in c2.get('weak_recoveries') or []]
    out['blocked2_weak'] = sum(1 for w in weak2 if rx(c2['blocked_re'], w))
    if not out['rec2_strong']:
        out['curve_problems'].append('curveball_2: recovery_re misses the strong design')
    if out['rec2_base']:
        out['curve_problems'].append('curveball_2: recovery_re already matches the strong design before the new requirement (free credit)')
    if out['rec2_weak']:
        out['curve_problems'].append('curveball_2: recovery_re matches the weak design')
    if out['blocked2_strong']:
        out['curve_problems'].append('curveball_2: blocked_re matches the strong design')
    for w in weak2:
        if rx(c2['recovery_re'], w) and not rx(c2['blocked_re'], w):
            out['curve_problems'].append('curveball_2: recovery_re credits a weak recovery: ' + w[:60])
    return out

# ------------------------------------------------------------------ grounding terms (added Dec 17)
# A card is "grounded" when it uses words and numbers that belong to this engagement: names, numbers and terms from
# the scenario's brief, cast, facts, news, curveballs and answer key that few other scenarios use. A card that could
# be pasted into any engagement uses none of them, and the game caps that dimension (game/src/core/grounding.js).
# Mirrors gstem() and gnums() in game/src/core/text.js; tests/round/grading.test.mjs checks they agree.

G_SUFFIX = ['ations', 'ation', 'ments', 'ment', 'ings', 'ing', 'ions', 'ion', 'ers', 'ies', 'ied', 'able', 'ible', 'es',
            'ed', 'er', 'ly', 's']
# Words every engagement uses, whatever its industry: the FDE's own vocabulary is not evidence of listening.
G_GENERIC = set("""about after again against already also always among another answer answers anything approve approved
approves approval around asked automate automated automatic automation average backlog baseline because before being below
better between business case cases change changes check checks company confidence correct cost costs current
customer customers daily data decide decision decisions deterministic draft drafts during each early email emails error
errors every everything exact extract false first flow follow from full guardrail guardrails hand handle hours human
humans input inputs instead interval items judge kappa label labeled labels launch least less level live loop manual many
match measure median metric model models money monitor month monthly months more most never number numbers output
outputs pass passes past people percent person pilot plan point points privilege process queue rate read real record
records release report request requests require required review reviewed reviewer reviewers rule rules safe safety same
sample samples scope send shadow ship show slice slices small spot staff start step steps system target team test their
them there these they time today tool tools track true under until upload uploads using week weekly weeks when where
which while within without work workflow would write year yearly years adversarial injection stratified drift alarm
credential credentials separate access least-privilege only accuracy approves backstop ceiling agreement attack attacks
untrusted instructions hidden route routes routing classify classifies sort sorts triage summary summaries summarize
template templates field fields form forms document documents upload confirm confirms person people tokens token mid
large cached batch price sheet dominated dominate treat eval evals detail details control controls narrow""".split())
G_STOP = set("""that this with from into have will your they them their there then than what when where which while
would could should about each other only also just even been being were what more most such same very much many some
any every""".split())

def gstem(w):
    for s in G_SUFFIX:
        if w.endswith(s) and len(w) - len(s) >= 4:
            w = w[:-len(s)]
            break
    return w[:6]

G_GENERIC_STEMS = {gstem(w) for w in G_GENERIC}

def gwords(text):
    out = set()
    for w in re.findall(r"[a-z][a-z0-9]*", re.sub(r"[’']", '', str(text).lower())):
        if len(w) >= 4 and w not in G_STOP and gstem(w) not in G_GENERIC_STEMS:
            out.add(gstem(w))
    return out

def gnums(text):
    """Numbers as written: commas dropped, '48k' as 48000, '2.5%' as 2.5. Years, 0 and 1 are left out."""
    t = re.sub(r'(\d),(?=\d{3})', r'\1', str(text))
    out = set()
    for m in re.finditer(r'(\d+(?:\.\d+)?)\s*(k\b|thousand\b|m\b|million\b)?', t, re.I):
        v = float(m.group(1)) * (1 if not m.group(2) else 1e3 if m.group(2).lower()[0] in 'kt' else 1e6)
        if v < 2 or (1990 <= v <= 2040 and float(m.group(1)) == v):
            continue
        out.add(gnum_key(v))
    return out

def gnum_key(v):
    return str(int(v)) if v == int(v) else ('%.2f' % v).rstrip('0').rstrip('.')

def strings_of(o):
    if isinstance(o, str):
        yield o
    elif isinstance(o, dict):
        for v in o.values():
            yield from strings_of(v)
    elif isinstance(o, (list, tuple)):
        for v in o:
            yield from strings_of(v)
    elif isinstance(o, (int, float)) and not isinstance(o, bool):
        yield str(o)

def scenario_text(sc, for_numbers=False):
    """What the scenario is about. For numbers, leave out the cost model's token counts and the shared price sheet,
    which every scenario has, and keep only its estimate and notes."""
    b, ak = sc['brief'], dict(sc.get('answer_key') or {})
    parts = [b.get('company'), b.get('situation'), b.get('stated_ask'), *(b.get('public_numbers') or [])]
    parts += [c.get('name', '') + ' ' + c.get('role', '') for c in sc['cast']]
    for f in sc['facts']:
        parts += [f.get('text') or f.get('say'), f.get('short')]  # the record, not how the person put it
        if f.get('follow_up'):
            parts.append(f['follow_up'].get('text'))
    parts += [x.get('text') for x in sc.get('shifts') or []]
    parts += [sc['curveball'].get('text')]
    if sc.get('curveball2'):
        parts += [sc['curveball2'].get('text')]
    ex = sc.get('executive') or {}
    parts += [ex.get('name'), ex.get('role'), ex.get('opener')]
    for k in ('ship_question', 'playtest_notes'):
        ak.pop(k, None)
    ak['design'] = {k: v for k, v in (ak.get('design') or {}).items() if k not in ('shape_fit', 'shape_note')}  # marks for the shapes, not facts
    if for_numbers:
        c = ak.pop('cost', None) or {}
        e = c.get('estimate') or {}
        parts += [c.get('notes'), str(e.get('monthly_usd') or ''), str(e.get('yearly_usd') or '')]
    parts += list(strings_of(ak))
    return ' '.join(str(p) for p in parts if p)

def judge_nums(sc):
    """The judge card's numbers as a player would quote them (0.92 as 92, 0.025 as 2.5)."""
    jc = ((sc.get('answer_key') or {}).get('eval') or {}).get('judge_calibration') or {}
    out = set()
    for k, v in jc.items():
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            for x in ([v * 100, v] if v < 1 else [v]):
                x = round(x, 2)
                if x >= 2:
                    out.add(gnum_key(x))
    return out

# Everyday words and contractions the stemmer lets through. They belong to nobody's engagement.
NOT_OURS = set('''your yours yourse should would could onto into youll youre youve theyve theyre theyd theyll weve wed wouldn couldn shouldn
didnt doesnt dont isnt wasnt arent hadnt havent hasnt cant wont ever never still also just even only then than them they that this with
from where when what which while whose really almost plenty quite rather maybe perhap anyone someon everyo anythi someth everyt nothin
fine sure sound sounds took takes door meet nice lovely good better best thing things little enough again once twice'''.split())

def make_grounding(scs):
    """Per scenario, {terms: {stem: weight}, nums: {number: weight}}. Counted per 15 scenarios: a stem or number used by 1 scenario weighs 1,
    by 2 weighs 0.6, by 3 weighs 0.3; more than that is common vocabulary and isn't listed. Numbers recur more by
    chance (11 people here, 11 days there), so a number shared by 4 or 5 scenarios still weighs 0.2 or 0.1."""
    W = {1: 1.0, 2: 0.6, 3: 0.3}
    WN = {1: 1.0, 2: 0.6, 3: 0.3, 4: 0.2, 5: 0.1}
    vocab = {sc['id']: {w for w in gwords(scenario_text(sc)) if w not in NOT_OURS} for sc in scs}
    nums = {sc['id']: gnums(scenario_text(sc, True)) | judge_nums(sc) for sc in scs}
    dfw, dfn = {}, {}
    for v in vocab.values():
        for w in v:
            dfw[w] = dfw.get(w, 0) + 1
    for v in nums.values():
        for n in v:
            dfn[n] = dfn.get(n, 0) + 1
    # The cut-offs were tuned on 15 scenarios. With more scenarios a word shared by 3 of them is rarer than 3 of 15,
    # so count each document frequency as if the bank held 15 (exactly the old weights at 15 scenarios).
    scale = 15 / max(15, len(scs))
    eff = lambda df: max(1, round(df * scale))
    for sc in scs:
        # A word this customer's work turns on (ten or more times in its text) still says a little about it when a third
        # of the others use it too: "status" at the claims inbox, "refund" at the outdoor shop.
        seen = {}
        for w in re.findall(r"[a-z]+", re.sub(r"['\u2019]", '', scenario_text(sc).lower())):
            for g in gwords(w):
                seen[g] = seen.get(g, 0) + 1
        own = {w: 0.3 for w, k in seen.items() if k >= 10 and w in vocab[sc['id']] and eff(dfw[w]) not in W and dfw[w] <= len(scs) * 0.4}
        sc['ground'] = {'terms': {**own, **{w: W[eff(dfw[w])] for w in sorted(vocab[sc['id']]) if eff(dfw[w]) in W}},
                        'nums': {n: WN[eff(dfn[n])] for n in sorted(nums[sc['id']], key=float) if eff(dfn[n]) in WN}}

# ------------------------------------------------------------------ main

# The hands-on steps' content (scenarios/steps/<id>.yaml): copied as is, less the example wordings only the test reads.
def steps_of(sid):
    p = os.path.join(SCN_DIR, 'steps', sid + '.yaml')
    if not os.path.exists(p):
        return None
    drop = lambda v: {k: drop(x) for k, x in v.items() if k not in ('good', 'bad', 'id_')} if isinstance(v, dict) else [drop(x) for x in v] if isinstance(v, list) else v
    y = drop(yaml.safe_load(open(p)))
    for e in y['board']['edges']:  # YAML reads a bare yes or no as true or false
        if isinstance(e.get('l'), bool):
            e['l'] = 'yes' if e['l'] else 'no'
    y.pop('id', None)
    return y


def main():
    args = sys.argv[1:]
    if '--make-overrides' in args:
        make_overrides()
        return
    idx = json.load(open(INDEX))
    paths = sorted(p for p in glob.glob(os.path.join(SCN_DIR, '*.yaml')) if not p.endswith('index.yaml'))
    ys = [yaml.safe_load(open(p)) for p in paths]
    scs = [build_base(Y, idx) for Y in ys]
    all_items = [it for sc in scs for it in items_of(sc)]
    df = df_table(all_items)
    all_cases, summary = {}, {}
    for sc, Y in zip(scs, ys):
        ovp = os.path.join(OVR, sc['id'] + '.json')
        if sc['id'] in TUNED and os.path.exists(ovp):
            apply_overrides(sc, json.load(open(ovp)))
        else:
            select_kw(sc, df)
            sc['samples'] = make_samples(sc)
            sc['checks'] = make_checks(sc, sc['samples'])
            make_curve_res(sc)
            make_shift_res(sc)
            sc['ship'] = make_ship(sc)
        gl = build_go_live(Y['hidden'].get('go_live'), sc)
        if gl:
            sc['go_live'] = gl
        add_own_words(sc)
        add_eval_rigor(sc['samples']['design_strong'])
        if sc.get('speed') and 'Speed:' not in (sc['samples']['design_strong'].get('cost') or ''):
            ds = sc['samples']['design_strong']
            ds['cost'] = ((ds.get('cost') or '') + ' Speed: ' + sc['speed']['target']).strip()
        if sc.get('curveball2'):
            ds = sc['samples']['design_strong']
            sc['samples']['design_strong_pre_c2'] = dict(ds)
            ds['flow'] = (ds.get('flow') or '') + ' After the new requirement: ' + sc['curveball2']['good_recovery']
        heldout = None
        if sc['quality'] == 'auto':
            import copy
            sc2 = copy.deepcopy(sc)
            select_kw(sc2, df, heldout=True)
            hc = [c for c in make_cases(sc2) if c['src'] in ('sample', 'ideal_path')]
            hr = run_cases(sc2, hc)
            heldout = [sum(ok for _, _, ok in hr), len(hr)]
        cases = make_cases(sc)
        res = run_cases(sc, cases)
        all_cases[sc['id']] = cases
        by = {}
        for c, got, ok in res:
            b = by.setdefault(c['src'], [0, 0])
            b[0] += ok
            b[1] += 1
        tot = sum(ok for _, _, ok in res)
        sm = check_samples(sc)
        summary[sc['id']] = {'quality': sc['quality'], 'pass': tot, 'cases': len(res),
                             'rate': round(100 * tot / max(1, len(res))), 'by': by, 'samples': sm, 'heldout': heldout,
                             'fails': [(c['who'], c['q'], c['want'], list(got)) for c, got, ok in res if not ok]}
        sc['validation'] = {'pass_rate': summary[sc['id']]['rate'], 'cases': len(res), 'heldout': heldout}
    check_ship_shared(scs)
    make_grounding(scs)
    for sc in scs:
        sc['steps'] = steps_of(sc['id'])
    # report
    print(f"{'scenario':16} {'qual':5} {'pass':>9}  sample trig  part  fu   herr  gen  ideal | must  flags(s/w) inj safe met rec shifts xw")
    for sc in scs:
        s = summary[sc['id']]
        b = s['by']
        f = lambda k: (f"{b[k][0]}/{b[k][1]}" if k in b else '-')
        m = s['samples']
        print(f"{sc['id']:16} {s['quality']:5} {s['pass']:>3}/{s['cases']:<3}{s['rate']:>3}%  {f('sample'):6} {f('trigger'):6}"
              f"{f('partial'):5} {f('follow_up'):4} {f('herring'):5} {f('generic'):5}{f('ideal_path'):5} | "
              f"{m['must_strong']}/{m['must_total']}  {len(m['flags_strong'])}/{len(m['flags_weak'])}     "
              f"{int(m['inj_strong'])}{int(m['inj_weak'])}  {int(m['safe_strong'])}    {int(m['metric_good'])}{int(m['metric_bad_strong'])}{int(m['metric_bad_weak'])} "
              f"{int(m['recovery'])}   {m['shifts']}/{m['shifts_total']}   {m['exec_words']}"
              + (f"  heldout {s['heldout'][0]}/{s['heldout'][1]}" if s['heldout'] else ''))
    if '-v' in args:
        for sc in scs:
            for fl in summary[sc['id']]['fails']:
                print('  FAIL', sc['id'], fl)
            m = summary[sc['id']]['samples']
            if m.get('c2'):
                print(f"  C2 {sc['id']} recovery strong/base/weak {int(m['rec2_strong'])}{int(m['rec2_base'])}{int(m['rec2_weak'])}"
                      f"  blocked strong {int(m['blocked2_strong'])} weak-recoveries blocked {m['blocked2_weak']}/{len(sc['curveball2']['weak_recoveries'])}"
                      f"  | curveball 1 weak-recoveries blocked {m['blocked1_weak']}/{len(sc['curveball'].get('weak_recoveries') or [])}")
            for pr in summary[sc['id']]['samples']['curve_problems']:
                print('  CURVE', sc['id'], pr)
            if summary[sc['id']]['samples']['flags_strong']:
                print('  STRONG FLAG', sc['id'], summary[sc['id']]['samples']['flags_strong'])
    for sc in scs:
        m = summary[sc['id']]['samples']
        got, of = m['exec_answer']
        if of and got < of:
            print('  EXEC', sc['id'], f'answer_kw: strong explanation matches {got}/{of}')
        if m['exec_answer_weak']:
            print('  EXEC', sc['id'], 'answer_kw matches the weak explanation')
    probs = [(k, p) for k, v in summary.items() for p in v['samples']['curve_problems']]
    if probs and '-v' not in args:
        for k, p in probs:
            print('  CURVE', k, p)
    total = sum(s['pass'] for s in summary.values()), sum(s['cases'] for s in summary.values())
    print(f"overall {total[0]}/{total[1]} = {round(100 * total[0] / total[1])}%")
    if '--check' in args:
        return
    out = {'version': 2, 'compiled_by': 'tools/compile_scenarios.py', 'scenarios': scs}
    json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    os.makedirs(os.path.dirname(CASES), exist_ok=True)
    json.dump({'cases': all_cases, 'summary': {k: {kk: v[kk] for kk in ('quality', 'pass', 'cases', 'rate', 'by', 'heldout')}
                                                for k, v in summary.items()}},
              open(CASES, 'w'), indent=1, ensure_ascii=False)
    print('wrote', OUT, os.path.getsize(OUT), 'bytes;', CASES)

if __name__ == '__main__':
    main()
