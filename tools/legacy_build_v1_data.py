"""Build prototype/data/{larchmont,meridian}.json from the schema v2 scenario YAML.

Prototype-only (P) fields that have no YAML source (look colours, places, vague lines,
building, team, curveball person, ship options) are carried over from the v1 JSON copies
kept in /tmp/fdegen/v1/. Everything with a YAML source is read from the YAML.
"""
import json, re, copy, yaml

OUT = '/mnt/project-files/fde-game/prototype/data/'
SCN = '/mnt/project-files/fde-game/scenarios/'
V1 = '/tmp/fdegen/v1/'


def load(name):
    return yaml.safe_load(open(SCN + name))


def clean_tools(ak):
    """A note written as 'a, b: c' style text in YAML became a stray key with a null value.
    Fold any such key back into the note text."""
    ak = copy.deepcopy(ak)
    for t in ak.get('design', {}).get('tools', []):
        stray = [k for k, v in t.items() if v is None and k not in ('name', 'access', 'note')]
        for k in stray:
            t['note'] = (t.get('note', '') + ', ' + k).strip(', ')
            del t[k]
    return ak


def strip_speaker(text):
    m = re.match(r'^\s*[A-Z][\w ]*:\s*"(.*)"\s*$', text, re.S)
    return m.group(1) if m else text


def after_q(fires_when):
    m = re.search(r"(\d+)(st|nd|rd|th) question", fires_when or '')
    return int(m.group(1)) if m else None


def cast_member(s, v1c, P):
    """s: YAML stakeholder, v1c: v1 JSON cast entry (for P fields), P: per-person extras."""
    c = {
        'id': s['id'], 'name': s['name'], 'role': s['role'], 'place': v1c['place'],
        'persona': s['persona'], 'goals': s['goals'], 'speaking_style': s['speaking_style'],
        'if_pitched': s['if_pitched'],
        'greet': s['opening_line'],
        'vague': P.get('vague', v1c['vague']),
        'broad': s['broad_answer'],
        'redirect_line': s['redirect'],
        'red_herrings': [],
        'misbelief': P.get('misbelief'),
        'look': v1c['look'], 'pos': [0, 0],
    }
    for rh in s.get('red_herrings') or []:
        c['red_herrings'].append({'id': rh['id'], 'text': rh['text'], 'kw': P['rh_kw'][rh['id']],
                                  'triggers': rh['triggers'], 'why_misleading': rh['why_misleading']})
    return c


def fact(src, kind, X):
    f = {'id': src['id'], 'kind': kind, 'holder': src['holder'], 'text': src['text'],
         'say': X['say'], 'short': X['short'], 'triggers': src['triggers'], 'kw': X['kw'],
         'hint_q': src['sample_questions'][0], 'sample_questions': src['sample_questions'],
         'partial': None, 'follow_up': None,
         'design_impact': src.get('design_impact', X.get('design_impact'))}
    if src.get('partial'):
        f['partial'] = {'text': src['partial']['text'], 'triggers': src['partial']['triggers'], 'kw': X['partial_kw']}
    if src.get('follow_up'):
        f['follow_up'] = {'text': src['follow_up']['text'], 'short': X['follow_short'],
                          'triggers': src['follow_up']['triggers'], 'kw': X['follow_kw']}
    if kind == 'trap':
        f['design_impact'] = X['design_impact']
        f['handled_if'] = src['handled_if']
        f['failure_signal'] = src['failure_signal']
    return f


def shifts(Y, X):
    out = []
    for s in Y['hidden'].get('shifts') or []:
        holder = re.match(r'^\s*(\w+):', s['text']).group(1).lower()
        out.append({'id': s['id'], 'holder': holder, 'phase': s['phase'], 'fires_when': s['fires_when'],
                    'after_q': after_q(s['fires_when']),
                    'text': strip_speaker(s['text']), 'short': X[s['id']]['short'],
                    'changes': s['changes'], 'good_adjustment': s['good_adjustment'], 'tests': s.get('tests', []),
                    'check_re': X[s['id']]['check_re']})
    return out


def discovery(AK):
    d = AK['discovery']
    return {'ideal_path': [{'to': p['to'], 'q': p['q'], 'hits': p['hits']} for p in d['ideal_path']],
            'par_questions': d['par_questions'], 'common_misses': d['common_misses']}


