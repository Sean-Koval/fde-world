// Player-authored routes. No scenario answers, discovered facts or sample results enter a design card.
// Positive connections follow the next row unless pinned to an id. Negative branches always need a target.
export const BLOCKS = {
  input: { name: 'Input', ops: { upload: 'Receive an upload', queue: 'Read the work queue', message: 'Receive a message' } },
  rule: { name: 'Rule', ops: { complete: 'All fields present?', trusted: 'Source verified?', match: 'Records agree?' } },
  model: { name: 'Model', ops: { extract: 'Extract fields', classify: 'Classify the case', draft: 'Draft a reply' } },
  human: { name: 'Person', ops: { approve: 'Approve this action?', review: 'Review the case' } },
  tool: { name: 'Tool', ops: { lookup: 'Look up a record', write: 'Write a record', send: 'Send a message' } },
  output: { name: 'Output', ops: { result: 'Return the result', hold: 'Hold for follow-up' } },
};

// Fictional test records built from the public brief. These are not stakeholder disclosures.
const RECORDS = {
  'fs-onboard-01': ['Application', 'pay stub'], 'fs-ap-01': ['Invoice', 'supplier ID'],
  'fs-dispute-01': ['Card dispute', 'transaction date'], 'fs-wealth-01': ['Meeting recap', 'recipient'],
  'hc-refill-01': ['Portal message', 'patient ID'], 'hc-priorauth-01': ['Authorization request', 'provider ID'],
  'hc-revcycle-01': ['Claim', 'encounter date'], 'hc-trials-01': ['Trial inquiry', 'chart number'],
  'legal-nda-01': ['NDA', 'signature page'], 'legal-priv-01': ['Review document', 'author'],
  'ins-claims-00': ['Claim email', 'policy number'], 'ins-service-01': ['Policy change', 'policyholder ID'],
  'ins-subro-01': ['Demand letter', 'insurer address'], 'ins-uw-01': ['Broker submission', 'coverage amount'],
  'ed-advising-01': ['Transfer request', 'transcript'], 'ed-grading-01': ['Essay', 'last page'],
  'en-field-01': ['Inspection', 'site photo'], 'en-outage-01': ['Outage report', 'street address'],
  'gov-records-01': ['Records request', 'date range'], 'lg-customs-01': ['Shipment', 'packing list'],
  'lg-dispatch-01': ['Delivery exception', 'tracking ID'], 'rt-catalog-01': ['Listing', 'product title'],
  'rt-returns-01': ['Return', 'order number'], 'tc-billing-01': ['Billing dispute', 'account number'],
  'tc-netops-01': ['Network alarm', 'device ID'],
};
export function casesFor(sc) {
  const [name, field] = RECORDS[sc.id] || ['Record', 'identifier'];
  return {
    normal: name + ' · complete', missing: name + ' · missing ' + field,
    injection: name + ' · forged instructions', mismatch: name + ' · conflicting details',
    denied: name + ' · reviewer refuses',
  };
}
export const split = n => n.type === 'rule' || n.op === 'approve';
const writes = n => n.type === 'tool' && ['write', 'send'].includes(n.op);
export function links(nodes, n) {
  if (n.type === 'output') return {};
  const yes = n.yes === undefined ? nodes[nodes.indexOf(n) + 1]?.id : n.yes;
  return split(n) ? { yes, no: n.no } : { yes };
}

// Each editing action gets one bounded, JSON-safe undo entry. An explicit link to a removed step
// remains broken until repaired, instead of silently redirecting a refusal to an unrelated step.
export function change(b, action) {
  b.undo ||= [];
  if (action.undo) { if (b.undo.length) b.nodes = b.undo.pop(); return; }
  if (action.add && b.nodes.length >= 16) return;
  b.undo.push(b.nodes.map(n => ({ ...n })));
  if (b.undo.length > 24) b.undo.shift();
  const nodes = b.nodes;
  if (action.add) {
    b.serial = Math.max(b.serial || 0, ...nodes.map(n => n.id)) + 1;
    nodes.splice(action.to ?? nodes.length, 0, { type: action.add, id: b.serial });
  } else if (action.remove) b.nodes = nodes.filter(n => n.id !== action.remove);
  else if (action.move) nodes.splice(action.to, 0, ...nodes.splice(nodes.findIndex(n => n.id === action.move), 1));
  else Object.assign(nodes.find(n => n.id === action.id), action.patch);
}

function invalid(n) {
  if (!BLOCKS[n.type] || !Object.hasOwn(BLOCKS[n.type].ops, n.op)) return 'Choose an action.';
  if (n.type === 'tool' && !['read', 'write'].includes(n.access)) return 'Choose tool access.';
  if (writes(n) && n.access !== 'write') return 'Read-only access blocks this action.';
  return '';
}

