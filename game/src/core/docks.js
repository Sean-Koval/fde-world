// Decomposition Docks: a harbour south of the city where you split one customer job into crates and load the ship.
// Every company here is fictional. Two games:
//   Load the Ship - a job and a pile of crates (subtasks). Load the ones that belong in v1, leave the decoys
//                   (gold-plating, out-of-scope asks, premature optimisation, calls the customer has to make first),
//                   load them so each crate's dependencies go in first, and fit the hold (a scope budget in days).
//                   Later jobs change mid-game (the deadline moves up when you go to sail) and hide a dependency
//                   that the dock hand tells you about if you ask the right question. 1 to 3 stars a job.
//   First Crate   - quick-fire: two crates from one job, which loads first? Eight in a row.
// Pure logic and saved state only (no DOM, no Phaser), so node tests can drive it.
import { store } from './storage.js';
import { rng } from './drills.js';
import { recordDrill } from './career.js';

export const DRILL_N = 8;
// `needs`: whether the crates show what they need loaded first. From level 3 you work that out yourself.
export const LEVELS = [
  { n: 1, name: 'Deckhand', needs: true, blurb: 'Pick the crates that belong in v1. Leave the extras on the dock.' },
  { n: 2, name: 'Loader', needs: true, blurb: 'Tighter holds, more crates, and the order matters: load what each crate needs first.' },
  { n: 3, name: 'Mate', needs: false, blurb: 'The plan changes as you go to sail, and the crates stop saying what they need.' },
  { n: 4, name: 'Harbour master', needs: false, blurb: 'One dependency is written nowhere. Ask the dock hand the right question.' },
];
// Why a crate stays on the dock.
export const TAGS = {
  gold: 'Gold-plating',
  scope: 'Out of scope',
  premature: 'Premature optimisation',
  decision: 'Needs a customer decision first',
};