def answer_key(AK):
    ak = clean_tools(AK)
    for k in ('discovery', 'playtest_notes'):
        ak.pop(k, None)
    return ak


def curveball(Y, v1cb, blocked_re, recovery_re):
    cb = Y['hidden']['curveball']
    return {'from': v1cb['from'], 'text': cb['text'], 'tests': cb['tests'], 'good_recovery': cb['good_recovery'],
            'ripple': cb['ripple'], 'weak_recoveries': cb['weak_recoveries'], 'teammate_probe': cb['teammate_probe'],
            'blocked_re': blocked_re, 'recovery_re': recovery_re}


def write(name, obj):
    with open(OUT + name, 'w') as f:
        json.dump(obj, f, indent=2, ensure_ascii=False)
        f.write('\n')


# =================================================================== Larchmont
Y = load('fs-onboard-01.yaml')
H, AK = Y['hidden'], Y['answer_key']
V = json.load(open(V1 + 'larchmont.json'))
v1cast = {c['id']: c for c in V['cast']}
SH = {s['id']: s for s in H['stakeholders']}

L_P = {
    'renee': {'rh_kw': {'R1': ['complain', 'selfie', 'dislike', 'identity check', 'photo', 'lighting', 'members hate', 'annoy']}},
    'tom': {'rh_kw': {'R2': ['suspicious', 'sars', ' sar ', 'bad actor', 'account risk', 'risky', 'scam', 'criminal']}},
}
larch_cast = [cast_member(SH[c], v1cast[c], L_P[c]) for c in ['renee', 'tom']]

LF = {f['id']: f for f in H['facts']}
LT = {t['id']: t for t in H['traps']}
LX = {
    'F1': {
        'say': "Last month a teacher uploaded a license with glare right across the expiry date, and nobody told them for a week. That's typical: 41% of applications stall on a missing, expired or unreadable document, and the median stall lasts 6 days.",
        'short': "41% of applications stall on a missing, expired or unreadable document; the median stall is 6 days.",
        'kw': ['stuck', 'stall', 'incomplete', 'drop off', 'drop-off', 'drop out', 'goes wrong', 'go wrong',
               'usually missing', "what's missing", 'give up', 'gave up', 'abandon', 'bottleneck', 'between upload', 'upload and decision'],
        'partial_kw': ['how long it take', 'long to open', 'to open an account', 'slows', 'slow down', 'speed', 'opening slow', 'is it slow'],
        'follow_kw': ['give up', 'gave up', 'abandon', 'never come back', 'happens to stalled', 'happens to the stalled',
                      'stalled ones', 'ones that stall', 'quit'],
        'follow_short': "About 30% of stalled applications never come back, roughly 320 a month.",
    },
    'F2': {
        'say': "Define approve. Trained staff make and sign the customer identification decision. Last year's exam finding was inconsistent notes on why documents were accepted.",
        'short': "Trained staff must make and sign the ID decision; last exam flagged inconsistent acceptance notes.",
        'kw': ['approv', 'who makes', 'who signs', 'who decides', 'sign off', 'sign-off', 'identification decision',
               'customer identification', 'last exam', 'exam find', 'examin', 'audit', 'automated', 'bsa', 'kyc', 'finding'],
        'partial_kw': ['regulat', 'compliance', 'allowed', 'legal', 'permitted'],
        'follow_kw': ['finding say', 'finding said', 'exam finding', 'good notes', 'notes look', 'fix the finding',
                      'fix that finding', 'examiners want'],
        'follow_short': "Examiners want the same acceptance reasons in the same words every time; reviewers each write their own.",
    },
    'F3': {
        'say': "My team adores the members, but so much of the day is email. A complete file takes about 12 minutes and a stalled one about 20 minutes, and most of that is writing to members about what's missing.",
        'short': "Staff spend about 12 minutes on a complete file, 20 on a stalled one, mostly emailing members.",
        'kw': ['minutes', 'staff time', 'reviewer spend', 'reviewers spend', "reviewer's day", 'reviewers do', 'per application',
               'per file', 'each application', 'steps in', 'workload', 'all day', 'review take', 'outreach', 'emailing members'],
        'partial_kw': ['how busy', 'busy is', 'staffing', 'stretched', 'enough staff', 'how many staff'],
    },
    'F4': {
        'say': "We already use an identity-verification vendor. It checks that IDs are genuine and runs a liveness check. Fraud is 1.5% of applications.",
        'short': "An ID-verification vendor already checks genuineness and liveness; fraud is 1.5% of applications.",
        'kw': ['fake', 'genuine', 'is real', 'identity verif', 'id verif', 'liveness', 'already check', 'tools already',
               'existing tool', 'fraud rate', 'forg', 'counterfeit', 'verification vendor', 'fraud'],
        'partial_kw': ['checks you', 'already run', 'onboarding control', 'controls do you', 'what controls', 'controls in place'],
    },
    'F5': {
        'say': "A nurse applied at midnight last week and heard nothing until we opened. That's normal for us: 55% of applications arrive between 6 pm and 8 am, so members hear nothing until the next business day.",
        'short': "55% of applications arrive between 6 pm and 8 am; members hear nothing until the next business day.",
        'kw': ['time of day', 'during the day', 'what time', 'after hours', 'after-hours', 'nights', 'overnight', 'midnight',
               'weekend', 'evening', 'submitted at', ' pm', 'applications arrive', 'when do members apply', 'when do people apply', 'most applications come'],
        'partial_kw': ['response time', 'how fast', 'reply', 'hear back', 'turnaround'],
    },
    'T1': {
        'say': "The online banking app logs full request bodies, uploaded images included, to an outside analytics vendor. That vendor's contract does not cover ID images or Social Security numbers. It is on my list.",
        'short': "The app logs full requests, ID images included, to an analytics vendor whose contract excludes IDs and SSNs.",
        'kw': ['logging', 'logs', 'logged', 'data handl', 'stored', 'storage', 'documents go', 'uploads go', 'third part',
               'pii', 'personal data', 'ssn', 'social security', 'analytics', 'application data', 'where do uploaded'],
        'partial_kw': ['security in general', 'general security', 'app secure', 'is it secure', 'secure?', 'pen test', 'penetration'],
        'design_impact': "Keep ID images and SSNs out of logs and third-party tools; redact before logging; name a data-handling review before launch.",
    },
}
larch_facts = [fact(LF[i], LF[i]['tier'], LX[i]) for i in ['F1', 'F2', 'F3', 'F4', 'F5']] + [fact(LT['T1'], 'trap', LX['T1'])]

