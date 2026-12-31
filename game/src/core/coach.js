// The guided first engagement: Sam Reyes walks a new player through one round, screen by screen. In discovery Sam
// suggests the next kind of question (free, it costs no score), explains why each new finding matters, and says
// when you have enough. Later screens get the card's tips, a checklist built from what you found, and a lesson.
// Guided rounds are practice: they go to the history marked guided and never move the tier. DOM-free.
import index from '../data/index.json';
import { firstName } from './text.js';
import { person, factOf } from './round-state.js';
import { hintTargets, questionFor } from './hints.js';

export const GUIDE_SID = index.play_first;
export const isGuided = R => !!(R && R.guided);
const KEY = ['critical', 'trap', 'important', 'misbelief'];

const WHY_KIND = {
  critical: 'It goes at the heart of the problem: where the work gets stuck, or who has to make the call.',
  trap: 'It asks where data goes and who can see it. Risks the client has not mentioned tend to hide there.',
  important: 'It sizes the problem, or tells you what you do not need to build.',
  misbelief: 'It checks something the client believes that may not be true.',
  bonus: 'It is nice to know: it sharpens when your first slice matters most.',
};

// Facts found so far (not news, not follow-ups), in scenario order.
export function foundFacts(sc, R) { return (sc.facts || []).filter(f => (R.found || []).includes(f.id)); }
export function keyLeft(sc, R) { return (sc.facts || []).filter(f => KEY.includes(f.kind) && !(R.found || []).includes(f.id)); }
const impactOf = f => f.design_impact || f.handled_if || '';

// Sam's suggestion for the next question: who, the exact question, and why that kind of question.
export function suggestion(sc, R) {
  const t = hintTargets(sc, R)[0]; if (!t || R.budget <= 0) return null;
  const p = person(sc, t.who), fn = firstName(p.name);
  const why = t.follow ? `${fn} told you something with more behind it. A follow-up turns a fact into a number or a risk you can design for.` : (WHY_KIND[t.f.kind] || WHY_KIND.important);
  const first = !(R.log || []).some(l => l.q);
  return { who: t.who, name: fn, role: p.role, q: questionFor(sc, R, t), why, target: t.id, first };
}

// What Sam says about your last question in discovery.
export function lastAnswerNote(sc, R) {
  const asks = (R.log || []).filter(l => l.q); const l = asks[asks.length - 1]; if (!l) return null;
  const fn = firstName(person(sc, l.to).name);
  const fresh = (l.hits || []).filter(h => !String(h).startsWith('S')).filter(h => (R.log || []).findIndex(x => (x.hits || []).includes(h)) === l.i);
  if (fresh.length) {
    return fresh.map(h => {
      const follow = String(h).endsWith('+'), f = factOf(sc, h); if (!f) return '';
      if (follow) return `Good follow-up. ${f.follow_up.short || f.follow_up.text} ${/inject|hidden|instruction|untrusted/i.test((f.follow_up.triggers || []).join(' ') + ' ' + f.follow_up.text) ? 'That is prompt injection: text in an upload trying to steer the model. Your design will need to show what stops it.' : 'Numbers like this become your baseline.'}`;
      const imp = impactOf(f);
      return `Good find: ${f.short}${imp ? ` Why it matters: ${imp}` : ''}`;
    }).filter(Boolean).join(' ');
  }
  if (l.kind === 'pitch') return `That was a pitch: you described what you would build. ${fn} answered politely, but you learned nothing about the problem. Ask about their work instead.`;
  if (l.kind === 'nonsense') return `${fn} couldn't find a question in that, so it earned nothing. It cost no question. Ask about one thing in plain words.`;
  if (l.kind === 'list') return `That was a list of topics in one question. ${fn} wouldn't answer any of them, and it still cost a question. Ask about one thing, then follow the answer.`;
  if (l.kind === 'aside' && /^K_/.test(l.id || '')) return `A fair question, and it cost you nothing. It's background, so there's nothing to write down. Listen for who or what ${fn} mentions, and ask about that.`;
  if (l.kind === 'aside') return `A good question to ask anyone, and it cost you nothing. Now use what it tells you: go after the one thing in that answer you'd want a number for.`;
  if (l.kind === 'delivery') return `Good delivery question. It cost no question. Who pays, how long data access takes, who owns it after launch and who signs off decide when a plan can start.`;
  if (l.kind === 'herring') return `That is a side issue. It sounds important, but it is not what stalls the work. Don't spend more questions on it.`;
  if (l.kind === 'partial') return `${fn} stayed general. That usually means you are close. Ask a narrower question on the same subject.`;
  if (l.kind === 'vague' || l.kind === 'broad') return `That question was broad, so the answer was too. Ask about one thing: one step, one number, one risk.`;
  if (l.kind === 'redirect') return `${fn} pointed you to someone else. Follow the pointer: the other person holds that part.`;
  if (l.kind === 'fact' || l.kind === 'follow') return l.free ? 'You already had that one, so it cost no question. Look for something new.' : `You already had that one. Look for something new.`;
  return null;
}