// One job per puzzle. `ref` is a loading order that earns three stars. A crate is core (belongs in v1) unless it has
// a `tag` (a decoy, with `why`). `after` maps the crates that must be loaded before it to the reason. Core crates say
// why they are needed (`need`). `change` fires the first time you go to sail: the hold shrinks to `hold`, `cut`
// crates may be left behind (and must be, to fit), `drop` crates may no longer sail, `add` crates join the dock.
// `hidden` is a dependency only the dock hand knows; one of `asks` reveals it.
export const PUZZLES = [
  /* ---------- level 1: Deckhand ---------- */
  {
    id: 'invoices', level: 1, company: 'Brightwell Foods', job: 'Automate the first-pass review of supplier invoices',
    brief: 'The accounts payable team checks about 3,000 supplier invoices a month against purchase orders by hand. They want a model to check each one and flag mismatches for a clerk.',
    hold: 20,
    crates: [
      { id: 'metric', label: 'Agree the success metric', days: 1, need: 'Minutes per invoice and the share of mismatches caught, against today\'s numbers. Without it nobody can say v1 worked.' },
      { id: 'access', label: 'Get read access to invoices and POs', days: 2, need: 'Every other crate reads invoices or purchase orders.' },
      { id: 'labels', label: 'Label 200 past invoices', days: 3, need: 'A labelled set is how you measure the check before clerks rely on it.', after: { access: 'You can\'t label invoices you can\'t read.' } },
      { id: 'match', label: 'Build the PO match check', days: 5, need: 'This is the job: compare each invoice to its purchase order.', after: { access: 'The check reads invoices and POs.', metric: 'Agree what "good enough" means before you build to it.' } },
      { id: 'eval', label: 'Run the eval and review misses', days: 2, need: 'Measure the check on the labelled set and read what it gets wrong.', after: { labels: 'The eval needs the labelled invoices.', match: 'There is nothing to measure until the check exists.' } },
      { id: 'queue', label: 'Send flags to the clerks\' queue', days: 3, need: 'Flags have to land where clerks already work, or nobody acts on them.', after: { eval: 'Don\'t put clerks on a check you haven\'t measured.' } },
      { id: 'autopay', label: 'Auto-pay invoices that match', days: 4, tag: 'decision', why: 'Paying money with no person in the loop is a different risk. That is the finance director\'s call, and v1 only flags.' },
      { id: 'dash', label: 'A dashboard with twelve charts', days: 4, tag: 'gold', why: 'Nobody asked for it. Count catches in a sheet for v1, and build charts once someone needs them.' },
      { id: 'tune', label: 'Fine-tune a model on invoices', days: 6, tag: 'premature', why: 'You don\'t know yet that a prompted model falls short. Measure first; tune only if the eval says so.' },
    ],
    ref: ['metric', 'access', 'labels', 'match', 'eval', 'queue'],
  },
  {
    id: 'telecom', level: 1, company: 'Lumen Telecom', job: 'A support copilot that drafts replies for agents',
    brief: 'Support agents answer billing and outage tickets by email. Lumen wants a copilot that drafts each reply from the help centre, for the agent to edit and send.',
    hold: 24,
    crates: [
      { id: 'metric', label: 'Agree what a good draft is', days: 1, need: 'The share of drafts sent with light edits, and handle time against today. That is how you know it helps.' },
      { id: 'access', label: 'Access past tickets and the help centre', days: 2, need: 'The drafts are built from help articles and judged against past replies.' },
      { id: 'kb', label: 'Index the help centre articles', days: 3, need: 'Drafts have to quote Lumen\'s own answers, not the model\'s guesses.', after: { access: 'You need the articles before you can index them.' } },
      { id: 'set', label: 'Pick 150 past tickets with replies', days: 3, need: 'Real tickets with the replies agents sent are your test set.', after: { access: 'The tickets live in the system you need access to.' } },
      { id: 'prompt', label: 'Build the draft-reply prompt', days: 4, need: 'The copilot itself.', after: { kb: 'The prompt answers from the index.', metric: 'Know what a good draft is before you write the prompt that makes them.' } },
      { id: 'eval', label: 'Score drafts on the 150 tickets', days: 2, need: 'Check the drafts against what agents actually sent before agents see them.', after: { set: 'The score needs the test set.', prompt: 'You need drafts to score.' } },
      { id: 'pilot', label: 'Pilot with ten agents for a week', days: 5, need: 'Real agents on real tickets tell you what the test set can\'t.', after: { eval: 'Don\'t pilot drafts you haven\'t scored.' } },
      { id: 'send', label: 'Let the copilot send replies itself', days: 3, tag: 'decision', why: 'Sending with no agent changes who answers customers. That is the support director\'s call, and the ask was drafts.' },
      { id: 'voice', label: 'Voice support in six languages', days: 6, tag: 'scope', why: 'The ask is written tickets. Voice in six languages is its own project with its own data.' },
      { id: 'cache', label: 'Cache replies to save tokens', days: 3, tag: 'premature', why: 'At pilot volume the cost is small. Optimise once you know real traffic.' },
    ],
    ref: ['metric', 'access', 'kb', 'set', 'prompt', 'eval', 'pilot'],
  },
  {
    id: 'claims', level: 1, company: 'Ridgeline Insurance', job: 'Summarise claim files for adjusters',
    brief: 'Adjusters spend the first hour of every claim reading the file. Ridgeline wants a one-page summary at the top of each claim, built from the forms, notes and photos already in it.',
    hold: 22,
    crates: [
      { id: 'metric', label: 'Agree the summary checklist', days: 1, need: 'Adjusters say which facts every summary must carry. That checklist is what you grade against.' },
      { id: 'access', label: 'Get access to claim files', days: 2, need: 'Every summary is built from the file.' },
      { id: 'ocr', label: 'Run OCR on scanned claim forms', days: 3, need: 'Half the forms are scans. Without a text layer the model reads blank pages.', after: { access: 'You can\'t scan files you can\'t open.' } },
      { id: 'set', label: 'Collect 100 adjuster summaries', days: 3, need: 'Summaries written by adjusters are the answer key.', after: { access: 'The summaries are in the claim files.' } },
      { id: 'prompt', label: 'Build the summary prompt', days: 4, need: 'The summariser itself.', after: { ocr: 'The prompt needs the text from the scans.', metric: 'Build to the checklist, not to a guess.' } },
      { id: 'eval', label: 'Score against the 100 summaries', days: 2, need: 'Measure facts missed and facts made up before adjusters trust it.', after: { set: 'The score needs the answer key.', prompt: 'You need summaries to score.' } },
      { id: 'ui', label: 'Show the summary in the claim screen', days: 3, need: 'Adjusters have to see it where they already work.', after: { eval: 'Show adjusters only what you have measured.' } },
      { id: 'payout', label: 'Decide claim payouts automatically', days: 5, tag: 'decision', why: 'Deciding payouts is the claims director\'s call and a regulated decision. The ask was a summary.' },
      { id: 'search', label: 'Rebuild the claims system search', days: 6, tag: 'scope', why: 'Search is a different project. The summary sits on a claim the adjuster already opened.' },
      { id: 'failover', label: 'Set up failover in two regions', days: 4, tag: 'premature', why: 'A pilot for twenty adjusters doesn\'t need two regions. Plan it before the company-wide launch.' },
    ],
    ref: ['metric', 'access', 'ocr', 'set', 'prompt', 'eval', 'ui'],
  },

  /* ---------- level 2: Loader ---------- */
  {
    id: 'nda', level: 2, company: 'Pellham and Ross', job: 'Flag risky clauses in incoming NDAs',
    brief: 'A law firm reviews about 60 incoming NDAs a week. The partners want each one checked against their playbook, with risky clauses flagged for an associate.',
    hold: 22,
    crates: [
      { id: 'playbook', label: 'Agree which clauses are risky', days: 2, need: 'The partners\' playbook defines risky. Without it, no one can say a flag is right.' },
      { id: 'access', label: 'Access the NDA inbox', days: 2, need: 'The NDAs arrive there.' },
      { id: 'split', label: 'Split NDAs into clauses', days: 3, need: 'Flags are per clause, so the documents have to be split first.', after: { access: 'You need the NDAs to split them.' } },
      { id: 'labels', label: 'Label 120 past NDAs by clause', days: 4, need: 'Labelled clauses tell you what the classifier misses.', after: { playbook: 'Labels follow the playbook; label before it exists and you label twice.', split: 'You label clauses, so split first.' } },
      { id: 'classify', label: 'Build the clause classifier', days: 4, need: 'The check itself.', after: { split: 'It reads one clause at a time.', playbook: 'It checks against the playbook.' } },
      { id: 'eval', label: 'Measure misses against the labels', days: 2, need: 'A missed risky clause is the costly mistake. Count those first.', after: { labels: 'Misses are counted against the labels.', classify: 'You need flags to count.' } },
      { id: 'route', label: 'Send flagged NDAs to an associate', days: 2, need: 'Flags only help once a lawyer sees them.', after: { eval: 'Don\'t route lawyers\' work through a check you haven\'t measured.' } },
      { id: 'redline', label: 'Auto-redline and send it back', days: 4, tag: 'decision', why: 'Sending changes to the other side speaks for the firm. The partners have to decide that, and v1 flags.' },
      { id: 'alltypes', label: 'Support every contract type', days: 6, tag: 'scope', why: 'The ask is NDAs. Leases and service agreements each need their own playbook.' },
      { id: 'polish', label: 'Tune the prompt for 2% more accuracy', days: 3, tag: 'premature', why: 'Before your first eval you don\'t know where you stand. Tune after you measure.' },
    ],
    ref: ['playbook', 'access', 'split', 'labels', 'classify', 'eval', 'route'],
  },
  {
    id: 'clinic', level: 2, company: 'Fernway Clinics', job: 'Answer patients\' appointment texts',
    brief: 'Front desks spend hours answering texts about bookings, moves and directions. Fernway wants an assistant to answer those texts, and to hand anything clinical to a nurse.',
    hold: 24,
    crates: [
      { id: 'access', label: 'Request access to scheduling', days: 3, need: 'Answers about bookings read the schedule. IT security reviews every new access, so it takes the longest to arrive.' },
      { id: 'metric', label: 'Agree containment and safety metrics', days: 1, need: 'The share answered without staff, and zero clinical questions answered by the bot.' },
      { id: 'rules', label: 'Write the hand-to-a-nurse rules', days: 2, need: 'Anything clinical goes to a person. Those rules come before the bot talks to patients.', after: { metric: 'The rules are how you hit the safety metric.' } },
      { id: 'texts', label: 'Collect 200 real patient texts', days: 2, need: 'Real texts, with the messy ones, are your test set.' },
      { id: 'flow', label: 'Build the reply flow', days: 5, need: 'The assistant itself.', after: { access: 'Replies read the schedule.', rules: 'The flow has to know when to hand off.' } },
      { id: 'eval', label: 'Test on the 200 texts', days: 3, need: 'Check every hand-off on real texts before patients see a reply.', after: { texts: 'The test needs the texts.', flow: 'You need replies to test.' } },
      { id: 'pilot', label: 'Pilot at one clinic', days: 4, need: 'One clinic shows what the texts missed.', after: { eval: 'Patients only see a tested flow.' } },
      { id: 'advice', label: 'Let it give medical advice', days: 3, tag: 'decision', why: 'Clinical advice needs the medical director\'s sign-off and a different safety case. Not v1.' },
      { id: 'avatar', label: 'An animated avatar for the chat', days: 4, tag: 'gold', why: 'It is a text message. Nobody asked for an avatar.' },
      { id: 'scale', label: 'Launch at all 50 clinics on day one', days: 5, tag: 'premature', why: 'Scale once one clinic works. Fifty at once multiplies every mistake.' },
    ],
    ref: ['access', 'metric', 'rules', 'texts', 'flow', 'eval', 'pilot'],
  },
  {
    id: 'kyc', level: 2, company: 'Quillfield Bank', job: 'Answer analysts\' questions from the KYC policy library',
    brief: 'Know-your-customer analysts search a library of policy documents many times a day. Quillfield wants answers with a citation to the policy and section.',
    hold: 24,
    crates: [
      { id: 'metric', label: 'Agree what a correct answer cites', days: 1, need: 'Right answer, current policy, exact section. That is what you grade.' },
      { id: 'access', label: 'Access the policy library', days: 2, need: 'Every answer comes from it.' },
      { id: 'current', label: 'Find which policy versions are current', days: 2, need: 'The library keeps old versions. An answer from a superseded policy is worse than no answer.', after: { access: 'You need the library to sort its versions.' } },
      { id: 'index', label: 'Index the current policies', days: 3, need: 'Answers search the index.', after: { current: 'Index only the current versions, or old rules come back as answers.' } },
      { id: 'set', label: 'Write 100 questions with answers', days: 3, need: 'Analysts write questions and the right citations. That is your test set.', after: { metric: 'The answers follow the agreed citation rule.' } },
      { id: 'rag', label: 'Build cited answers', days: 4, need: 'The assistant itself.', after: { index: 'It answers from the index.', metric: 'It cites the way you agreed.' } },
      { id: 'eval', label: 'Score answers and citations', days: 2, need: 'Wrong citations are the failure that hurts. Count them.', after: { set: 'The score needs the test set.', rag: 'You need answers to score.' } },
      { id: 'rollout', label: 'Roll out to one analyst team', days: 3, need: 'One team in real use finds what the test set missed.', after: { eval: 'Analysts only get measured answers.' } },
      { id: 'approve', label: 'Let it approve new customers', days: 4, tag: 'decision', why: 'Approving customers is a regulated decision for the bank\'s compliance head. The ask was answers for analysts.' },
      { id: 'translate', label: 'Translate policies into nine languages', days: 5, tag: 'scope', why: 'The analysts read English. Translation is a different project with its own review.' },
      { id: 'vector', label: 'Build our own vector database', days: 6, tag: 'premature', why: 'A few thousand pages fit easily in an off-the-shelf store. Build your own when you have a reason.' },
    ],
    ref: ['metric', 'access', 'current', 'index', 'set', 'rag', 'eval', 'rollout'],
  },

  /* ---------- level 3: Mate (the plan changes when you go to sail) ---------- */
  {
    id: 'returns', level: 3, company: 'Tallyhouse Retail', job: 'Sort product returns by reason',
    brief: 'Returns arrive with a free-text reason and sometimes a photo. Tallyhouse wants each one sorted by reason and sent to the right team: damage, wrong size, late delivery or fraud review.',
    hold: 28,
    crates: [
      { id: 'metric', label: 'Agree the reason list and metric', days: 1, need: 'Teams agree the reasons and how often a sort can be wrong.' },
      { id: 'access', label: 'Get access to returns data', days: 2, need: 'Every crate reads the returns.' },
      { id: 'labels', label: 'Label 300 past returns', days: 3, need: 'Your test set.', after: { access: 'The returns are in the system you need access to.' } },
      { id: 'sort', label: 'Build the reason sorter', days: 4, need: 'The job itself.', after: { metric: 'It sorts into the agreed reasons.', access: 'It reads the returns.' } },
      { id: 'eval', label: 'Measure the sorter', days: 2, need: 'Check it on the labels before teams get its work.', after: { labels: 'The eval needs the labels.', sort: 'You need sorts to measure.' } },
      { id: 'route', label: 'Route returns to each team', days: 3, need: 'Sorting only helps once returns reach the right team.', after: { eval: 'Don\'t route on an unmeasured sort.' } },
      { id: 'photos', label: 'Read photos on damage claims', days: 4, need: 'Photos help on damage claims.', cutWhy: 'Text alone sorts most returns. Photos can come in v2.', after: { sort: 'Photos add to the sorter; they don\'t replace it.' } },
      { id: 'report', label: 'Weekly reasons report', days: 3, need: 'The returns manager would like a weekly view.', cutWhy: 'Routing is the job. The report can wait for v2.', after: { sort: 'The report counts the sorter\'s output.' } },
      { id: 'refund', label: 'Auto-refund every return', days: 4, tag: 'decision', why: 'Refunding without a look is a fraud and money decision for the finance team. Not part of sorting.' },
      { id: 'shopbot', label: 'A chatbot for shoppers', days: 5, tag: 'scope', why: 'The ask is sorting returns that already arrived. A shopper chatbot is another project.' },
      { id: 'gpu', label: 'Rent a GPU cluster for the sorter', days: 6, tag: 'premature', why: 'A few hundred returns a day is light work. Buy capacity when traffic says so.' },
    ],
    ref: ['metric', 'access', 'labels', 'sort', 'eval', 'route', 'photos', 'report'],
    change: { who: 'Tallyhouse\'s operations lead', says: 'The holiday code freeze moved up two weeks. Whatever isn\'t live by then waits until January.', hold: 16, cut: ['photos', 'report'] },
  },
  {
    id: 'freight', level: 3, company: 'Northgate Logistics', job: 'Pull fields from shipping documents',
    brief: 'Clerks type 14 fields from each bill of lading into the company\'s order system. Northgate wants the fields pulled automatically, with a person checking the unsure ones.',
    hold: 26,
    crates: [
      { id: 'metric', label: 'Agree field accuracy targets', days: 1, need: 'Some fields can be wrong now and then; weights and hazard codes can\'t. Agree which is which.' },
      { id: 'access', label: 'Get access to the document inbox', days: 2, need: 'The documents arrive there.' },
      { id: 'samples', label: 'Gather 150 sample documents', days: 2, need: 'Real documents, with the bad scans, are the test set.', after: { access: 'The samples come from the inbox.' } },
      { id: 'ocr', label: 'Run OCR on the scans', days: 3, need: 'Most documents are photos or scans.', after: { access: 'You need the documents first.' } },
      { id: 'extract', label: 'Build the field extractor', days: 4, need: 'The job itself.', after: { ocr: 'It reads the OCR text.', metric: 'It is built to the agreed targets.' } },
      { id: 'eval', label: 'Measure each field\'s accuracy', days: 2, need: 'Per field, because a wrong weight costs more than a wrong reference.', after: { samples: 'Accuracy is measured on the samples.', extract: 'You need fields to measure.' } },
      { id: 'review', label: 'A review screen for unsure fields', days: 3, need: 'A person checks the fields the extractor isn\'t sure of.', after: { extract: 'It shows the extractor\'s output.' } },
      { id: 'erp', label: 'Write fields into the order system', days: 4, need: 'Fields have to land in the order system to save the typing.', after: { eval: 'Write only measured fields into the system of record.' } },
      { id: 'delays', label: 'Predict delivery delays', days: 5, tag: 'scope', why: 'Prediction is a different model with different data. The ask was pulling fields.' },
      { id: 'customs', label: 'Auto-file customs declarations', days: 4, tag: 'decision', why: 'Filing with customs is a legal act for Northgate\'s compliance team to decide on. Not v1.' },
      { id: 'alltypes', label: 'Support all 30 document types', days: 5, tag: 'gold', why: 'Bills of lading are the ask and most of the volume. Add types when they earn it.' },
    ],
    ref: ['metric', 'access', 'samples', 'ocr', 'extract', 'eval', 'review', 'erp'],
    change: { who: 'Northgate\'s IT manager', says: 'We\'ve frozen changes to the order system until next quarter. Send the ops team a file of fields instead, and you have eight fewer days.', hold: 18,
      drop: { erp: 'The order system is frozen until next quarter. A file export does the job for now.' },
      add: [{ id: 'export', label: 'Export a daily file for ops', days: 1, need: 'With the order system frozen, ops loads a daily file of fields instead.', after: { eval: 'Export only measured fields.' } }] },
  },
  {
    id: 'outages', level: 3, company: 'Saltmarsh Energy', job: 'Triage outage reports from the web form',
    brief: 'During storms thousands of outage reports arrive through a web form, and dispatchers read every one. Saltmarsh wants them triaged so downed lines and medical needs reach dispatch first.',
    hold: 24,
    crates: [
      { id: 'metric', label: 'Agree what counts as urgent', days: 1, need: 'Downed lines and medical equipment at home. Dispatch has to agree the list.' },
      { id: 'access', label: 'Get access to the outage system', days: 2, need: 'Reports land there.' },
      { id: 'labels', label: 'Label 250 storm reports', days: 3, need: 'Last winter\'s storm reports are your test set.', after: { access: 'The reports are in the outage system.' } },
      { id: 'triage', label: 'Build the triage model', days: 4, need: 'The job itself.', after: { metric: 'It sorts to the agreed urgent list.', access: 'It reads the reports.' } },
      { id: 'eval', label: 'Check every missed urgent report', days: 2, need: 'A missed downed line is the failure that matters. Read every miss.', after: { labels: 'Misses are found against the labels.', triage: 'You need triage to check.' } },
      { id: 'dispatch', label: 'Send urgent reports to dispatch', days: 3, need: 'Triage only helps once urgent reports jump the queue.', after: { eval: 'Dispatch only gets measured triage.' } },
      { id: 'sms', label: 'Text customers a reply', days: 3, need: 'Customers like to hear their report arrived.', cutWhy: 'Nice for customers, but getting urgent reports to dispatch is the job. Texts can come in v2.', after: { triage: 'The reply says how the report was triaged.' } },
      { id: 'map', label: 'An outage map overlay', days: 4, need: 'Dispatch would like reports on a map.', cutWhy: 'Dispatch already has a map. The overlay can wait.', after: { triage: 'It maps triaged reports.' } },
      { id: 'weather', label: 'Predict outages from weather', days: 5, tag: 'scope', why: 'Forecasting outages is a separate model and a separate project. The ask is reports that already came in.' },
      { id: 'close', label: 'Let it close reports itself', days: 3, tag: 'decision', why: 'Closing a report tells a customer their power is handled. Dispatch has to decide that.' },
      { id: 'form', label: 'Redesign the web form', days: 4, tag: 'gold', why: 'The form works. The ask is reading what comes through it.' },
    ],
    ref: ['metric', 'access', 'labels', 'triage', 'eval', 'dispatch', 'sms', 'map'],
    change: { who: 'Saltmarsh\'s head of dispatch', says: 'Storm season starts two weeks early this year. We need triage live before the first storm, not everything else.', hold: 17, cut: ['sms', 'map'] },
  },

  /* ---------- level 4: Harbour master (a hidden dependency, and changes) ---------- */
  {
    id: 'priorauth', level: 4, company: 'Orchard Health Plan', job: 'Draft prior-authorization letters for nurses',
    brief: 'Nurses write about 900 prior-authorization letters a week from the same few fields. Orchard wants each letter drafted for a nurse to check and send.',
    hold: 22,
    crates: [
      { id: 'metric', label: 'Agree what a correct letter is', days: 1, need: 'Right fields, right codes, right reason. Nurses say what they check.' },
      { id: 'access', label: 'Request access to member data', days: 3, need: 'Letters are built from member and claim data, and access reviews take time.' },
      { id: 'set', label: 'Collect 100 approved letters', days: 2, need: 'Letters nurses already sent are the answer key.', after: { access: 'They are stored with member data.' } },
      { id: 'draft', label: 'Build the letter drafter', days: 5, need: 'The job itself.', after: { access: 'It reads member data.', metric: 'It writes to the agreed checklist.' } },
      { id: 'signoff', label: 'Get the template signed off', days: 2, need: 'Letters to members go through a template review.' },
      { id: 'eval', label: 'Compare drafts to the 100 letters', days: 2, need: 'Measure before nurses rely on it.', after: { set: 'The comparison needs the answer key.', draft: 'You need drafts to compare.' } },
      { id: 'pilot', label: 'Pilot with five nurses', days: 4, need: 'Real letters in real use.', after: { eval: 'Nurses get measured drafts only.' } },
      { id: 'deny', label: 'Auto-deny requests that miss criteria', days: 3, tag: 'decision', why: 'A denial is a clinical decision with appeal rights. Orchard\'s medical director decides that, not a drafter.' },
      { id: 'chat', label: 'A chat assistant for members', days: 5, tag: 'scope', why: 'Members aren\'t the users here. Nurses are.' },
      { id: 'distil', label: 'Distil it into a small model', days: 6, tag: 'premature', why: 'You don\'t know the cost or speed is a problem yet. Make it right first.' },
    ],
    ref: ['metric', 'access', 'set', 'draft', 'signoff', 'eval', 'pilot'],
    hidden: { crate: 'pilot', after: 'signoff', why: 'Compliance reviews every letter template, and no letter reaches a member before they sign off. The pilot sends real letters.' },
    asks: [
      { q: 'Who has to approve a letter before it goes out?', says: 'Compliance reviews every letter template, and nothing reaches a member until they sign it off. Even a pilot.', reveals: true },
      { q: 'How many letters a week, and from where?', says: 'About 900, and most come from three big clinics.', reveals: false },
      { q: 'Which fields go in a letter?', says: 'Member, provider, codes and the reason. The same six fields every time.', reveals: false },
    ],
  },
  {
    id: 'crew', level: 4, company: 'Kestrel Air', job: 'Answer cabin crew questions from the crew manual',
    brief: 'Cabin crew look things up in an 800-page manual on their tablets. Kestrel wants cited answers to their questions about procedures and rules.',
    hold: 26,
    crates: [
      { id: 'metric', label: 'Agree what a right answer cites', days: 1, need: 'The rule, the page, and no guessing when the manual is silent.' },
      { id: 'access', label: 'Get the manual and its updates', days: 2, need: 'Every answer comes from the manual.' },
      { id: 'addenda', label: 'Collect each base\'s addendum', days: 2, need: 'Some bases have their own pages.' },
      { id: 'index', label: 'Index the manual', days: 3, need: 'Answers search the index.', after: { access: 'You need the manual to index it.' } },
      { id: 'set', label: 'Write 120 crew questions', days: 3, need: 'Crew questions with the right page are your test set.', after: { metric: 'Answers follow the agreed rule.' } },
      { id: 'qa', label: 'Build cited answers', days: 4, need: 'The assistant itself.', after: { index: 'It answers from the index.' } },
      { id: 'eval', label: 'Score the answers', days: 2, need: 'Wrong safety answers are the failure that matters. Count them.', after: { set: 'The score needs the test set.', qa: 'You need answers to score.' } },
      { id: 'tablet', label: 'Put it in the crew tablet app', days: 3, need: 'Crew have to find it where they already look.', after: { eval: 'Crew only get measured answers.' } },
      { id: 'offline', label: 'Offline mode for flights', days: 4, need: 'Crew would like it in the air.', cutWhy: 'Crew can ask before boarding. Offline can come in v2.', after: { qa: 'Offline packs the same answers.' } },
      { id: 'thumbs', label: 'Thumbs up and down in the app', days: 2, need: 'Feedback from crew.', cutWhy: 'Useful, but the pilot can collect feedback in a form for now.', after: { tablet: 'The buttons live in the app.' } },
      { id: 'swap', label: 'Let it swap crew shifts', days: 3, tag: 'decision', why: 'Shift swaps follow union rules. The union and crew scheduling have to agree to any change.' },
      { id: 'pax', label: 'A chatbot for passengers', days: 5, tag: 'scope', why: 'Passengers aren\'t the users, and the manual isn\'t for them.' },
      { id: 'embed', label: 'Train our own embedding model', days: 5, tag: 'premature', why: 'An off-the-shelf model handles one manual well. Train your own if the eval shows it can\'t.' },
    ],
    ref: ['metric', 'access', 'addenda', 'index', 'set', 'qa', 'eval', 'tablet', 'offline', 'thumbs'],
    hidden: { crate: 'index', after: 'addenda', why: 'Each base\'s addendum overrides the main manual where they disagree. Index without them and crew get the wrong rule for their base.' },
    asks: [
      { q: 'Is the manual the same at every base?', says: 'No. Each base has an addendum, and the addendum wins where they disagree. Most crew don\'t know that.', reveals: true },
      { q: 'Do crew have their phones on duty?', says: 'Tablets, yes. Phones stay in bags.', reveals: false },
      { q: 'How often does the manual change?', says: 'A new edition every quarter, with bulletins in between.', reveals: false },
    ],
    change: { who: 'Kestrel\'s crew union rep', says: 'We want a trial before the summer schedule, and that\'s two weeks earlier than you planned.', hold: 20, cut: ['offline', 'thumbs'] },
  },
  {
    id: 'county', level: 4, company: 'Bramble County', job: 'Help caseworkers find the right benefit rule',
    brief: 'County caseworkers look up eligibility rules in a long handbook while a resident waits. The county wants a rule finder that cites the handbook section.',
    hold: 28,
    crates: [
      { id: 'metric', label: 'Agree what a right answer is', days: 1, need: 'The rule, the section, and "ask a supervisor" when the handbook doesn\'t say.' },
      { id: 'handbook', label: 'Gather the current handbook', days: 2, need: 'Every answer comes from it.' },
      { id: 'hosting', label: 'Set up hosting on county servers', days: 4, need: 'Somewhere for the rule finder to run.' },
      { id: 'set', label: 'Write 100 case questions', days: 3, need: 'Questions with caseworkers\' answers are the test set.', after: { metric: 'Answers follow the agreed rule.' } },
      { id: 'finder', label: 'Build the rule finder', days: 5, need: 'The job itself.', after: { handbook: 'It answers from the handbook.' } },
      { id: 'eval', label: 'Score it on the 100 questions', days: 2, need: 'Wrong eligibility answers hurt residents. Count them.', after: { set: 'The score needs the test set.', finder: 'You need answers to score.' } },
      { id: 'pilot', label: 'Pilot in one office', days: 3, need: 'One office in real use.', after: { eval: 'Caseworkers only get measured answers.' } },
      { id: 'guide', label: 'A one-page guide for caseworkers', days: 1, need: 'Each office\'s trainer wants a page to hand out.', after: { finder: 'The guide shows the finished tool.' } },
      { id: 'letters', label: 'Draft letters to residents', days: 4, need: 'Caseworkers would like letters drafted too.', cutWhy: 'Finding the rule is the job. Letters can come in v2.', after: { finder: 'Letters quote the rule it finds.' } },
      { id: 'decide', label: 'Decide eligibility automatically', days: 4, tag: 'decision', why: 'Eligibility is a legal decision for caseworkers and the county board. The ask was finding rules.' },
      { id: 'public', label: 'A chatbot on the county website', days: 5, tag: 'scope', why: 'Residents aren\'t the users here, and a public bot needs its own review.' },
      { id: 'stream', label: 'Stream every answer in real time', days: 3, tag: 'premature', why: 'Answers take a second or two. Speed it up if caseworkers say it is slow.' },
    ],
    ref: ['metric', 'handbook', 'hosting', 'set', 'finder', 'eval', 'pilot', 'guide', 'letters'],
    hidden: { crate: 'finder', after: 'hosting', why: 'Case notes can\'t leave the county\'s network under its data agreement, so the finder has to be built where it will run.' },
    asks: [
      { q: 'Can case notes leave the county\'s network?', says: 'No. Case notes stay on county servers; it\'s in our data agreement. Anything that reads them runs here.', reveals: true },
      { q: 'Which benefits come up most?', says: 'Housing and food help, about seven in ten questions.', reveals: false },
      { q: 'Who trains the caseworkers?', says: 'A trainer in each office. They\'d like a one-page guide.', reveals: false },
    ],
    change: { who: 'the county administrator', says: 'The board moved the demo up three weeks. Show them the rule finder working in one office.', hold: 21, cut: ['letters'] },
  },
];
export const puzzleById = id => PUZZLES.find(p => p.id === id) || null;
export const levelPuzzles = n => PUZZLES.filter(p => p.level === n);