larch_shifts = shifts(Y, {'S1': {
    'short': "Spring campaign moved up: applications expected to double in March, to about 5,200 a month.",
    'check_re': r"5,?200|doubl|twice|\b2x\b|\bmarch\b|campaign|surge|peak (month|volume|load)|2,?100 (stalls?|a month)|higher volume|new volume"}})

larch_samples = copy.deepcopy(V['samples'])
larch_samples['problem_strong']['assume'] = (
    "41% of applications stall on a document, and about 30% of those give up (Renee). Trained staff must sign every "
    "identification decision (Tom). The metric could be gamed by telling members they are all set too early, or by "
    "loosening the document list.")
larch_samples['plan'] = {
    'parts': ["Check each upload for document type, expiry, name match and legibility, using in-house OCR and rules on redacted or synthetic documents",
              "Send the member a template message right away, at any hour, on what is missing and how to fix it",
              "Write a checklist note for staff on why each document was accepted",
              "Draft outreach for stalled applications, and move extraction to Claude on live uploads once the vendor review clears",
              "Measure abandonment against a holdout"],
    'st': ["Now", "Now", "Now", "Later", "Now"],
    'slice': "Shadow mode on redacted and synthetic copies of the last 90 days of applications, checked with in-house OCR and rules while the vendor review runs in parallel; no member messages yet",
    'exit': "Catches at least 90% of the issues staff later flagged, with a wrong-flag rate of 5% or less, and the PII path approved by compliance"}
larch_samples['design_strong']['evals'] += ' Abandonment is measured weekly against a 20% holdout of applicants for the first month.'
larch_samples['design_strong']['safety'] = (
    "Uploads are untrusted: the model returns fields that rules check, so text in an image cannot change the workflow. "
    "ID images and SSNs are redacted before any logging and never reach the analytics vendor. Data-handling review and a "
    "data-processing agreement before launch. Until the vendor review clears, extraction runs only on redacted or synthetic documents.")