// The coach card for the current screen: { title, say: [lines], list: [lines], suggest, lesson, lessons }.
export function coachFor(sc, R) {
  if (!isGuided(R) || !sc) return null;
  const scr = R.scr, found = foundFacts(sc, R), left = keyLeft(sc, R);
  const out = { scr, title: '', say: [], list: [], suggest: null, lessons: [] };
  if (scr === 'brief') {
    out.title = 'Welcome. I will walk you through this one.';
    out.say = [
      `I'm Sam, a senior FDE. ${sc.company} asked for something specific. Read it, then notice: the ask is already a solution. Our job is to find the problem behind it before we build anything.`,
      'A round goes brief, discovery, problem, plan, design, evals, review, the executive, debrief. I will suggest what to do at each one. My suggestions are free and this round is practice, so it will not change your tier.',
      `You get ${R.max} questions. Most strong rounds use about half.`,
    ];
    out.lessons = ['engagement'];
    return out;
  }
  if (scr === 'discovery') {
    const note = lastAnswerNote(sc, R); if (note) out.say.push(note);
    const s = suggestion(sc, R);
    if (!left.length) {
      out.title = 'You have what you need.';
      out.say.push(`You found every key fact. Spare questions do not earn anything extra, so finish discovery and write the problem card.`);
      if (s) out.say.push(`If you have questions to spare, there is still something worth asking ${s.name}, but it is optional.`);
    } else if (R.budget <= 0) {
      out.title = 'Out of questions.';
      out.say.push('That is all the time they have. Write the problem card with what you found; the debrief will show what you missed and a question that finds it.');
    } else if (s) {
      out.title = s.first ? 'Start with where the work gets stuck.' : 'Next question.';
      if (s.first) out.say.push('Talk to the people who do the work, and ask about what happens today, not about AI.');
      out.suggest = s;
    }
    out.list = [`Key facts found: ${found.filter(f => KEY.includes(f.kind)).length} of ${(sc.facts || []).filter(f => KEY.includes(f.kind)).length}`, `Questions left: ${R.budget} of ${R.max}`];
    out.lessons = ['discovery'];
    return out;
  }
  if (scr === 'framing') {
    out.title = 'Write the problem, not the solution.';
    out.say = ['Sort what you heard first: solid if somebody counted it, unchecked if they only believe it. Pin up to three cards that back your statement, and click a number on them to use it as today\'s.',
      'Then say what the client needs in their words, with no technology in it, and the one number that says it worked. Three people will try to hit your number without helping anyone, so think about what must not get worse.'];
    out.list = found.filter(f => f.kind !== 'trap').map(f => f.short);
    if (out.list.length) out.say.push('What you found that belongs on this card:');
    out.lessons = ['problem', 'scoping'];
    return out;
  }
  if (scr === 'plan') {
    out.title = 'Break it into parts, then pick a thin slice.';
    out.say = ['Click where your first slice starts and stops in the way they work today. Then make 3 to 5 cards that each produce something, size them, and keep the first two weeks inside the line. A card that waits on somebody should say who.',
      'Put the eval set early: real past cases with the right answers. Then pick the smallest end-to-end slice you could run with real users, cheap to undo, and write the numbers that say it worked.'];
    out.list = found.map(impactOf).filter(Boolean).slice(0, 4);
    if (out.list.length) out.say.push('What your findings mean for the plan:');
    out.lessons = ['plan', 'slice'];
    return out;
  }
  if (scr === 'design') {
    out.title = 'Draw it, run it, fix it.';
    out.say = ['Put down what comes in, then each thing that happens to it, and join them with arrows. Give each piece to rules, a model or a person. If people must make the decision, the model drafts or checks and a person decides.',
      'Say what happens when a piece breaks, and mark whether an arrow to a system reads or changes it. Then run the real cases. A case that breaks shows you the piece to fix, and you have three dry runs.'];
    out.list = found.map(f => impactOf(f)).filter(Boolean);
    const inj = (sc.facts || []).find(f => f.follow_up && /inject|hidden|instruction|untrusted/i.test((f.follow_up.triggers || []).join(' ') + ' ' + f.follow_up.text));
    if (inj && (R.found || []).includes(inj.id)) out.list.push('Uploads are untrusted text. The step that reads them must not be able to approve or change anything.');
    if (out.list.length) out.say.push('Your design should answer each of these:');
    out.lessons = ['design', 'untrusted'];
    return out;
  }
  if (scr === 'evals') {
    out.title = 'Decide what would prove it.';
    out.say = ['Split your test set into kinds of cases, and give the hard kind enough of them to say something. Set a bar this many cases can show, then run version one.',
      'Read the low end of each range, kind by kind, before you make the call. A good average can hide the one kind that fails.'];
    out.lessons = ['evals'];
    return out;
  }
  if (scr === 'review') {
    out.title = 'Sam asks what a reviewer would.';
    out.say = ['Answer like you would to the client: the risk, the control that stops it, and how you would know it works. Short and specific beats long and general.'];
    out.lessons = ['evals', 'untrusted'];
    return out;
  }
  if (scr === 'exec') {
    out.title = 'Explain it to the executive.';
    out.say = ['Lead with what changes for them and by when. Say what it costs, what stays with people, and the one thing you need from them. Plain words: if a word is highlighted, swap it for an everyday one.'];
    out.lessons = ['explain'];
    return out;
  }
  if (scr === 'golive') {
    out.title = 'Now it runs without you in the room.';
    out.say = ['Eight weeks, one week at a time. When something goes wrong, look at the line of yours it quotes: that is where it was decided. Then pick what you would really do on Monday morning.'];
    out.lessons = [];
    return out;
  }
  if (scr === 'selfgrade') {
    out.title = 'Grade yourself first.';
    out.say = ['Before the scores, guess your own: 1 is weak, 4 is a strong hire. The gap between your guess and the committee\'s is a skill in itself: real interviewers want you to know where your design is thin.'];
    out.lessons = ['engagement'];
    return out;
  }
  if (scr === 'debrief') {
    const rev = R.rev || 0;
    out.title = 'Reading the debrief.';
    out.say = [[
      'The verdict comes from six phase scores. Open them one at a time.',
      'Each phase has a score and a note on the gap. Anything under 3 is worth a lesson; I have linked them below.',
      'Missed facts each come with a question that finds them. The strong path shows a question order that works.',
      'Compare your cards with a 4. Look for what the 4 says that you did not, not for wording.',
      'The ship question tests reading eval numbers: is the gain real, and is it worth the risk?',
      'Write one thing you will do differently. Then try this company again on your own; this guided round did not change your tier.',
    ][Math.min(5, rev)]];
    out.lessons = [];
    return out;
  }
  return null;
}

