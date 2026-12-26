// The first rules for the eight weeks, kept only for rounds that were already in go-live when they changed (Dec 23, 2026).
// Frozen: a decision made under these rules keeps its week, its result and its ending. New rounds never come here.
const WEEKS = 8, round1 = v => Math.round(v * 10) / 10;
// The totals at the end of every pilot, whichever rules it ran by. Work held during repairs is counted apart from work a person read.
export const allWeeks = (reviews, stood, misses) => ` Across all eight weeks, people checked ${reviews} by hand, repairs held up ${stood} and ${misses} came back after release.`;

// "Have an associate hand it to an associate" is a tangle: where the fix already names who does it, say only that it is done by hand.
const NAMES_WHO = /\b(adjuster|associate|lawyer|licensed|underwriting|dispatcher)/;
const byHand = (p, action) => NAMES_WHO.test(action) ? `Do it by hand on every repeat: ${action}.` : `Have ${p.reviewer} ${action} on every repeat.`;

// Saved picks refer to positions, even when the screen shuffles the buttons.
// Old written rounds have requirement/risk IDs instead of a board incident.
function incidentChoices(p, c, reserve) {
  const [action, fallout] = p.cases[c.id] || [
    'test the written plan against the next batch',
    'The missing instruction sends the file back to ' + p.team + '.',
  ];
  return [
    reserve
      ? [`Use reserved time to add a step to ${action}.`, `You use ${p.slot} for the fix. The batch keeps moving. The change starts next week.`]
      : [`Pause the batch and add a step to ${action}.`, `The remaining ${p.unit} go back to ${p.team} for review. The fix starts next week.`],
    [byHand(p, action), `They catch it before release. ${p.cost}`],
    [p.release, `The first one comes back. ${fallout} Repeats still go unchecked.`],
  ];
}

function volumeChoices(p, offer, open, ready) {
  return [
    [`Take on ${offer} this week.`, `Adding ${offer} brings in one more copy of each case every week. ` +
      (ready ? `So far, ${p.team} can keep up without a second pass.` :
        open ? 'Unchecked cases come back at the higher volume.' : p.cost)],
    [`Hold off and save ${p.slot} for a repair.`, `You defer ${offer}. The next fix won’t stop the batch.` +
      (open ? ` From next week, ${p.team} will check open exceptions before release.` : '')],
  ];
}

