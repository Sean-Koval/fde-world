// System shapes on the design card, and how well a picked shape fits this scenario. Shared by scoring (debrief),
// reactions (Sam's line when the card locks), Sam's review questions and the round screen. The fit comes from the
// scenario's own strong design (samples.design_strong.shape, which the compiler maps from answer_key.design.shape):
// most rounds want a fixed workflow, a few want a workflow with one bounded agent step (evidence that varies case to
// case, gathered with read-only tools). Picking more machinery than the job needs costs a little; picking a free
// agent costs a lot; picking a plain workflow where one bounded step would do costs a little.
export const STEP = 'Workflow with one agent step';
export const SHAPES = [
  ['Fixed workflow', 'Steps you can name in advance'],
  [STEP, 'Named steps; one bounded step where the model picks read-only lookups'],
  ['Single model call', 'One prompt, one answer'],
  ['Agent with tools', 'The model picks its next step'],
  ['Human with a drafting assist', 'A person does it; the model drafts'],
];
const NAMES = SHAPES.map(s => s[0]);

// Which of the five a written shape (from YAML or a sample) is. Matches the compiler's SHAPE_OF.
export function shapeOf(s) {
  const t = String(s || '');
  if (NAMES.includes(t)) return t;
  if (/not an agent/i.test(t)) return 'Fixed workflow';
  if (/agent step|bounded[^.;]{0,40}agent|agent[^.;]{0,20}step/i.test(t)) return STEP;
  if (/\bagent\b/i.test(t) && !/bounded/i.test(t)) return 'Agent with tools';
  if (/single (model )?call|one prompt/i.test(t)) return 'Single model call';
  if (/human|person does/i.test(t)) return 'Human with a drafting assist';
  return 'Fixed workflow';
}

const kind = shape => { const t = String(shape || ''); return t === STEP || /one agent step/i.test(t) ? 'step' : /fixed|human/i.test(t) ? 'fixed' : /single/i.test(t) ? 'single' : t ? 'agent' : 'none'; };
// The shape this scenario's strong design uses: 'step' or 'fixed'.
export const wants = sc => kind(shapeOf(((sc.samples || {}).design_strong || {}).shape)) === 'step' ? 'step' : 'fixed';

// 1 to 4. No shape picked counts like a free agent (the card can't lock without one anyway).
export function shapeScore(sc, shape) {
  const k = kind(shape), w = wants(sc);
  if (w === 'step') return { step: 4, fixed: 3, single: 2.5, agent: 2, none: 1.5 }[k];
  return { fixed: 4, step: 3, single: 3, agent: 1.5, none: 1.5 }[k];
}

// One debrief line when the shape costs points, or ''. Plain words, no answer-key facts.
export function shapeGap(sc, shape) {
  const k = kind(shape), w = wants(sc);
  if (w === 'step' && k === 'fixed') return 'A fixed workflow can\'t gather evidence that differs case to case. One bounded agent step, with read-only tools and a step limit, fits better here.';
  if (w === 'step' && (k === 'agent' || k === 'none')) return 'Keep the steps you can name fixed, and bound the one step that varies: read-only tools and a step limit, not a free agent.';
  if (w === 'fixed' && k === 'step') return 'Every step here can be named in advance, so the agent step adds cost and risk the job doesn\'t need.';
  if (w === 'fixed' && (k === 'agent' || k === 'none')) return 'You can name every step here in advance, so a fixed workflow is simpler, cheaper and safer than an agent.';
  return '';
}

// Sam's question about the shape, or null. Asks what bounds the step when the design never says.
export function shapeProbe(shape, text) {
  const k = kind(shape);
  if (k === 'agent') return 'Why an agent here rather than a fixed workflow?';
  if (k === 'step' && !/read[- ]only/i.test(text || '') || k === 'step' && !/(step|call|turn|tool[- ]call)s? (limit|cap|budget)|at most \d+|max(imum)? (of )?\d+|\d+ (steps|calls|turns)/i.test(text || ''))
    return 'What bounds the agent step: which tools can it call, and how many steps before it stops?';
  return null;
}
