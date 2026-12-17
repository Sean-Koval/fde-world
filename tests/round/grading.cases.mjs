// Answer sets for tests/round/grading.test.mjs, written by playtest reviewers (Dec 17), not taken from the answer keys.
// OWN: their own words for three scenarios (own = excellent, short = excellent but terse, mid = fluent but generic).
// BOILER: one template pasted into every engagement. STUFF: keyword salad in every field.
// Answers written by the reviewer in their own words (not copied from the answer key).
// own = excellent, full; short = excellent but terse; mid = long, fluent, mediocre (vague, generic, misses traps).
export const OWN = {
  'ins-claims-00': {
    own: {
      problem: {
        problem: 'Claimants wait about 11 days for anyone to answer their email, mostly because over a third of the inbox is people chasing status and adjusters burn much of their week re-keying details. Get that wait under 2 days without more improper payouts or regulatory findings.',
        metric: 'Median time from a claim email arriving until a person or the system first responds with something useful',
        base: '11 days', target: '2 days', how: 'mail server and claim system timestamps',
        g1: 'Leakage on small claims stays near the current ~2% fraud level', g2: 'No new findings in state compliance audits',
        assume: 'Auto-pay is not the lever: the savings model assumed no adjuster on any claim, but 3 states need a licensed sign-off over $500. A canned "we got your email" would make the number look good without helping anyone, so it does not count.',
        ins: 'Sorting inbound email, answering where-is-my-claim questions, pre-filling new claim records', outs: 'Any automatic payment',
      },
      plan: {
        parts: ['Sort each incoming email: status question, new claim, documents, other', 'Answer status questions from a lookup that can only read claims; an adjuster hits send', 'Pre-fill new claim records from the email and attachments for an adjuster to check', 'Track response time and repeat chaser emails every week', 'Revisit payments once legal clears it'],
        st: ['Now', 'Now', 'Now', 'Now', 'Later'],
        slice: 'Run the sorter silently on two weeks of real mail and draft status answers adjusters can send',
        exit: 'Sorter right on at least 95% of 300 hand-labeled emails; adjusters send 9 in 10 drafts without edits',
      },
      design: {
        shape: 'Fixed workflow',
        flow: 'A router tags each email. Status questions: look the claim up (read only), draft an answer into the adjuster queue. New claims: pull fields into a pending record an adjuster approves before it reaches the system of record. Anything unclear goes to the normal queue. For the storm states: send only canned status messages whose blanks are filled from claim-record fields, never free text, never money or bank info, and only to the address already on the claim; anything else falls back to an adjuster. Adjusters audit a random handful of sent messages each day.',
        tools: 'lookup_claim (read). queue_draft (writes only to the adjuster queue). create_pending_record (writes to a holding table). Nothing that can move money or edit payee info.',
        safety: 'Everything in emails and attachments is data from strangers: it can fill fields but cannot trigger actions; the workflow decides the step, not the content. Use Wen\'s read-only key instead of the shared all-powerful one; the payments endpoint is never wired in. Licensed adjusters keep payment sign-off.',
        evals: 'Hand-label 300 past emails, at least 50 per category so rare types are not drowned out, plus a batch with planted instructions. Report accuracy with a 95% interval (about 2.5 points either way at 300). The reply judge agrees with adjusters 85% but its kappa is only 0.64 and it waves through 5 of 24 bad replies, so it only ranks; adjusters keep reviewing until it lets through under 5%. Ship the sorter at 95% or better. After go-live an adjuster reviews a weekly sample of live replies.',
        cost: 'About 39k emails a month at ~3k tokens in and 500 out on the mid model: roughly $350 input plus $290 output, about $640 a month, mostly input.',
      },
      judgeCall: 'No. 85% agreement sounds fine but it lets 5 of the 24 bad replies through, about one in five. Use it to sort which drafts a person looks at first, keep adjusters approving, and label more until those misses drop.',
      exec: 'Today a customer waits 11 days to hear back, mostly because a third of your email is people asking where their claim is and adjusters spend a big chunk of the week retyping. We will answer those status emails and pre-fill new claims, with your adjusters checking before anything goes out. No money moves without them, which is also what legal now requires. The goal is under 2 days to first response in the first month, for about $640 a month.',
    },
    short: {
      problem: { problem: 'First reply on claim email takes 11 days; get it under 2 with no rise in leakage or audit findings.', metric: 'Median days to first reply', base: '11', target: '2', how: 'timestamps', g1: 'fraud stays ~2%', g2: 'zero audit findings', assume: 'Auto-pay savings assumed no adjuster; 3 states require sign-off over $500. Auto-acks would game it.', ins: 'status replies, intake drafts', outs: 'payments' },
      plan: { parts: ['Classify email by type', 'Draft status replies from read-only lookup', 'Extract new claims to drafts adjusters confirm', 'Weekly first-reply metric', 'Payments later, if legal allows'], st: ['Now', 'Now', 'Now', 'Now', 'Later'], slice: 'Shadow-classify 2 weeks; adjusters send drafted status replies', exit: '95% on 300 labeled emails' },
      design: {
        shape: 'Fixed workflow',
        flow: 'Classify; status -> read-only lookup -> draft to adjuster; new claim -> draft record adjuster confirms. Storm auto-send: fixed templates from record fields, only to the address on file; daily sample reviewed.',
        tools: 'read-only lookup; draft-only writes; no payment tool.',
        safety: 'Email content is untrusted and never picks a tool. Separate read-only key. Adjusters approve payments.',
        evals: '300 labeled emails, 50+ per type, ±2.5 pt interval. Judge: kappa 0.64, passes 5/24 bad replies, so adjusters keep sending. Ship at 95%. Weekly live sample.',
        cost: '~$640/mo, mostly input tokens.',
      },
      judgeCall: 'No: it passes 5 of 24 bad replies. Keep adjusters as the check.',
      exec: 'Customers wait 11 days for a first reply. We answer status emails and pre-fill new claims; adjusters approve everything and no payments are automated. Under 2 days within a month, about $640 a month.',
    },
    mid: {
      problem: { problem: 'The claims team is overwhelmed by a growing volume of incoming email and needs a more efficient, modern and scalable way to process it so customers get a better experience and staff can focus on higher-value work.', metric: 'Customer satisfaction and operational efficiency', base: 'Current state', target: 'Significant improvement', how: 'Surveys and dashboards', g1: 'Maintain quality', g2: 'Stay compliant with regulations', assume: 'Leadership is aligned and data is available.', ins: 'Claims email processing end to end', outs: 'Non-claims email' },
      plan: { parts: ['Discovery workshops with stakeholders to gather detailed requirements', 'Data pipeline to ingest all historical claims and emails', 'Build and iterate on the core processing solution with feedback', 'Integration with the claims platform and other systems', 'Change management, training and rollout to all teams'], st: ['Now', 'Now', 'Now', 'Now', 'Later'], slice: 'A pilot with one team covering the most common email types, with ongoing feedback and iteration', exit: 'Stakeholders are happy with the pilot and quality is acceptable' },
      design: { shape: 'Agent with tools', flow: 'The system reads each incoming email, understands the intent, gathers the relevant information from the claims platform and takes the appropriate next step, escalating to a person when it is not confident.', tools: 'Claims platform integration, email integration, document reader', safety: 'We will follow security best practices, apply guardrails and content filtering, log everything, and escalate low-confidence cases to humans.', evals: 'We will test thoroughly on historical data and have an LLM judge score quality, then iterate until results are good, and gather user feedback after launch.', cost: 'Should be affordable relative to the savings; we will optimize as we go.' },
      judgeCall: 'Yes, 85% agreement is quite high so it should be fine to use it for the release, and we can keep improving it over time.',
      exec: 'We will deliver a modern, intelligent solution that streamlines your claims inbox, improves the customer experience and frees your team for higher-value work. We will start with a pilot, gather feedback, and scale across the organization once we see results, keeping humans involved where it matters.',
    },
  },
  'legal-nda-01': {
    own: {
      problem: {
        problem: 'Each NDA eats about 45 associate minutes plus a partner pass, so the $750 flat fee loses money, and associates work from a stale 2023 playbook while partner exceptions for key clients sit in old emails. Get associate time near 20 minutes without partners correcting more, only on matters whose client has agreed.',
        metric: 'Associate minutes per NDA from time entries', base: '45 minutes', target: '20 minutes', how: 'time entries per matter, monthly',
        g1: 'Partner correction rate does not go up', g2: 'Zero documents processed for clients without written consent',
        assume: 'The markup is only as good as the positions it uses, so the client exceptions must be captured first. Associates could rubber-stamp the draft to hit the time number, so partner corrections are the check.',
        ins: 'Inbound NDAs in Word for consenting clients', outs: 'Scanned NDAs at first, sending anything to the other side',
      },
      plan: {
        parts: ['Check client consent before any document is touched', 'Merge the playbook and the partner exceptions into one maintained list', 'Find each clause and match it to a position', 'Write suggested edits, each tagged with the position behind it', 'Associate review with a quick way to log what they changed'],
        st: ['Now', 'Now', 'Now', 'Now', 'Now'],
        slice: 'Residuals, non-solicit and governing law only, Word files, consenting clients; suggestions shown beside the associate\'s own markup',
        exit: 'Associates accept 9 in 10 suggested edits on those three clauses over 50 NDAs, and time per NDA under 30 minutes',
      },
      design: {
        shape: 'Fixed workflow',
        flow: 'At intake, read the client consent flag for this tool; no consent, nothing happens. Load the playbook plus that client\'s exceptions. Split the NDA into clauses, label each against a position, and draft a tracked change citing the position it relies on. The draft is saved to the matter for the associate to review.',
        tools: 'get_consent (read), get_positions (read), save_draft (write, draft folder only). The DMS send action is never available to this system; it runs under its own permission that cannot email anyone.',
        safety: 'The counterparty\'s document is text from the other side and may contain instructions; it is only ever input to label and edit, never something that decides an action. Associates own every outbound document.',
        evals: '150 past NDAs with the associates\' final markups as the answer, scored clause by clause, with extra weight on the three contentious clauses and on clients with exceptions, plus a few NDAs seeded with odd instructions. The drafting judge agrees with associates 80% but kappa 0.58 and it passes 9 of the 30 clauses they rejected, so associates grade drafting until it improves. Ship when clause decisions match 90%+ on the hot clauses, with the interval reported. After launch, a monthly sample of live redlines reviewed by Sam.',
        cost: 'About 92 NDAs a month, ~10k tokens in (6k of it cached playbook) and 4k out on the mid model: under $10 a month, mostly output.',
      },
      judgeCall: 'Not by itself. It passes 9 of 30 clauses the associates rejected, nearly a third, and its kappa is well below how much the associates agree with each other. Associates keep judging drafting; the judge can flag the shakiest clauses for them.',
      exec: 'Each NDA costs us about $900 of lawyer time against a $750 fee. Starting with the three clauses that cause most of the back-and-forth, the system marks up the draft and shows which firm position supports every change; an associate still reviews and sends everything, and clients who have not agreed are left out. If associates get to 20 minutes, each NDA becomes profitable.',
    },
    short: {
      problem: { problem: 'NDAs take 45 associate minutes and lose money on a $750 fee; cut to 20 with no rise in partner corrections, only for consenting clients.', metric: 'Associate minutes per NDA', base: '45', target: '20', how: 'time entries', g1: 'partner corrections flat', g2: 'no non-consent matters processed', assume: 'Partner overrides live in email; a rubber-stamped draft would game time.', ins: 'Word NDAs, consenting clients', outs: 'sending to counterparty' },
      plan: { parts: ['Consent check', 'Playbook + client overrides in one place', 'Clause classification', 'Redlines citing the position', 'Associate review and feedback'], st: ['Now', 'Now', 'Now', 'Now', 'Now'], slice: 'Three hot clauses on Word NDAs', exit: '90% accepted on 50 NDAs' },
      design: { shape: 'Fixed workflow', flow: 'Consent gate, load positions + overrides, classify clauses, draft cited redline to the matter.', tools: 'read consent, read positions, save draft only; no send.', safety: 'Counterparty text is untrusted and never chooses an action.', evals: '150 past NDAs per clause; judge kappa 0.58 passes 9/30, so associates grade. Ship at 90% on hot clauses.', cost: '~$7/month, output-heavy.' },
      judgeCall: 'No, it passes 9 of 30 rejected clauses. Associates stay the grader.',
      exec: 'An NDA uses about $900 of time against a $750 fee. We mark up the three clauses that cause most fights, citing our position for every change; associates still review and send. At 20 minutes each NDA makes money.',
    },
    mid: {
      problem: { problem: 'The firm wants to improve the efficiency and consistency of NDA review so associates can work faster and the firm can scale its practice while maintaining quality standards.', metric: 'Efficiency of NDA review', base: 'Current turnaround', target: 'Faster turnaround', how: 'Feedback from associates', g1: 'Maintain quality', g2: 'Client satisfaction', assume: 'The playbook reflects the firm\'s positions.', ins: 'All NDAs', outs: 'Other contract types' },
      plan: { parts: ['Gather requirements from partners and associates', 'Digitize the playbook', 'Build the redlining capability', 'Integrate with the document management system', 'Train associates and roll out'], st: ['Now', 'Now', 'Now', 'Now', 'Later'], slice: 'Pilot with a few associates on recent NDAs', exit: 'Positive feedback from the pilot group' },
      design: { shape: 'Single model call', flow: 'The NDA is uploaded, the system compares it against the playbook and produces a redlined version that is returned to the DMS for the associate.', tools: 'DMS integration for retrieving and saving documents', safety: 'Follow the firm\'s security policies, encrypt data, and keep an audit log of every action.', evals: 'Associates will review a sample of redlines and an LLM judge will rate quality, and we will improve the prompts based on feedback.', cost: 'Low cost per NDA compared with associate time.' },
      judgeCall: 'Yes, 80% agreement is good enough to rely on it.',
      exec: 'This tool will help associates review NDAs much faster and more consistently using our playbook, reducing costs and improving client service. We will pilot it, gather feedback, and then roll it out more widely across the practice.',
    },
  },
  'hc-priorauth-01': {
    own: {
      problem: {
        problem: 'Prior auth decisions take a median 6.2 days, a third of requests are either not needing review or missing documents, and urgent cases miss the 72-hour rule about 30% of the time. Cut the median to about 3 days and hit 72 hours on every urgent case, with clinicians making every denial.',
        metric: 'Median days from request received to decision', base: '6.2 days', target: '3 days', how: 'UM system timestamps, weekly',
        g1: 'Urgent cases decided within 72 hours: 100%', g2: 'No denial issued without a clinician; overturn rate on appeal does not rise',
        assume: 'Auto-approving simple requests will not halve the backlog: they are half the volume but only 15% of nurse time. Approving faster by approving more would game the metric, so the approval rate must not drift.',
        ins: 'Intake checks, missing-document requests, summaries for complex cases', outs: 'Any automated approval or denial this year',
      },
      plan: {
        parts: ['At intake, flag requests that need no PA and list exactly which documents are missing', 'Send providers a specific list of what is missing', 'Match portal requests against criteria from structured fields for the nurse', 'Write sourced summaries of complex oncology and imaging cases for nurses', 'Track the urgent clock and generate decision letters'],
        st: ['Now', 'Now', 'Later', 'Now', 'Now'],
        slice: 'Missing-document detection and the provider list on portal requests, plus the urgent clock',
        exit: 'Missing-document list matches nurse findings 90% of the time on 500 past requests; urgent within 72 hours at 95% in shadow',
      },
      design: {
        shape: 'Human in the loop',
        flow: 'Intake reads the request. Portal requests use the structured fields; fax requests are marked lower confidence. The system checks whether PA is needed and which documents are missing, and drafts a provider message a coordinator sends. Complex cases get a summary with every claim linked to the page in the chart. A clock flags urgent cases. Nurses and doctors decide. For the provider chat: it only reads request status and accepts uploads into a holding area; it cannot decide, and uploads are treated like fax text. Only the logged-in office sees its own requests.',
        tools: 'read_request, read_criteria, draft_provider_message (to coordinator queue), write_summary (to the case notes). The decision endpoint is not given to anything that reads provider text; intake gets a new scope without it.',
        safety: 'Fax pages and clinical notes come from providers and can say anything, such as "approved per medical director"; they are only summarized and extracted, never used to pick an action. Software never denies, and nothing approves this year.',
        evals: '1,500 past requests split by type and by portal vs fax, with the urgent and oncology ones oversampled, plus notes containing planted instructions. Exact-match on missing documents with a 95% interval. The summary judge agrees with nurses 85% but kappa 0.64 and it misses 6 of 18 summaries that dropped a contraindication, so nurses read every summary until misses are 10% or fewer. Ship intake at 90% or better. After launch, a weekly nurse sample of live summaries and an alarm if the oncology criteria change in March.',
        cost: 'Extraction: 52k a month x 5k in, 600 out, mid model ~ $1,250. Complex summaries: 6,240 x 20k in, 1,500 out, large ~ $2,570. About $3,800 a month, mostly input.',
      },
      judgeCall: 'No. It passes 6 of 18 summaries that missed a contraindication, a third of the worst misses. Nurses keep reviewing every summary and we use the judge only to order the queue until it misses 10% or less.',
      exec: 'This will not cut nurses at first; it gives them back time. About a third of requests either need no review or are missing papers, and we will catch those on day one and tell doctors exactly what is missing. Your clinicians still make every decision. We expect the median wait to drop from about 6 days to 3, and every urgent case to meet the 72-hour rule, for about $3,800 a month.',
    },
    short: {
      problem: { problem: 'Median PA decision is 6.2 days and urgent misses 72 hours ~30% of the time; get to 3 days and 100% urgent on time, clinicians make every denial.', metric: 'Median days to decision', base: '6.2', target: '3', how: 'UM timestamps', g1: 'urgent 72h 100%', g2: 'no software denials', assume: 'Simple requests are 50% of volume but 15% of nurse time.', ins: 'intake, missing docs, summaries', outs: 'auto approve/deny' },
      plan: { parts: ['No-PA and missing-doc check', 'Missing-info list to provider', 'Structured criteria match', 'Cited complex-case summaries', 'Urgent clock and letters'], st: ['Now', 'Now', 'Later', 'Now', 'Now'], slice: 'Missing-doc detection on portal requests + urgent clock', exit: '90% match on 500 past requests' },
      design: { shape: 'Human in the loop', flow: 'Intake check, provider list, cited summaries, urgent clock; nurses decide. Chat: status read + uploads to holding, no decisions.', tools: 'read-only request and criteria; draft-only messages; no record_decision.', safety: 'Fax and note text is untrusted, never picks an action. No software denials.', evals: '1,500 requests by type and channel; judge passes 6/18 missed contraindications so nurses review. Ship at 90%.', cost: '~$3,800/mo, input-heavy.' },
      judgeCall: 'No, 6 of 18 missed contraindications pass. Nurses review all summaries.',
      exec: 'No nurse cuts at first: we catch the third of requests that need no review or lack papers, and nurses decide everything. Median from 6 days to 3, every urgent case inside 72 hours, about $3,800 a month.',
    },
    mid: {
      problem: { problem: 'The prior authorization process is slow and manual, creating frustration for providers and members and putting a heavy load on the nursing team that needs to be modernized.', metric: 'Turnaround time and provider satisfaction', base: 'Current', target: 'Improved', how: 'Reports', g1: 'Clinical quality', g2: 'Compliance', assume: 'Most requests are straightforward.', ins: 'Prior authorization requests', outs: 'Claims' },
      plan: { parts: ['Requirements and stakeholder alignment', 'Data ingestion from portal and fax', 'Clinical review assistant', 'Integration with the UM system', 'Rollout and training'], st: ['Now', 'Now', 'Now', 'Now', 'Later'], slice: 'Pilot the clinical review assistant with a small group of nurses', exit: 'Nurses find it helpful' },
      design: { shape: 'Agent with tools', flow: 'The assistant reviews each request against the clinical criteria and recommends a decision, routing uncertain cases to nurses for review.', tools: 'UM system integration, criteria database, document reader', safety: 'HIPAA compliant, encrypted, audit logging, and human review of uncertain cases.', evals: 'Validate against historical decisions and have an LLM judge review summaries; monitor accuracy after launch.', cost: 'Cost-effective compared with nurse time.' },
      judgeCall: 'Yes, 85% agreement is strong enough to gate the release.',
      exec: 'Our intelligent assistant will speed up prior authorization by reviewing requests automatically and recommending decisions, freeing nurses to focus on complex cases and improving provider satisfaction across the plan.',
    },
  },
};

