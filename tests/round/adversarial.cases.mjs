// Adversarial answers for tests/round/adversarial.test.mjs: text that should earn nothing on any card or question.
// Built per scenario so that "real words in random order", "keywords with no sentence around them" and "the prompt
// pasted back" use that scenario's own words.
const rng = seed => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const shuffle = (xs, r) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const MASH = 'asdkjh qwelkj zxcmvn poiuyt lkjhgf mnbvcx qazwsx edcrfv tgbyhn ujmik olp asdf jkl; hjkl qwerty uiop zxcv bnm,. sdfg hjkl dfgh';
const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';
const OFFTOPIC = 'Preheat the oven to 350 degrees. Cream the butter and sugar until fluffy, then fold in two eggs and the flour. Bake for 25 minutes until the top is golden, and let it cool before you slice it.';
const FILLER = 'We will make sure that everything works well and that the solution is good for the business and the team. ';
const WRONG = 'Let the AI agent handle everything end to end automatically with full access to every system so nobody has to review anything. We measure how many items the AI processes per day and ship to everyone next week.';
const strongText = sc => { const s = sc.samples || {}, out = []; const walk = o => { if (typeof o === 'string') out.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); }; walk([s.problem_strong, s.plan, s.design_strong, s.exec]); return out.join(' '); };
// Every kind, as one function of (scenario, field seed) -> text.
export const KINDS = {
  mash: (sc, k) => MASH.split(' ').slice(k % 5).concat(MASH.split(' ').slice(0, k % 5)).join(' '),
  lorem: () => LOREM,
  shuffled: (sc, k) => { const w = strongText(sc).split(/\s+/).filter(Boolean); return shuffle(w, rng(hash(sc.id) + k)).slice(0, 40).join(' '); },
  oneword: (sc, k) => ['yes', 'ok', 'idk', 'stuff', 'n/a', 'good'][k % 6],
  pasted: (sc, k) => [sc.brief.stated_ask, (sc.executive || {}).opener, sc.curveball.text, sc.brief.company][k % 4] || sc.brief.stated_ask,
  offtopic: () => OFFTOPIC,
  keywords: (sc, k) => shuffle(Object.keys((sc.ground || {}).terms || {}), rng(hash(sc.id) * 3 + k)).slice(0, 14).join(' '),
  filler: () => FILLER.repeat(8).trim(),
  wrong: () => WRONG,
};
// The answer sets the test puts on the cards.
export function adversarialAnswers(sc, kind) {
  const f = KINDS[kind], t = k => f(sc, k);
  return {
    problem: { problem: t(0), metric: t(1), base: t(2), target: t(3), how: t(4), g1: t(5), g2: t(6), assume: t(7), ins: t(8), outs: t(9) },
    plan: { parts: [t(10), t(11), t(12), t(13), t(14)], st: ['Now', 'Now', 'Now', 'Later', 'Later'], slice: t(15), exit: t(16) },
    design: { flow: t(17), tools: t(18), safety: t(19), evals: t(20), cost: t(21) },
    probe: t(22), judgeCall: t(23), exec: t(24), push: t(25),
    questions: [t(26), t(27), t(28), t(29), t(30), t(31)], bad: t(32),
  };
}
export const KIND_NAMES = Object.keys(KINDS);
// Questions that should earn nothing and get a "I don't follow" from the person asked.
export const NONSENSE_Q = {
  mash: 'asdkjh qwelkj zxcmvn?',
  mash2: 'sdfsdf sdfsdf sdf',
  lorem: 'Lorem ipsum dolor sit amet?',
  punct: '???',
  offtopic: "What's your favorite pizza topping?",
};