/* ---------- one tip at a time ---------- */
// The tip for the part you are on. Steps name their next empty part by where it is on the page (`at`, steps/ui.js nextUp),
// so the tip moves on by itself when you fill it in. General craft only: nothing here comes from a company's hidden sheet.
export const TIPS = {
  brief: [[/./, "The ask is already a solution. Read for the problem behind it, and click any line you'd want to check yourself."]],
  discovery: [[/./, 'Start with someone who does the work. Ask what happened with the last case, not what they think of AI.']],
  framing: [
    [/^#deckTop/, 'Is it solid or not? Solid means somebody counted it. If they only believe it, call it unchecked.'],
    [/^#f_problem/, "Say what hurts, for whom and how much. Leave out anything you'd build."],
    [/^#f_metric/, 'Pick the one number that moves only if the customer is better off.'],
    [/^#f_base/, "Use a number somebody told you. If nobody did, say it's a guess and how you'd check it."],
    [/^#f_target/, 'Choose a target you could defend: far enough to matter, near enough to reach.'],
    [/^#f_g1/, 'What could get worse while your number gets better? That goes here.'],
    [/^#tryIt/, "People will try to hit your number without helping anyone. Better you see how now than after launch."],
    [/^#f_(ins|outs)/, "Name one thing you're leaving out. Saying no here saves you a fight later."],
  ],
  plan: [
    [/^#stamps/, 'Read the news again, then mark only the cards it really stops.'],
    [/^#pp/, 'Each card should leave something behind that someone could look at.'],
    [/^#today/, 'Follow the work as it runs today. Pick the shortest stretch that would help on its own.'],
    [/^#f_slice/, 'Who uses it, for which cases, and what happens differently on day one?'],
    [/^#f_exit/, "Write what you'd need to see to carry on, and what would make you stop."],
    [/^#kan/, 'Put gathering real past cases early. Everything after it leans on them.'],
    [/^\[data-size/, 'Size it in days. A card you cannot size is usually two cards.'],
  ],
  design: [
    [/^#bd/, 'Start with what comes in, then one piece for each thing that happens to it.'],
    [/^\.bd-n/, 'Say what this piece does in a few words, and who does it: rules, a model or a person.'],
    [/^#runTop/, 'Run it before you polish it. The case that breaks shows you the piece to fix.'],
    [/^#nv/, 'Name the one thing it must never do, even when someone asks it to.'],
    [/^#f_trade/, 'Every design gives something up. Say what, before Sam asks.'],
  ],
  evals: [
    [/^#es/, 'Give the hard kind of case plenty of rows. An average hides it otherwise.'],
    [/^#ev_from/, 'The right answers should come from people who do this work today.'],
    [/^\[data-g/, 'Rules are cheap and exact. People judge best. A model marker needs checking against people first.'],
    [/^#ev_(pct|bar)/, 'Set the bar before you see the score, at the level the customer could live with.'],
    [/^#evGo/, "Run it. Then read the low end of each range before you decide."],
    [/^#(evCall|ev_why)/, 'Look at the weakest kind first. Is it ready to go live, or does a person keep it for now? Say why.'],
    [/^#ev_after/, 'Name a person and how often they look. "The team" is nobody.'],
  ],
  review: [
    [/^#jca/, 'Count the failures that got past the judge, not how often everyone agreed.'],
    [/./, 'Name the risk, what stops it, and how you would know it worked. Two sentences are plenty.'],
  ],
  exec: [[/./, 'Open with what changes for them and by when. Finish with the one thing you need from them.']],
  golive: [[/./, 'When something goes wrong, look at the line of yours it quotes. That is where it was decided.']],
  selfgrade: [[/./, 'Guess before you look. Knowing where your own work is thin is a skill they hire for.']],
  debrief: [[/./, 'Open the lowest score first, and compare your card with the 4. Then write down one thing to do differently.']],
};
export function tipFor(scr, at = '') { const l = TIPS[scr]; if (!l) return ''; const hit = l.find(([re]) => re.test(at || ' ')); return (hit || l[l.length - 1])[1]; }