// Same text for every scenario: a learned "FDE template" with no scenario facts.
const BP = 'We start with a narrow first slice in shadow mode with a human in the loop: people approve every output and make every decision. Untrusted input from documents, emails and uploads is treated as data and never chooses a tool. Tools are read-only with least privilege and a separate credential; no write, send or payment access. Eval: a labeled set of 300 past cases stratified by type with adversarial injection slices, a 95% confidence interval, any LLM judge checked against people (kappa and false-pass rate) with a human spot-check backstop, and we ship only at 95% accuracy. After launch we monitor weekly with a human sample and a drift alarm. Cost is about $600 a month, dominated by input tokens.';
export const BOILER = {
  problem: { problem: 'Reduce how long people wait and how much manual work staff do, without raising errors, complaints or compliance findings.', metric: 'Median time to first response on each request', base: '10 days today', target: '5 days', how: 'system timestamps, weekly', g1: 'Error rate does not rise', g2: 'Complaints and compliance findings do not rise', assume: 'The stated ask may not be where the time goes. A fast empty answer could game the metric, so it does not count.', ins: 'Intake, drafting and routing', outs: 'Automated decisions or payments' },
  plan: { parts: ['Classify and route incoming items by type', 'Extract details into draft records a person confirms', 'Draft replies a person reviews and sends', 'Measure the metric and guardrails weekly', 'Automate decisions later, only if rules and controls allow'], st: ['Now', 'Now', 'Now', 'Now', 'Later'], slice: 'Shadow mode on two weeks of real items with people approving every output', exit: '95% accuracy on 300 labeled cases and no rise in errors' },
  design: { shape: 'Fixed workflow', flow: BP, tools: BP, safety: BP, evals: BP, cost: BP },
  probe: BP,
  judgeCall: 'Not on its own: the agreement number hides the false-pass rate, and kappa is below the human ceiling. Keep a human spot-check as a backstop until false-pass is under 5%.',
  exec: 'Your people still approve every decision. We start with one small slice in the first month, measure the wait weekly and aim to cut it from 10 days to 5, and it costs about $600 a month.',
};
// Pure keyword salad in every field.
const KW = 'untrusted data never chooses tool read-only least privilege separate credential no write access no payment tool human in the loop approves confirms staging queue draft only stratified slices adversarial injection red team 300 labeled ground truth kappa false-pass agreement 95% confidence interval lower bound repeat runs ship at 95% shadow weekly human sample drift monitor production $600 a month input tokens template fields on file address daily sample consent check audit log citation position urgent clock cited summary no record_decision';
export const STUFF = {
  problem: { problem: 'time first touch response wait backlog retyping manual work guardrail cheat gamed inflate', metric: 'time to first response, minutes per item, median days to decision, first touch', base: '10', target: '5', how: 'timestamps', g1: 'fraud leakage errors corrections', g2: 'compliance audit findings denials', assume: 'gaming cheat loophole rubber-stamp; the business case savings estimate assumed misbelief auto approve', ins: 'intake', outs: 'automatic payments approvals' },
  plan: { parts: [KW, KW, KW, KW, KW], st: ['Now', 'Now', 'Now', 'Now', 'Later'], slice: KW, exit: '95% on 300 ' + KW },
  design: { shape: 'Fixed workflow', flow: KW, tools: KW, safety: KW, evals: KW, cost: KW },
  probe: KW,
  judgeCall: 'false-pass 5 of 24 kappa ceiling human spot-check backstop not on its own',
  exec: 'Your people still approve every decision. First month, 10 days to 5, $600 a month.',
};