/* ---------- one puzzle ---------- */
const days = (p, ids) => ids.reduce((n, id) => n + (crateOf(p, id)?.days || 0), 0);
// Every crate this puzzle can show, including ones a change adds.
export const allCrates = p => [...p.crates, ...((p.change && p.change.add) || [])];
export const crateOf = (p, id) => allCrates(p).find(c => c.id === id) || null;
export const isDecoy = c => !!c.tag;
// The crates the dock shows: before a change, the puzzle's own; after it, plus any it adds.
export const dockCrates = (p, changed) => (changed ? allCrates(p) : p.crates.slice());
export const holdOf = (p, changed) => (changed && p.change ? p.change.hold : p.hold);
// Crates that must sail: every core crate, less what a change cuts or drops, plus what it adds.
export function required(p, changed) {
  const ch = changed && p.change, cut = new Set([...(ch?.cut || []), ...Object.keys(ch?.drop || {})]);
  return allCrates(p).filter(c => !isDecoy(c) && (ch ? !cut.has(c.id) : !(p.change?.add || []).some(a => a.id === c.id))).map(c => c.id);
}
// The reference loading order after a change: the original order less cut and dropped crates, then the added ones.
export function refOrder(p, changed) {
  if (!changed || !p.change) return p.ref.slice();
  const ch = p.change, gone = new Set([...(ch.cut || []), ...Object.keys(ch.drop || {})]);
  return [...p.ref.filter(id => !gone.has(id)), ...(ch.add || []).map(c => c.id)];
}
// Each crate's dependencies: the ones written on it, plus the hidden one.
export function depsOf(p, id) {
  const c = crateOf(p, id); const out = Object.entries(c?.after || {}).map(([on, why]) => ({ on, why, hidden: false }));
  if (p.hidden && p.hidden.crate === id) out.push({ on: p.hidden.after, why: p.hidden.why, hidden: true });
  return out;
}
export const loadDays = (p, ids) => days(p, ids);
// Can the ship sail with this load? Something aboard, and it fits the hold.
export function canSail(p, ids, changed) { return ids.length > 0 && days(p, ids) <= holdOf(p, changed); }

