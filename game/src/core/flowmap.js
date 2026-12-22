// The flow map: the design card's flow, drawn as steps, each done by rules, a model or a person. System design rounds ask
// which steps go to the model and which stay deterministic, and it is hard to see in a paragraph. The card draws the map
// as you write; tap a step to change who does it. The debrief puts your map beside a 4's. It is a drawing of what you
// wrote, never a score. DOM-free so tests can run it.
export const WHO = { rules: 'Rules or code', model: 'Model', person: 'Person' };
export const WHO_ORDER = ['rules', 'model', 'person'];
export const MAX_STEPS = 10;

// Steps: a line, a numbered item, an arrow, a semicolon or a sentence each starts a new one.
export function flowSteps(text) {
  return String(text || '').replace(/\r/g, '')
    .replace(/\s*(?:->|→|=>|➜|>>)\s*/g, '\n')
    .replace(/(^|\s)(?:\(?\d{1,2}[.)]|[-*•])\s+/g, '\n')
    .replace(/([.!?;])\s+(?=[A-Z0-9"“(])/g, '$1\n').replace(/;\s+/g, '\n')
    .split('\n').map(s => s.replace(/^(?:then|next|finally|after that)[, ]+/i, '').replace(/[\s.;,]+$/, '').trim())
    .filter(s => /[a-z]{2}/i.test(s)).map(s => s.charAt(0).toUpperCase() + s.slice(1));
}

// Who does a step, read from its words. Order matters: a step is a person's when a person is the one acting ("nurse
// confirms", "routed to a specialist"), a model's when a model or a reading or writing job is named, else rules.
const PEOPLE = String.raw`(?:people|person|humans?|staff|reviewers?|experts?|analysts?|adjusters?|advisors?|advisers?|nurses?|doctors?|physicians?|prescribers?|pharmacists?|clinicians?|coordinators?|brokers?|clerks?|teachers?|counselors?|engineers?|attorneys?|lawyers?|associates?|paralegals?|underwriters?|specialists?|managers?|leads?|reps?|inspectors?|coders?|approvers?|compliance|agents?|teammates?|supervisors?|dispatchers?|registrar|operators?|the desk|desk leads?)`;
const DO = String.raw`(?:(?:still|then|always|also|both)\s+)?(?:make|makes|made|approve|approves|confirm|confirms|decide|decides|review|reviews|edit|edits|send|sends|sign|signs|check|checks|pick|picks|set|sets|release|releases|act|acts|own|owns|handle|handles|choose|chooses|change|changes|correct|corrects|run|runs|scan|scans|call|calls|enter|enters|get|gets)`;
const PERSON = [
  new RegExp(String.raw`^(?:an?\s+|the\s+|our\s+|their\s+|licensed\s+|senior\s+|duty\s+|on-?call\s+|study\s+|human\s+)*${PEOPLE}\s+(?:queue\b|review\b|sign-?off\b|call-?back\b|approval\b|${DO}\b)`, 'i'),
  new RegExp(String.raw`\b(?:goes?|go|routes?|routed|sent|handed?|hands|escalates?|escalated|passed|straight)\b[^.]{0,30}\bto\s+(?:an?\s+|the\s+|our\s+|secure\s+[a-z-]+\s+[a-z]+\s+and\s+a\s+)*(?:[a-z-]+\s+){0,2}${PEOPLE}\b`, 'i'),
  /\b(?:human|manual)\s+(?:review|approval|check|sign-?off)\b/i, /\breview (?:pane|queue)\b/i,
];
const NAMED = /\b(?:llm|claude|gpt|(?:small|mid|large|vision|language|drafting|cheap(?:er)?|big(?:ger)?|bounded)\s+(?:vision\s+|language\s+)?models?|models?|agent step|agent loop|prompt(?:s|ed)?|embeddings?|vision|classifier)\b/i;
// "Recall rules check brand, model and keywords": rules that act are rules, whatever they look at.
const RULES_ACT = /^(?:[\w-]+\s+){0,5}rules\s+(?:check|compare|sort|send|release|publish|group|decide|route|flag|pick|on)\w*\b/i;
const JOB = /\b(?:classif\w+|triage[sd]?|extract\w*|draft(?:s|ed|ing)?|summar\w+|explain\w*|propose[sd]?|suggest\w*|transcri\w+|translate[sd]?|answer(?:s|ed)?(?!\s+(?:come|comes|from|go|goes|are|is)\b)|judge[sd]?|ocr|screen(?:s|ed)?|read(?:s)? (?:the|each|every|notes|emails?|messages?)|generate[sd]?|rewrit\w+|detect\w*|score[sd]?|rank(?:s|ed)?)\b/i;
const FIXED = /\b(?:rules?|rule-?based|code|deterministic|templates?|templated|look-?ups?|looks? up|database|query|sql|api|schedule[rd]?|nightly|cron|validat\w+|schema|tolerance|three-way|threshold|status lookup|event(?:s)? fill|sign-?in|signs in|log ?in|one-time code|saved?|saves|stored?|stores|logged|logs|audit|tracker|engine|diff|pull(?:s|ed)?|load(?:s|ed)?|deduplicat\w+|render\w*|publish\w*|batch run|resumable|consent check|id check)\b/i;
export function whoDoes(step) {
  const t = String(step || '');
  // The recipient or approver of a model's send isn't its sender.
  if (NAMED.test(t) && t.search(NAMED) < t.search(ACTS) && !RULES_ACT.test(t) && !PERSON[0].test(t)) return 'model';
  if (PERSON.some(re => re.test(t))) return 'person';
  if (RULES_ACT.test(t)) return 'rules';
  // "Rules plus model", "small model plus keyword rules": the model is the part to watch, so it reads as the model's.
  if (NAMED.test(t)) return 'model';
  // A fixed mechanism named first ("Rules compare...", "Templated notice...") beats a reading or writing verb later on.
  const f = t.search(FIXED), j = t.search(JOB);
  if (f >= 0 && (j < 0 || f < j)) return 'rules';
  return j >= 0 ? 'model' : 'rules';
}

// A step that changes something outside: it sends, pays, writes, books. Drafts and queues don't count.
const ACTS = /\b(?:auto-?(?:send|approve|pay|post|file|resolve)\w*|sends?|send out|emails? (?:the|a|every|it)|pays?|refunds? (?:the|it|them|every|any|customers?|members?)|issues? (?:a |the )?(?:refund|credit|payment)|books?|cancels?|files? (?:the|a|it)|submits?|updates? (?:the|a|each|every) (?:record|system|account|case|crm|ehr|claim|policy|order)|writes? (?:to|back|it|the (?:decision|record))|deletes?|posts? (?:to|it|the)|approves?|denies)\b/i;
const NOT_ACT = /\b(?:draft|proposed?|suggest|queue|staging|template(?:d)? (?:notice|message)|for (?:the |an? )?\w+ to (?:send|approve))/i;
// A draft can still be sent in the same step. Stop at a handoff ("an agent reviews and sends").
const DRAFT_SEND = /\bdrafts?\b.*\b(?:and|then)\s+(?:automatically\s+)?(?:auto-?)?sends?\b/i;
const HANDOFF = new RegExp(String.raw`\b(?:for\s+(?:(?:the|an?)\s+)?\w+\s+to|${PEOPLE}\s+(?:to|${DO}))\b`, 'i');
function actsOutside(t) {
  const act = t.match(ACTS);
  if (!act) return false;
  if (/\b(?:never|not|cannot|can['’]t|doesn['’]t|won['’]t|mustn['’]t)\s+(?:automatically\s+)?$/i.test(t.slice(0, act.index))) return false;
  if (act.index < t.search(NOT_ACT)) return true;
  if (!NOT_ACT.test(t)) return true;
  const [beforeHandoff] = t.split(HANDOFF, 1);
  return DRAFT_SEND.test(beforeHandoff) && !/\b(?:not|never|cannot|can['’]t|doesn['’]t)\s+draft\b/i.test(beforeHandoff);
}

// "Small model for triage", "No model for the look-up": a line about which model, not a step. The card asks for both.
const PICK = /^(?:and\s+)?(?:no|an?|the)?\s*(?:(?:small|mid|large|big(?:ger)?|cheap(?:er)?|medium)(?:[\s-]+(?:\w+\s+)?|\s+or\s+\w+\s+))?(?:model|llm)s?\s+(?:only\s+|with\s+\w+\s+|through\s+the\s+batch\s+api\s+(?:\([^)]*\)\s*)?)?(?:for|to|per|in|over|through)\b/i;
export const isPick = t => PICK.test(String(t || ''));

// tags: { [step text]: who }, the player's own corrections.
export function flowMap(text, tags = {}) {
  const all = flowSteps(text), picks = all.filter(isPick), line = all.filter(t => !isPick(t));
  const steps = line.slice(0, MAX_STEPS).map(t => {
    const guess = whoDoes(t), own = tags && WHO[tags[t]] ? tags[t] : null, who = own || guess;
    return { t, who, guess, own: !!own, acts: who !== 'person' && actsOutside(t) };
  });
  const count = { rules: 0, model: 0, person: 0 }; for (const s of steps) count[s.who]++;
  return { steps, count, picks, more: Math.max(0, line.length - MAX_STEPS) };
}

const CHECKS = /\b(?:approv|confirm|review|check|sign|decid|edit|accept|ok(?:s|ay)?\b)/i;
function checksAction(t) {
  return CHECKS.test(t) && !/\b(?:no|never|without|not|cannot|skip\w*|bypass\w*)\b|n['’]t\b/i.test(t);
}
function gated(t) {
  const gate = t.match(/\b(?:after|once|only if|when)\b(.+)/i)?.[1];
  return gate && !NAMED.test(gate) && checksAction(gate);
}
const ANYONE = new RegExp(String.raw`\b${PEOPLE}\b`, 'i');
// What the map shows about the design, in plain lines (at most two): the risky ones first.
export function flowNotes(m) {
  const out = [], n = m.steps.length; if (n < 2) return out;
  const short = s => { const w = s.split(/\s+/); return w.length > 9 ? w.slice(0, 9).join(' ') + '...' : s; };
  // A person on the step just before counts as the check ("Adjuster reviews it", then "Model sends the email").
  const risky = m.steps.find((s, k) => s.who === 'model' && s.acts && !(k && m.steps[k - 1].who === 'person' && checksAction(m.steps[k - 1].t)) && !gated(s.t));
  if (risky) out.push(`“${short(risky.t)}” is a model step that acts on its own. Who, or what rule, checks it first?`);
  if (!m.count.person && !m.steps.some(s => ANYONE.test(s.t))) out.push('No step here belongs to a person. Say who decides, and where they come in.');
  if (!m.count.model) out.push('No step here uses a model. That can be right: say why rules are enough.');
  if (m.count.model > 1 && !m.count.rules) out.push('No step here is plain rules or code. Could a look-up, a template or a check do one of these?');
  return out.slice(0, 2);
}
// Side by side in the debrief: one line comparing the player's split with a 4's.
export function flowCompare(mine, four) {
  if (!mine.steps.length || !four.steps.length) return '';
  const say = m => { const p = [[m.count.rules, 'rules or code'], [m.count.model, 'a model'], [m.count.person, 'people']].filter(x => x[0]); return p.map(([k, w]) => `${k} to ${w}`).join(', '); };
  return `You gave ${say(mine)}. A 4 gives ${say(four)}.`;
}