export function playFirst(sc, picks, pilot, cases) {
  const { unit, team, signoff } = pilot;
  const measure = { label: 'Needing a second pass', kept: 'Cleared first time', unit, base: 100, goal: 0 };
  const beats = [], weeks = [], start = {}, held = {}, mood = { exec: 0 }, seen = [];
  const run = { beats, weeks, start, held, mood, kept: 0, keptLabel: measure.kept, measure, signoff,
    labels: Object.fromEntries(cases.map(c => [c.id, c.name])), none: !cases.length, waiting: null, ending: null };
  if (!cases.length) {
    run.ending = { tone: 'bad', title: 'Nothing to launch', text: 'We have no working design for ' + unit + '. The team kept the old process.' };
    return run;
  }
  const staff = new Set(), ignored = new Set(), repaired = new Set();
  let copies = 1, reserve = 0, misses = 0, reviews = 0, stoodAll = 0, next = 0;
  const moodChange = (id, by) => { mood[id] = Math.max(-2, Math.min(2, (mood[id] || 0) + by)); };
  const respond = (e, choices, actions) => {
    e.choices = choices.map(([text, result]) => ({ text, result }));
    const n = picks[e.key];
    if (!Number.isInteger(n) || !actions[n]) { run.waiting = e.key; return false; }
    e.pick = n; actions[n](); e.mood = { ...mood };
    return true;
  };
  for (let week = 1; week <= WEEKS; week++) {
    let pause = false;
    // Stagger the first seven weeks. Revisit an actual choice on quiet
    // weeks and at handover, giving fixes time to work before the ending.
    const end = Math.ceil(week * cases.length / (WEEKS - 1));
    const batch = cases.slice(next, end);
    next += batch.length;
    for (const c of batch) {
      start[c.id] = held[c.id] = c.ok; seen.push(c);
      const owner = sc.cast.find(p => p.id === c.who) || sc.cast[(seen.length - 1) % sc.cast.length];
      const from = owner.id === sc.executive.id ? 'exec' : owner.id;
      moodChange(from, c.ok ? 1 : -1);
      const e = { key: 'case.' + c.id, week, beat: { from, tone: c.ok ? 'good' : 'bad', lever: c.id },
        text: c.line, item: c.item, name: c.name, cause: c.cause, mood: { ...mood }, choices: [], pick: null,
        heard: !c.ok && c.src && c.who ? { who: c.who, told: c.heard } : null };
      beats.push(e);
      if (!c.ok && !respond(e, incidentChoices(pilot, c, reserve), [
        () => { if (reserve) reserve--; else pause = true; repaired.add(c.id); },
        () => { staff.add(c.id); moodChange(from, -1); },
        () => { ignored.add(c.id); moodChange('exec', -1); },
      ])) return run;
    }
    if (!batch.length) {
      const c = seen.find(x => ignored.has(x.id)) || seen.find(x => staff.has(x.id)) || seen.find(x => repaired.has(x.id)) || seen.at(-1);
      const text = ignored.has(c.id) ? `Another one came back to ${team}. We still have no check in place for this.` :
        staff.has(c.id) ? `We still need ${pilot.reviewer} to ${pilot.cases[c.id]?.[0] || 'review the plan'} each time. We caught this one before release.` :
        repaired.has(c.id) ? `We ran the fix past ${team}. This time it cleared on the first pass.` :
        `We asked ${pilot.reviewer} to try this on a different shift. The handoff held.`;
      beats.push({ key: 'repeat.' + week, week, beat: { from: 'exec', tone: held[c.id] ? 'good' : 'bad' },
        name: c.name, text, choices: [], pick: null, mood: { ...mood } });
    }
    // Staff can cover future repeats, never recall a release already reported.
    // A stopped batch holds older repeats but not this week's explicit releases.
    const released = pause ? batch.filter(c => ignored.has(c.id)).length : ignored.size;
    if ((week === 2 || week === 5) && !pause) {
      const ready = !staff.size && !ignored.size;
      const offer = week === 2 ? pilot.expansion : pilot.extra;
      const e = { key: 'size.' + week, week, beat: { from: 'exec', tone: 'ask' }, choices: [], pick: null, mood: { ...mood },
        text: `We can add ${offer}. ` + (ready ? `Do we grow now or keep ${pilot.slot} free?` :
          `We’re still doing second passes. Can ${team} cover the extra ${unit}?`) };
      beats.push(e);
      if (!respond(e, volumeChoices(pilot, offer, ignored.size, ready), [
        () => { copies++; moodChange('exec', ready ? 1 : -1); },
        () => { reserve++; for (const id of ignored) staff.add(id); ignored.clear(); },
      ])) return run;
    }
    const apps = copies * seen.length;
    const kept = pause ? 0 : copies * seen.filter(c => held[c.id]).length;
    const returned = copies * released;
    const stood = pause ? apps - kept - returned : 0;
    reviews += apps - kept - returned - stood; stoodAll += stood; misses += returned; run.kept += kept;
    weeks.push({ week, apps, kept, returned, stood, pause, drop: round1(100 * (apps - kept) / apps) });
    for (const id of repaired) held[id] = true;
  }
  run.handled = Object.fromEntries([...staff].map(id => [id, 'checked by staff']));
  const last = weeks.at(-1);
  const unresolved = seen.find(c => ignored.has(c.id));
  const ending = unresolved ? ['bad', 'Back to the old process', `The sponsor stopped the rollout after another return on “${unresolved.name}”. ` +
      (pilot.cases[unresolved.id]?.[1] || `The plan still left ${team} without instructions.`)] :
    staff.size ? ['ask', 'Still on a second shift', `The pilot stays live with a second check on ${unit}. ${pilot.cost}`] :
    copies === 1 ? ['ask', 'A small pilot', `The final batch held. The sponsor wants a larger trial before adding ${pilot.expansion}.`] :
    ['good', 'Cleared for expansion', pilot.win];
  run.ending = { tone: ending[0], title: ending[1], text: ending[2] + ' In week eight, ' + last.kept + ' of ' + last.apps +
    ' cleared on the first pass.' + allWeeks(reviews, stoodAll, misses) };
  return run;
}