// Judge a load. ids: crate ids in loading order. Each mistake teaches: what you did, and why it matters.
//   decoy   - a decoy aboard (gold-plating, out of scope, premature, a customer decision)
//   dropped - a crate the change blocked is still aboard
//   missing - a crate v1 needs was left on the dock
//   order   - a crate went in before one it needs (hidden: true for the dependency only the dock hand knew)
export function judgeLoad(p, ids, changed = false) {
  const load = ids.filter((id, i) => crateOf(p, id) && ids.indexOf(id) === i);
  const at = new Map(load.map((id, i) => [id, i]));
  const need = required(p, changed), mistakes = [];
  const drop = (changed && p.change?.drop) || {};
  for (const id of load) {
    const c = crateOf(p, id);
    if (isDecoy(c)) mistakes.push({ kind: 'decoy', id, label: c.label, tag: c.tag, tagName: TAGS[c.tag], why: c.why });
    else if (drop[id]) mistakes.push({ kind: 'dropped', id, label: c.label, why: drop[id] });
  }
  for (const id of need) if (!at.has(id)) { const c = crateOf(p, id); mistakes.push({ kind: 'missing', id, label: c.label, why: c.need }); }
  for (const id of load) {
    for (const d of depsOf(p, id)) {
      if (!at.has(d.on) || at.get(d.on) < at.get(id)) continue;
      mistakes.push({ kind: 'order', id, on: d.on, label: crateOf(p, id).label, onLabel: crateOf(p, d.on).label, why: d.why, hidden: d.hidden });
    }
  }
  const used = days(p, load), hold = holdOf(p, changed);
  const stars = mistakes.length === 0 ? 3 : mistakes.length === 1 ? 2 : 1;
  return { mistakes, stars, cleared: stars >= 2, days: used, hold, over: used > hold, load };
}