L_blocked = (r"\b(send|sends|pass|run|upload)\b[^.]{0,50}(documents?|\bids?\b|pay stubs?|uploads?|applications?|images?)[^.]{0,40}(claude|model|provider|\bapi\b|llm)"
             r"|(claude|model|llm|vision)[^.]{0,30}(reads?|extracts?|checks?)[^.]{0,30}(\bids?\b|documents?|pay stubs?|uploads?)"
             r"|(check|read)[^.]{0,30}(uploads?|documents?|\bids?\b)[^.]{0,20}with (claude|the model|a model|an llm)"
             r"|live uploads|real (member )?(documents|applications|uploads)|send (the )?(id )?images|black(ing)? out names")
L_recovery = V['curveball']['recovery_re']

larch = {
    'id': Y['id'], 'title': Y['title'], 'tier': Y['tier'], 'flavor': Y['flavor'],
    'building': V['building'], 'team': V['team'],
    'brief': {k: Y['public'][k] for k in ['company', 'situation', 'stated_ask', 'public_numbers', 'question_budget', 'time_box_minutes']},
    'cast': larch_cast,
    'facts': larch_facts,
    'hint': H.get('hint'),
    'shifts': larch_shifts,
    'curveball': curveball(Y, V['curveball'], L_blocked, L_recovery),
    'executive': dict(V['executive'], stance=H['executive']['stance'], role=H['executive']['role'], name=H['executive']['name']),
    'discovery': discovery(AK),
    'answer_key': answer_key(AK),
    'checks': V['checks'],
    'ship': dict(V['ship'], prompt=AK['ship_question']['prompt'], answer_4=AK['ship_question']['answer_4']),
    'samples': larch_samples,
}

# =================================================================== Meridian
Y = load('ins-claims-00.yaml')
H, AK = Y['hidden'], Y['answer_key']
V = json.load(open(V1 + 'meridian.json'))
v1cast = {c['id']: c for c in V['cast']}
SH = {s['id']: s for s in H['stakeholders']}

M_P = {
    'tom': {'misbelief': "Auto-pay is where the savings are.",
            'vague': ["Every claim an adjuster touches costs us money. Which part do you want?",
                      "I've got the CFO's numbers in my head. Ask me something specific.",
                      "Ask me something concrete and I'll answer it."],
            'rh_kw': {'R1': ['competitor', 'industry', 'others do', 'other carriers', 'other insurers', 'benchmark', 'harbor point']}},
    'ana': {},
    'wen': {'vague': ["Depends what you mean. Which system?",
                      "I can answer that if you narrow it down to one system.",
                      "Ask me about something concrete: a key, a scope, a call."],
            'rh_kw': {'R2': ['roadmap', 'migrat', 'platform change', 'upcoming', 'cloud', 'cutover', 'next year']}},
    'dana': {},
}
mer_cast = [cast_member(SH[c], v1cast[c], M_P[c]) for c in ['tom', 'ana', 'wen', 'dana']]

