// What a drawn board shows without a sentence for it. The design card's words come from the board, so a control that is
// only in the arrows ("the model can't write anywhere, a person sits before every send") never reached the text checks,
// and players with a safe drawing were told to name what stops hidden instructions. No DOM.
import { drawn, touches, reach } from './steps/board.js';
import { CHECKS, runCase } from './steps/cases.js';

const said = t => String(t || '').trim().split(/\s+/).filter(Boolean).length >= 3;
// { board, hostile, limits, fails }: hostile = no model that reads outside text can change a system, and a rule or a person
// stands between it and whatever leaves (or the player wrote what must never happen); limits = that, with a "never" line;
// fails = how many model steps say what happens when they break, in different words; second = the board survives the case
// that came with the second requirement; plain = steps on the board and no model among them, so there is no model to steer or to
// pay for; alone = on such a board, a rule sends or saves something before any person has it.
export function shownOn(R, sc) {
  const w = R && R.work, b = w && w.board, none = { board: false, hostile: false, limits: false, fails: 0, second: false, plain: false, alone: false };
  if (!w || !(w.done || {}).design || !drawn(b) || b.src === 'sample') return none;
  const models = b.nodes.filter(n => n.who === 'model'), held = n => n.who === 'rules' || n.who === 'person';
  // Nothing a model passes on may leave the building, or be saved, before a rule or a person has it.
  const loose = models.some(m => reach(b, m.id, { stop: held }).some(n => !held(n) && (n.k === 'out' || touches(b, n.id, 'writes').length)));
  const plain = !models.length && b.nodes.some(n => n.k === 'step');
  const alone = plain && reach(b, null, { stop: n => n.who === 'person' }).some(n => n.who !== 'person' && (n.k === 'out' || touches(b, n.id, 'writes').length));
  const fails = new Set(b.nodes.filter(n => (n.who === 'model' || (plain && n.k === 'step')) && said(n.fail)).map(n => n.fail.trim().toLowerCase()));
  const c2 = R.curve2 && ((sc && sc.steps && sc.steps.cases) || []).find(c => c.from === 'curve2');
  const never = (b.never || []).some(said), safe = models.length > 0 && b.nodes.some(held) && CHECKS.hostile(b).ok;
  return { board: true, hostile: safe && (!loose || never), limits: safe && never, fails: fails.size, second: !!c2 && runCase(b, c2, { claims: w.claims, reads: w.reads }).ok, plain, alone };
}