/* ---------- saved state ---------- */
const fresh = () => ({ best: {}, tries: 0, drill: { tries: 0, best: 0 } });
export const DOCKS = fresh();
export function loadDocks() {
  const s = store.get('docks', null);
  Object.assign(DOCKS, fresh());
  if (s && typeof s === 'object') {
    if (s.best && typeof s.best === 'object') for (const [id, v] of Object.entries(s.best)) if (puzzleById(id)) DOCKS.best[id] = Math.max(0, Math.min(3, v | 0));
    DOCKS.tries = Math.max(0, s.tries | 0);
    if (s.drill && typeof s.drill === 'object') DOCKS.drill = { tries: Math.max(0, s.drill.tries | 0), best: Math.max(0, Math.min(DRILL_N, s.drill.best | 0)) };
  }
  return DOCKS;
}
const save = () => store.set('docks', DOCKS);
export function resetDocks() { Object.assign(DOCKS, fresh()); store.del('docks'); }
loadDocks();

export const starsFor = id => DOCKS.best[id] || 0;
export const totalStars = () => PUZZLES.reduce((n, p) => n + starsFor(p.id), 0);
export const maxStars = () => PUZZLES.length * 3;
export const clearedCount = () => PUZZLES.filter(p => starsFor(p.id) >= 2).length;
// A level opens once you've cleared (2+ stars) two jobs of the level before it. Level 1 is always open.
export function levelOpen(n) {
  if (n <= 1) return true;
  return levelPuzzles(n - 1).filter(p => starsFor(p.id) >= 2).length >= 2;
}
export const puzzleOpen = p => !!p && levelOpen(p.level);
export function docksLine() {
  const c = clearedCount();
  return c ? `${c} of ${PUZZLES.length} ships sailed with two stars or more.` : `${PUZZLES.length} customer jobs to load, in ${LEVELS.length} levels.`;
}
// The next job worth playing: the first open one under three stars.
export function nextPuzzle(afterId) {
  const open = PUZZLES.filter(puzzleOpen);
  const from = afterId ? open.findIndex(p => p.id === afterId) + 1 : 0;
  return [...open.slice(from), ...open.slice(0, from)].find(p => starsFor(p.id) < 3 && p.id !== afterId) || null;
}