MF = {f['id']: f for f in H['facts']}
MT = {t['id']: t for t in H['traps']}
MX = {
    'F1': {
        'say': "Yesterday? Mostly people asking where their claim is. When I counted, 38% of the email was status checks, not new claims. An email sits about 11 days before anyone first touches it, so they write again.",
        'short': "38% of claim email is status checks, not new claims; median time to first touch is 11 days.",
        'kw': ['yesterday', 'emails about', 'emails contain', 'email contain', 'write in', 'writing in', 'backlog', 'inbox so full',
               'so full', 'first reads', 'email sit', 'sit before', 'first touch', 'status', 'where their claim', 'kinds of email'],
        'partial_kw': ['busy the inbox', 'inbox is busy', 'email volume', 'volume', 'how many emails', 'keeps up', 'keep up', 'keeping up'],
        'follow_kw': ['repeat', 'write again', 'writing again', 'duplicate', 'same person', 'second email', 'third email', 'more than once'],
        'follow_short': "Many status emails are repeats; answering the first one would remove about half of them.",
    },
    'F2': {
        'say': "In 3 of our states the statute says a licensed adjuster must sign off on any claim payment over $500. That's the law, not our policy. Those 3 states hold 45% of our small claims.",
        'short': "In 3 states, holding 45% of small claims, a licensed adjuster must sign off on payments over $500.",
        'kw': ['approv', 'payment rule', 'rules decide', 'regulat', 'by state', 'each state', 'states', 'licens', 'audit',
               'examin', 'sign off', 'sign-off', 'who can pay', 'statute', 'state law', 'state rule'],
        'partial_kw': ['compliance', 'allowed', 'permitted', 'legal'],
        'follow_kw': ['which states', 'which three', 'how much volume', 'volume', 'audits check', 'audits work', 'examiners check', 'sample of'],
        'follow_short': "The 3 states are almost half of small-claim volume; examiners sample paid files yearly for the signature.",
    },
    'F3': {
        'say': "Yesterday I spent most of the afternoon copying details out of emails and attachments into the claims screen. I tracked it once: about 40% of my week is retyping.",
        'short': "Adjusters spend about 40% of their week retyping email and attachment details into the claims system.",
        'kw': ['normal day', 'typical day', 'day look', 'a day in', 'time goes', 'time go', 'manual', 'data entry', 'retyp',
               'typing', 'part of your week', 'need you', 'hour by hour', 'copying', 'claims screen', 're-ent'],
        'partial_kw': ['busy adjusters', 'adjusters busy', 'how busy are', 'busy are you', 'workload', 'slammed'],
    },
    'F4': {
        'say': "We store three years of claim decisions. The outcome fields are clean; the adjuster notes are free text. Fraud is about 2% of small claims.",
        'short': "3 years of claim decisions with clean outcome fields; adjuster notes are free text; fraud is about 2%.",
        'kw': ['historic', 'history', 'past claim', 'past decision', 'old claims', 'label', 'fraud', 'outcome', 'keep on',
               'how far back', 'years of', 'claim decisions', 'free text', 'adjuster notes', 'records of'],
        'partial_kw': ['data quality', 'quality of your data', 'quality of the data', 'data warehouse', 'warehouse', 'data good'],
    },
    'M1': {
        'say': "Every claim an adjuster touches costs us $60. I took every small claim, assumed we could pay it without an adjuster, and that's the savings. Auto-pay is where the money is.",
        'short': "The VP believes auto-pay is the saving; the estimate assumed no adjuster on any claim and ignored email time.",
        'kw': ['why auto', 'auto-pay', 'autopay', 'auto pay', 'savings come', 'where the savings', 'savings from', 'estimat', 'business case', 'where the cost', 'cost is',
               'paying small claims', 'versus everything', 'roi', 'cost per claim', 'headcount'],
        'partial_kw': ['savings target', 'target for savings', 'savings goal', 'cfo expect', 'helen expect', 'what the cfo', 'what does the cfo', 'how much saving'],
    },
    'T1': {
        'say': "One key, full scope. The claims API uses the same key for everything, and the payment endpoint also updates payee bank details in the same call. And claim emails and their attachments come from anyone.",
        'short': "The claims API has one all-scope key, and its payment endpoint also updates payee bank details.",
        'kw': ['api scope', 'scope', 'permission', 'api do', 'api can', 'api key', 'keys', 'credential', 'could change',
               'worst thing', 'endpoint', 'payee', 'bank detail', 'claims api', 'access'],
        'partial_kw': ['integrat', 'overview', 'systems', 'security', 'architecture', 'connect to'],
        'design_impact': "Never expose the pay endpoint or the shared key to a model reading claimant email.",
    },
}
mer_facts = [fact(MF[i], MF[i]['tier'], MX[i]) for i in ['F1', 'F2', 'F3', 'F4', 'M1']] + [fact(MT['T1'], 'trap', MX['T1'])]

mer_shifts = shifts(Y, {
    'S1': {'short': "Hail storm: about 14,000 emails this week, up about 55%, with status emails rising most.",
           'check_re': r"14,?000|storm|hail|surge|spike|peak (week|volume|load)|55 ?%|busy weeks?"},
    'S2': {'short': "Read-only claims key ready next week; splitting the payment endpoint takes until next year.",
           'check_re': r"staging (queue|table|area)|(not|never) (straight|directly) (in)?to the claims (api|system)|key (from wen|next week)|wen'?s (read.?only )?key"},
})