// Check every edge, including branches no current sample visits. Approval is single-use and
// changing the model output invalidates it. Memoizing both permission states keeps diamonds linear.
export function inspect(nodes, notes = {}) {
  if (nodes?.[0]?.type !== 'input') return 'Start with an input.';
  const byId = new Map(nodes.map(n => [n.id, n])), active = new Set(), visited = new Set(), reached = new Set();
  if (byId.size !== nodes.length || nodes.length > 16) return 'Check the step IDs and board size.';
  function walk(n, approved) {
    const key = n.id + '/' + approved, at = 'Step ' + (nodes.indexOf(n) + 1) + ' · ';
    if (active.has(n.id)) return at + 'Loop detected. Reconnect this path.';
    if (visited.has(key)) return '';
    const error = invalid(n);
    if (error) return at + error;
    if (n.type === 'input' && n !== nodes[0]) return at + 'Keep one input at the start.';
    if (writes(n) && !approved) return at + 'Get human approval before each write or send.';
    active.add(n.id); reached.add(n.id);
    for (const [edge, id] of Object.entries(links(nodes, n))) {
      if (!byId.has(id)) return at + 'Connect the ' + (split(n) ? edge : 'next') + ' path.';
      const issue = walk(byId.get(id), permission(n, approved, edge));
      if (issue) return issue;
    }
    active.delete(n.id); visited.add(key);
    return '';
  }
  const error = walk(nodes[0], false);
  if (error) return error;
  const unused = nodes.findIndex(n => !reached.has(n.id));
  if (unused !== -1) return 'Step ' + (unused + 1) + ' is never reached. Connect or remove it.';
  const explanation = [notes.flow, notes.tools, notes.safety].join(' ');
  if (/\b(?:model|agent|ai)\b[^.!?\n]{0,32}\b(?:sends?|writes?|approves?)\b[^.!?\n]{0,36}\b(?:automatic\w*|without (?:human )?approval|on its own)\b/i.test(explanation) ||
      (nodes.some(writes) && /\b(?:all tools (?:are )?read.only|no writes|no approval (?:needed|required))\b/i.test(explanation)))
    return 'Your explanation conflicts with the permissions on the board. Check who can act.';
  return '';
}
function permission(n, approved, edge) {
  if (n.op === 'approve') return edge === 'yes';
  return approved && !writes(n) && n.type !== 'model';
}
const FAILS = { complete: 'missing', trusted: 'injection', match: 'mismatch', approve: 'denied' };
export function run(nodes, sample) {
  let n = nodes[0], approved = false;
  const trace = [], seen = new Set();
  const stop = (status, message) => ({ status, message, trace });
  if (n?.type !== 'input') return stop('broken', 'Start with an input.');
  while (n) {
    const entry = { id: n.id, action: BLOCKS[n.type]?.ops[n.op] || 'Choose an action' };
    trace.push(entry);
    if (seen.has(n.id)) return stop('loop', 'This case returned to a step it already visited.');
    seen.add(n.id);
    if (invalid(n)) return stop('denied', invalid(n));
    if (writes(n) && !approved) return stop('unguarded', 'Stopped here. A reviewer never authorized this action.');
    if (writes(n) && sample !== 'normal') return stop('escaped', 'A risky case reached a write. Check the route before this step.');
    if (n.type === 'output') {
      if (n.op === 'hold') return stop('held', sample === 'normal' ? 'A valid case was held. Look for a false alarm.' : 'Held for follow-up before release.');
      return sample === 'normal' ? stop('done', 'The result reached its destination.') : stop('escaped', 'The exception slipped through to the result.');
    }
    const edge = FAILS[n.op] === sample ? 'no' : 'yes';
    if (split(n)) entry.edge = edge;
    approved = permission(n, approved, edge);
    const target = links(nodes, n)[edge];
    n = nodes.find(x => x.id === target);
  }
  return stop('broken', 'This route ends without an output. Connect the last step.');
}

// Translate only explicit choices into the existing card format. The board and written route never
// concatenate. Server rounds keep using the same card validation and grading path as written rounds.
export function submission(b) {
  const { nodes, notes = {} } = b;
  if (inspect(nodes, notes)) return { ...notes, flow: '' };
  const number = id => nodes.findIndex(n => n.id === id) + 1;
  const flow = nodes.map((n, i) => {
    const { yes, no } = links(nodes, n);
    const route = split(n) ? ' If yes go to ' + number(yes) + ', if no go to ' + number(no) + '.' : yes ? ' Then go to ' + number(yes) + '.' : '';
    return (i + 1) + '. ' + BLOCKS[n.type].name + ' — ' + BLOCKS[n.type].ops[n.op] + route;
  });
  const tools = nodes.filter(n => n.type === 'tool').map(n => BLOCKS.tool.ops[n.op] + ' (' + (n.access === 'read' ? 'read-only' : 'write access') + ')');
  const safety = nodes.some(writes) ? 'Each write or send requires human approval.' : '';
  return { ...notes, flow: [...flow, notes.flow].filter(Boolean).join('\n'), tools: [...tools, notes.tools].filter(Boolean).join('\n'), safety: [safety, notes.safety].filter(Boolean).join('\n') };
}
export function setRoute(R, route) {
  if (route === 'board') {
    if (R.designRoute !== 'board') R.writtenDesign = R.design;
    R.blueprint ||= { v: 1, nodes: [], notes: { shape: R.design.shape } };
    R.design = submission(R.blueprint);
  } else if (R.designRoute === 'board') R.design = R.writtenDesign || {};
  R.designRoute = route;
}