// Record a sailed ship: keeps the best stars, counts toward Decomposition on the skill map.
export function finishLoad(id, ids, changed = false) {
  const p = puzzleById(id); if (!p) return null;
  const out = judgeLoad(p, ids, changed);
  const before = starsFor(id);
  out.best = out.stars > before;
  out.wasOpen = LEVELS.map(l => levelOpen(l.n));
  DOCKS.best[id] = Math.max(before, out.stars);
  DOCKS.tries++;
  save();
  out.opened = LEVELS.filter((l, i) => !out.wasOpen[i] && levelOpen(l.n)).map(l => l.n);
  const right = 3 - Math.min(3, out.mistakes.length);
  recordDrill({ kind: 'decomp', seed: PUZZLES.indexOf(p) + 1 }, right, 3, { misses: out.mistakes.map(m => `${m.kind}:${m.id}`) });
  return out;
}

/* ---------- First Crate: which of two loads first? ---------- */
// Every pair where one crate is written as needing the other, from every job (hidden ones too, with the reason).
export function crateRules() {
  const out = [];
  for (const p of PUZZLES) for (const c of allCrates(p)) for (const d of depsOf(p, c.id)) out.push({ pid: p.id, company: p.company, job: p.job, first: d.on, then: c.id, firstLabel: crateOf(p, d.on).label, thenLabel: c.label, why: d.why });
  return out;
}
function shuffleIdx(r, n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// Eight questions from eight different jobs where it can. Each shows two crates; `answer` is the index of the first.
export function drillSet(seed) {
  const r = rng(seed), rules = crateRules(), order = shuffleIdx(r, rules.length).map(i => rules[i]);
  const picked = [], jobs = new Set();
  for (const q of order) if (picked.length < DRILL_N && !jobs.has(q.pid)) { jobs.add(q.pid); picked.push(q); }
  for (const q of order) if (picked.length < DRILL_N && !picked.includes(q)) picked.push(q);
  return picked.map(q => { const flip = r() < 0.5; return { ...q, options: flip ? [q.thenLabel, q.firstLabel] : [q.firstLabel, q.thenLabel], answer: flip ? 1 : 0 }; });
}
export function finishDrill(seed, picks, secs = 0) {
  const qs = drillSet(seed);
  const res = qs.map((q, i) => ({ ...q, picked: picks[i], ok: picks[i] === q.answer }));
  const right = res.filter(x => x.ok).length;
  const best = right > DOCKS.drill.best;
  DOCKS.drill.tries++; DOCKS.drill.best = Math.max(DOCKS.drill.best, right);
  save();
  recordDrill({ kind: 'decomp', seed }, right, qs.length, { misses: res.filter(x => !x.ok).map(x => `${x.pid}:${x.then}`) });
  return { res, right, total: qs.length, best, secs, fast: secs > 0 && secs < 6 * qs.length };
}

export function newSeed() { return ((Date.now() ^ (Math.random() * 4294967296)) >>> 0) || 1; }