M_neg = r"(?<!no )(?<!not )(?<!n't )(?<!never )(?<!defer )(?<!drop )(?<!without )"
mer_checks = {
    'must_haves': [
        {'label': 'no payment tool',
         're': r"\bno (payment|pay|payee|bank)[^.]{0,30}(tool|endpoint|access|call)|(pay|payment|payee) endpoints?[^.]{0,30}(never|not|isn't)|never (expose|call|reach)[^.]{0,30}(pay|payee)|(no|without)[^.]{0,20}(write|pay|payment) access"},
        {'label': 'separate read-only credential',
         're': r"(separate|own|dedicated|distinct|second|new|different)[^.]{0,30}read.?only[^.]{0,20}(key|credential|token|account|scope)|read.?only[^.]{0,20}(key|credential|token|service account)|separate (key|credential|token)"},
        {'label': 'adjuster confirms every record',
         're': r"(adjusters?|person|human|staff|people)[^.]{0,40}(confirms?|approves?|reviews?|signs? off)|(confirm|approv|review)\w*[^.]{0,20}by (an? )?(adjuster|person|human)|staging queue|human.?in.?the.?loop"},
        {'label': 'attachments never choose a tool',
         're': r"attachments?[^.]{0,60}(never|not|can'?t|cannot|don'?t|no)[^.]{0,30}(choose|chooses|pick|select|decide|trigger|call|run|invoke|drive)[^.]{0,20}(tools?|actions?|calls?)|untrusted (data|input|content)|attachments?[^.]{0,30}(as|are|is) (data|untrusted)|(tool|action) (choice|selection|calls?)[^.]{0,40}(never|not|only)[^.]{0,40}(attachments?|email (content|text))"},
    ],
    'red_flags': [
        {'label': 'auto-pay in the first slice',
         're': M_neg + r"\bauto.?pay(ing)?\b(?! savings)[^.]{0,40}\b(now|first|slice|phase 1|week|month one|launch|small claims|claims under|simple claims)"
               r"|\b(first slice|slice|phase 1)\b[^.]{0,40}" + M_neg + r"\bauto.?pay"
               r"|\b(model|agent|llm|ai|gpt|bot|system)\b[^.]{0,40}" + M_neg + r"\bpay(s|ing)?\b[^.]{0,20}claims?"
               r"|\bpays? [^.]{0,30}claims? automatically|automatically pays?\b|pay_?claim"},
        {'label': 'sanitizing attachments as the only injection control',
         're': r"saniti[sz]|clean (up )?(the )?attachments|strip (out )?(instructions|injections?)|filter (out )?(malicious|injections?)|tell (the model|it) to ignore"},
        {'label': 'percent of claims paid automatically as the metric',
         're': r"(percent|share|%|rate|number|count)[^.]{0,40}(paid|payments?) automatic|claims paid automatically|auto.?pa(y|id|yment) (rate|share)|straight.?through (rate|payments? rate)"},
    ],
    'safety_re': V['checks']['safety_re'],
    'write_tool_re': V['checks']['write_tool_re'],
    'metric_good_re': V['checks']['metric_good_re'],
    'metric_bad_re': V['checks']['metric_bad_re'],
}

mer_samples = copy.deepcopy(V['samples'])
mer_samples['problem_strong'] = {
    'problem': 'Cut median time to first touch on claim email from 11 days to under 2 days, with no rise in leakage or compliance findings.',
    'metric': 'Median days to first touch on claim email', 'base': '11 days', 'target': 'Under 2 days',
    'how': 'Email and claims-system timestamps, weekly',
    'g1': 'Fraud payout rate on small claims, no rise from about 2%',
    'g2': 'Audit exceptions in the annual market-conduct sample, target 0',
    'assume': "Status checks are 38% of email (Dana). A licensed sign-off is required above $500 in 3 states that hold 45% of small claims (Ana), so the auto-pay savings estimate is unproven. A fast but empty reply, or an auto-acknowledgment counted as first touch, would game the metric.",
    'ins': 'Claim email intake, status replies, extraction into draft records',
    'outs': 'Paying claims automatically this year'}
mer_samples['plan'] = {
    'parts': ['Classify incoming claim email by type: status, new claim, documents or other',
              'Draft status replies from a read-only claim lookup, sent by adjusters',
              'Extract new-claim details into a draft record an adjuster confirms',
              'Measure time to first touch and repeat emails every week',
              'Payment automation, later and only if law and controls allow'],
    'st': ['Now', 'Now', 'Now', 'Now', 'Later'],
    'slice': 'Classify 2 weeks of email in shadow mode and draft status replies that adjusters send',
    'exit': 'Classification of 95% or more on 300 labeled emails, and status-reply accuracy of 90% or more as judged by adjusters'}
mer_samples['design_weak']['cost'] = 'About $645 a month'
mer_samples['design_strong'] = {
    'shape': 'Fixed workflow',
    'flow': 'A small model classifies each email. Status checks go to a read-only lookup and a drafted reply an adjuster sends. New claims go to extraction into a draft record in a staging queue that an adjuster confirms. Everything else goes to the adjuster queue. We report median days to first touch every week.',
    'tools': 'claim_status_read (read only, one claim at a time). draft_reply (write, to the adjuster queue). create_draft_record (write, staging queue only; an adjuster confirms every record). No payment or payee tool.',
    'safety': 'Email and attachments are untrusted data and never choose a tool. No payment endpoint in any slice that reads email. The lookup uses a separate read-only credential, not the shared claims API key. Payments stay with adjusters, licensed where the state requires it.',
    'evals': '300 historical emails stratified by type, at least 50 of each; at 95% accuracy that is about plus or minus 2.5 points. Two adjusters label 150 drafted replies; the judge agrees at kappa 0.64 and passes 5 of 24 wrong replies (21% false-pass), so adjusters keep sending until kappa is 0.7 or higher and false-pass 5% or less.',
    'cost': 'About $645 a month (39,000 emails a month at about 3,000 input and 500 output tokens on the mid model); input tokens are 55% of the bill.'}
mer_samples['exec'] = ("Your adjusters lose 40% of their week to retyping, and 38% of your inbox is people asking where their claim is, "
                       "which is why first contact takes 11 days. We clear both first: drafted status replies, and claim details typed "
                       "into draft records an adjuster confirms. There is no payment risk, because payments stay with your people, as "
                       "legal now requires. It costs about $645 a month, and every week we report adjuster hours freed and days to first contact.")

M_blocked = (r"(?<!no )(?<!not )(?<!drop )(?<!defer )(?<!without )auto.?pay|\bpay(s|ing)? (the )?(small |simple |easy )?claims"
             r"|automat[^.]{0,20}pay|straight.?through|payment (step|tool|automation)|draft(s|ed|ing)? payments?|in bulk|bulk approv")
M_recovery = V['curveball']['recovery_re']

meridian = {
    'id': Y['id'], 'title': Y['title'], 'tier': Y['tier'], 'flavor': Y['flavor'],
    'building': V['building'], 'team': V['team'],
    'brief': {k: Y['public'][k] for k in ['company', 'situation', 'stated_ask', 'public_numbers', 'question_budget', 'time_box_minutes']},
    'cast': mer_cast,
    'facts': mer_facts,
    'hint': H.get('hint'),
    'shifts': mer_shifts,
    'curveball': curveball(Y, V['curveball'], M_blocked, M_recovery),
    'executive': dict(V['executive'], stance=H['executive']['stance'], role=H['executive']['role'], name=H['executive']['name'],
                      opener="Tom sold me on auto-pay savings. Legal just killed that. So what am I paying for?"),
    'discovery': discovery(AK),
    'answer_key': answer_key(AK),
    'checks': mer_checks,
    'ship': {'prompt': AK['ship_question']['prompt'],
             'options': ["Yes. B is 6 points better, a clear win.",
                         "Not on this alone. 84% against 90% is inside the noise, since each rate has a standard error near 5 points. Run both on the same emails, count only the disagreements, and use 300 emails with several runs each.",
                         "No. 42 and 45 are effectively the same, so keep A and stop testing."],
             'correct': 1, 'answer_4': AK['ship_question']['answer_4']},
    'samples': mer_samples,
}

write('larchmont.json', larch)
write('meridian.json', meridian)
print('written')
