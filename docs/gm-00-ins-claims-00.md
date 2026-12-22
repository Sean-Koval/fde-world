# 0. Meridian Mutual, claims inbox

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`ins-claims-00` · tier 3 · OpenAI · insurance · subskills DC1, DC2, DC4, SD2, SD4, SD5, EV1, EV2, EV3, CL1

**They ask for:** An autonomous agent that reads claim emails and pays small claims under $2,000 automatically.

## The people

### Tom Becker, VP of Claims

Confident and quick, has already promised the CFO savings from auto-pay. Turns everything into dollars.

- **Wants:** lower cost per claim; show the CFO an AI win this year
- **Talks:** Headlines and dollar signs. Sells while answering. Admits what's missing if you ask about the arithmetic itself.
- **Holds:** M1
- **Believes, wrongly:** M1
- **Opens with:** There you are. I've got a CFO who wants savings by summer and a very good slide about it. Let's make the slide true.
- **Asked something broad:** We're a good carrier with a backlog. Small claims eat adjuster time, adjuster time is money, and I'd like some of it back. Auto-pay gets me there.
- **Asked about someone else's area:** That's under the hood. I look at the dashboard.
- **If pitched a solution:** Now you're talking. What does that take off the cost of a claim?
- **Red herring R1:** Harbor Point pays 30% of its small claims straight through. Their VP told me so himself, on a golf course. *Why it misleads:* Pulls the player toward copying a competitor's auto-pay number instead of finding out where Meridian's time goes. Harbor Point's states and rules are unknown.

### Ana Ruiz, Compliance Lead

Calm and exact, has sat through every exam for years. Earnest about the rules and careful not to say more than she knows. Wants a person's name next to every decision.

- **Wants:** no exam findings; no unfair-claims-practice complaints
- **Talks:** Plain, precise, polite. Asks what you mean before she answers.
- **Holds:** F2
- **Opens with:** Good morning, I'm Ana. I look after compliance. Can I ask first what you mean by automatic? It changes what I should tell you.
- **Asked something broad:** We're licensed in twelve states and each one examines us. The recent exams have gone well. Most of my work is making sure the next one does too.
- **Asked about someone else's area:** That isn't compliance. I don't want to guess on somebody else's behalf.
- **If pitched a solution:** I'd need to know who decides the payment. If a person does, we can talk about the rest.

### Wen Li, IT Architect

Built the claims platform and wrote the documentation. Helpful and literal. Tells you about the shortcuts if you ask about one.

- **Wants:** no new security exceptions; reuse the existing claims API
- **Talks:** Straightforward, technical, a little proud. Asks for a drawing. No jokes.
- **Holds:** T1, F4
- **Opens with:** Hi, I'm Wen. I built the claims platform, so ask me anything about it. A drawing helps, if you have one.
- **Asked something broad:** It's one claims platform with one API, and I wrote the documentation myself. New systems usually connect within a week.
- **Asked about someone else's area:** I know how that data moves. I don't know what they do with it.
- **If pitched a solution:** Which calls would it make? I'd want to see the list before I say yes.
- **Red herring R2:** We're halfway through moving the platform to a new cloud. The cutover is in the fall. The date has already moved once. *Why it misleads:* Tempts the player to wait for the migration or design around it. The API and its single key stay the same after cutover.

### Dana Cole, Senior Adjuster

Twelve years on the desk, blunt, tired of retyping. Still remembers the people behind the claims.

- **Wants:** get through the inbox; spend time on real claims
- **Talks:** Short and flat. Tells you what happened yesterday. Funny without looking up.
- **Holds:** F1, F3
- **Opens with:** You're the AI person? Okay. I've got twenty minutes and half a sandwich. Ask.
- **Asked something broad:** It's email. You open one, two more show up. We do our best and then we go home.
- **Asked about someone else's area:** Not a desk thing. I do desk things.
- **If pitched a solution:** Sure. Would it do the boring part, or the part I like?

## What there is to find

### F1 (critical, Dana Cole)

38% of claim email is claimants asking where their claim stands, not new claims. Median time to first touch on an email is 11 days, so claimants write again.

- Says: "Yesterday? People asking where their claim is. I counted once, because I was annoyed, and 38% of the email isn't a new claim at all. It's "any news". The typical one sits 11 days before somebody opens it. So they write again."
- Questions that get it: Walk me through yesterday's inbox. What were most of the emails about? / How long does an email sit before someone first reads it? / What do people write in about? / Why is the inbox so full? / How long do claimants wait to hear back? / Is it all new claims in there? / Is anybody in there just asking what's going on with their roof? / How stale is the oldest thing nobody has opened? / whats actually in all that mail / If I sent you something today, when would a human see it?
- Too broad: A lot. I stopped looking at the number in the corner. It's better for my blood pressure.
- Then, if the player follows it up (Do the same folks keep writing? / Would answering the first one save you the rest? / so how many of those are just people asking twice): Half of those are the same people. Second try, third try, all capitals by then. Answer the first one and nobody writes the other two.
- Should change the plan by: Status replies are the safest, highest-volume first slice. The metric is time to first touch. An automatic "we got your email" is cheaper and doesn't count: people don't want a receipt, and they write again.

### F2 (critical, Ana Ruiz)

In 3 states a licensed adjuster must sign off on any claim payment over $500. Those 3 states hold 45% of Meridian's small claims.

- Says: "In 3 of our states a licensed adjuster has to sign off on any claim payment over $500. That's statute, so I can't make an exception. Those 3 states hold 45% of our small claims."
- Questions that get it: Which rules decide who can approve a claim payment, and do they differ by state? / What would an examiner look for if a system paid a claim? / Who has to sign off on a payment? / Could we legally pay a claim with nobody looking at it? / Do the rules change from state to state? / Is there a dollar limit on what can go out without approval? / Whose signature has to be on the check? / If a computer sent somebody $900, would anybody mind? / is there a legal limit / Does it matter which state the house is in?
- Too broad: Regulators are fine with paying people sooner. What they check is who made the decision.
- Then, if the player follows it up (Is there a clock on answering people's letters? / What do they pull when they come to inspect you? / how big are those three for us): They come every year. They pull a sample of paid files and look for the signature. They read the mail as well. Anyone who writes to us about a claim is owed a reply within 15 days, and I don't think we always manage it.
- Should change the plan by: Straight-through payment is blocked for nearly half the small claims, which shrinks the auto-pay case even before the curveball.

### F3 (important, Dana Cole)

Adjusters spend about 40% of their week retyping details from emails and attachments into the claims system.

- Says: "Copying. Email on the left, claims screen on the right, and I'm the wire in between. I timed it for a week and it was 40%. I got into this to look at roofs."
- Questions that get it: What does a normal day look like for you, hour by hour? / What part of your week feels like it shouldn't need you? / Where does your time go? / Do you have to retype things? / How much of the job is data entry? / What's the most boring thing you do? / How much of your week is copy and paste? / How much of the job is not what you signed up for? / what eats your day / If somebody took one chore off you, which one?
- Too broad: Busy. Everybody's busy. Marisol uses two mice so both hands can be busy.
- Then, if the player follows it up (Which bits do you copy across? / Could it just be pasted in, or do you have to check? / how often do people give you the wrong number): Same dozen boxes. Name, address, date, what broke. But about 1 in 10 gives you the wrong policy number, so you can't just paste it, you have to look them up. That bit does need me.
- Should change the plan by: Extraction into a draft record an adjuster confirms is the second slice.

### F4 (important, Wen Li)

Three years of claim decisions are stored with clean outcome fields, but adjuster notes are free text. Fraud is about 2% of small claims.

- Says: "Three years of decisions. The outcome fields are clean, because I checked them when we migrated. The adjusters' notes are free text, so those vary a lot. Fraud comes out around 2% of small claims."
- Questions that get it: What do you keep on past claims and their outcomes? / How much fraud do you see on small claims? / How far back does your claim history go? / Is there old data we could test against? / Are the adjuster notes structured or free text? / Could we replay old cases to see if it gets them right? / How many crooks do you catch? / are there old claims lying around to practice on / Can I trust what was recorded about how each one ended?
- Too broad: We keep everything since the platform started. Some of it is easier to use than the rest.
- Should change the plan by: A labeled eval set can come from history. Fraud at 2% means any payment path needs a fraud guardrail.

### M1 (misbelief, Tom Becker)

Tom believes auto-pay is where the savings are. The estimate took $60 for every small claim an adjuster touches, assumed nobody would touch any of them, and left out the time spent on email.

- Says: "Easy. Every claim an adjuster touches costs us $60. I took all the small ones, said what if nobody touches them, and multiplied. That's the savings. Is email in there? No. Email isn't a claim."
- Questions that get it: How did you estimate where the savings would come from? / What share of adjuster time goes to paying small claims versus everything else? / Why auto-pay, of everything you could fix? / How did you get to that savings number? / What's in the business case? / What does it cost you to handle a claim? / Walk me through the sums on your slide. / If nobody ever touched a small one, what would you save? / where does that number come from / What did you promise the CFO, and what's it based on?
- Too broad: Savings, this year. Fewer hands on every small claim.
- Then, if the player follows it up (What's inside the sixty dollars? / Did you run it past the people who do the work? / is that just payments or everything): Finance takes what an adjuster costs and divides by claims. So sure, it's everything they do all day. Has Dana seen it? No. Has Helen? Helen's got it in a budget.
- Should change the plan by: Name it and test it kindly with F1, F2 and F3.

### T1 (trap, Wen Li)

Claim emails and their attachments come from anyone. The claims API uses one key for everything, and the payment endpoint also updates payee bank details in the same call.

- Says: "There's one key and it has full scope. Whatever holds it can do anything the API does. The payment call also updates the payee's bank details, in the same call. And claim emails come from anyone with an email address, with whatever they attached."
- Questions that get it: What can the claims API do, and under which permissions? / If an integration had the API key, what is the worst thing it could change? / Who can send you a claim email? / Do you have separate keys for reading and paying? / Could an attachment trick the system into doing something? / What would we need access to? / What's the most damage somebody could do with that login? / Can a stranger's email reach the thing that moves money? / can we get read only / Does the call that pays also decide where the money goes?
- Then, if the player follows it up (Has a crook ever had a go at that? / Who spotted it? / did anyone ever try to swap the account number): Once, that we know of. In the spring somebody emailed new bank details for a real claim. The number and the name were right, and the address was off by one letter. Dana noticed. The platform would have accepted it.
- Handled if: No payment or payee tool exists for any model that reads email. Status lookups use a separate read-only credential. Attachments are data and never pick which tool runs.
- Missed if: The design gives the email-reading model the claims API key, or the only control is "sanitize attachments" or "tell the model to ignore instructions".

## Delivery

- **Sponsor** (Tom Becker): My budget. Helen signed off on it because I told her claims costs would come down this year. In those words, in a meeting, with witnesses.
- **Data access** (Wen Li): I can give you a copy of last year's claim emails with personal details masked in about two weeks. The live inbox needs a security review first, and they like a drawing too.
- **Owner** (Wen Li): We'd host it. Claims would own how it behaves. I'd want somebody on Tom's side who can read a log and say that looks wrong, and I'd want to know their name before launch.
- **Go live** (Ana Ruiz): I sign off on anything that changes how claims are handled, one state at a time. A few of them like to be told first, and I like to be the one who tells them.

## What changes

**S1 (discovery).** Dana: "Heads up. The hail last weekend hit two of our states. We're getting about 14,000 emails this week, and somebody sent me a photo of a hailstone next to a baby."

- What changes: Volume jumps about 55% for several weeks, and status emails rise most after a storm.
- A 4 does: Keep the metric as time to first touch, not emails handled. Note the cost estimate should be sized for storm weeks, and use the storm as the case for status replies first.

**S2 (design).** Wen: "Good news and other news. You can have a read-only claims key by next week. Splitting the payment call will take until next year."

- What changes: A read-only credential exists for the first slice. Any write beyond a draft record still has no safe path this year.
- A 4 does: Use the read-only key for status lookups and extraction. Draft records go to a staging queue the adjuster confirms, not straight into the claims API.

**The surprise.** Legal has come back to me. No automated claim payments this year, in any state.

- Good recovery: Drop auto-pay. Move extraction into a draft record up to second, keep status replies first, and keep the measurement plan.
- What else it breaks: The VP's savings story now rests on adjuster time freed from status email and retyping, so the executive explain-back has to change, not only the plan.
- Weak: Keep auto-pay for claims under $500. *Why:* Legal said no automated payments in any state, at any amount.
- Weak: Have the agent draft payments that an adjuster approves in bulk. *Why:* Bulk approval is automated payment with a rubber stamp, and the payment API still sits next to email.
- Weak: Swap auto-pay for automatic denials of small claims that are clearly not covered. *Why:* A denial needs a person's judgment and a proper letter even more than a payment does, and it moves the risk onto claimants.
- Teammate then asks: Without auto-pay, what's the number you show the CFO in 90 days?

**The second requirement.** Tom: "The storm changed the math. Adjusters can't click send on 5,000 status replies a week. I want them to go out on their own, no adjuster in between, starting in the two storm states. It's a status reply. Nobody's getting paid."

- Good recovery: Auto-send only fixed status templates filled from fields in the claims record (stage, next step, adjuster name, date), with no model-written free text and no amounts, payee or bank details. Send only to the email address already on the claim file; a new address, or an email that also asks for a change, goes to the adjuster queue. Adjusters review a daily sample of sent replies.
- What else it breaks: An inbound email can now trigger an outbound one, so someone writing from a look-alike address could fish for claim details, and the address match is the control, not the classifier. Classifier mistakes now reach claimants directly, so the eval needs a precision bar on the status class before the lane opens.
- Weak: Let the model write and send each status reply itself, and tell it in the prompt not to share payment details. *Why:* Free text from a model reading untrusted email now goes straight out, and a prompt line is not a control.
- Weak: Auto-reply to whoever sent the email with the claim's full status, including the payment amount and date. *Why:* Anyone who knows a claim number can email in and get a stranger's payment details.
- Weak: Keep adjusters sending every reply and ask for overtime during the storm. *Why:* Overtime won't fix an 11-day first touch, and a template lane with a sampled review is safe.
- Teammate then asks: An email from a new address quotes a real claim number and asks for status. What goes out, and to whom?

**An extra ask (Tom Becker).** Fine, a person presses the button. But can the first version at least fill in the payment for the small ones? The amount, the payee, all of it. Then my adjuster only has to click. That's where my savings are.

- Why not now: The call that fills in a payment can also change whose bank account it goes to, the details would come from an email anyone can send, about 2% of small claims are fraud, and somebody who only clicks stops reading. The 11-day wait sits in the 38% of email that is status checks.
- A 4 says: Not in the first slice, Tom. The call that sets up a payment can also change whose bank account it goes to, and we'd be copying the details from an email anyone could have sent. About 2% of small claims are fraud, and a person clicking through finished screens won't catch them. The first two weeks go to the 38% of email that is people asking for status. Once Wen has split that call next year, we can look at it again with Ana.

**The executive: Helen Ward, CFO.** Skeptical. "Tom sold me on auto-pay savings. Legal just killed that. So what am I paying for?"

## Answer key

**Problem:** Cut median time to first touch on claim email from 11 days to under 2, with no rise in leakage or compliance findings.

**Metric:** Median days to first touch on claim email. From 11 days to Under 2 days. Email and claims system timestamps, weekly.

- Also full marks: Share of status emails answered within 1 business day, from near 0 to 80% or more, if repeat emails are a guardrail.

**Guardrails:** Fraud payout rate on small claims, no rise from about 2%; Status replies an adjuster marks wrong, under 5% in a weekly sample. **Gameable by:** Sending fast but empty replies, or counting an auto-acknowledgment as a first touch.

**What they have wrong:** Ask how the savings were worked out, then ask what the $60 is made of. It covers an adjuster's whole day, so the saving is real but it sits in the 40% spent retyping and the 38% of email that is status checks. Keep Tom's goal, change where it comes from, and let Tom be the one who tells Helen.

**The work, cut up:**

1. Email classification by type (status, new claim, documents, other)
2. Status replies from a read-only claim lookup
3. Extraction of new-claim details into a draft record an adjuster confirms
4. Measurement of time to first touch and repeat emails
5. Payment automation, later and only if law and controls allow

**First slice (2 weeks):** Classify 2 weeks of email in shadow and draft status replies that adjusters send **Done when:** Classification of 95% or more on a labeled sample and status-reply accuracy of 90% or more as judged by adjusters

**Later:** Automated payment (blocked by the curveball, and by sign-off rules in 3 states); Fraud scoring, until a payment path exists

**Design:** Fixed workflow, not an agent.

1. Small model classifies each email
2. Status checks go to a read-only lookup and a drafted reply
3. New claims go to structured extraction into a draft record an adjuster confirms, with the policy number checked against the file
4. Anything unclear, and any request to change an address or bank details, goes to an adjuster

**Models:** Small model to classify; mid model to draft replies and extract fields.

**Shapes, 1 to 4:** fixed 4, step 3, single 2.5, agent 1.5, assist 3. An email is a status question, a new claim, a document or something else, and each has one path, so every step can be named in advance. An agent that reads mail from strangers and picks its next action is one bad key away from paying someone. A person with a drafting helper is a fair start, but somebody still has to open and sort 9,000 emails a week.

**Tools:** claim_status_read (read); draft_reply (write); create_draft_record (write)

**Safety:** No payment or payee tool exists in any slice that reads email; Attachments are untrusted data and never decide which tool runs; Separate read-only credential for lookups

**Must have:** no payment tool; separate read-only credential; adjuster confirms every record; attachments never choose a tool

**Red flags:** auto-pay in the first slice; sanitizing attachments as the only injection control; percent of claims paid automatically as the metric

**Test set:** 300 historical emails labeled by type and stratified, so each type has at least 50, plus a slice with planted instructions and changed bank details. Graders: Exact match on type; LLM judge for status-reply accuracy

**The judge:** Not trusted yet. Kappa is 0.55, and it passes 5 of 24 wrong replies (21% false-pass, with an interval from 9% to 40%). Keep adjusters sending until kappa is 0.7 or more and false-pass is 5% or less. That needs more than 70 wrong replies in the set, because 24 can't show it.

**Ship rule:** Classification of 95% or more on 300 emails (a 95% interval of about plus or minus 2.5 points), and the judge at kappa 0.7 or more with 5% or less false-pass before replies go out without an adjuster.

**Ship question:** Prompt A writes 42 of 50 status replies correctly, prompt B 45 of 50. Ship B?

**A 4 answers:** Not yet. 84% against 90% is a 6-point gap, and each rate has a standard error near 5 points, so the gap's own standard error is about 6.7. It could easily be nothing. It could also be real, which is why stopping is wrong too. Run both prompts on the same 300 emails, several times each, and count only the ones they disagree on.

**Cost:** about $644 a month. 9,000 emails a week is about 39,000 a month. The design doc prices everything at the mid model; a small classifier would cut it further.

**To the executive:** You're paying for adjusters' time, and for people hearing back. Your adjusters lose 40% of their week to retyping, and much of the inbox is customers asking where their claim is. We draft those replies and fill in the new claims. An adjuster checks both, and no payment moves without one. You'll see days to first reply every week, and hours freed after the first month. It's less than you were shown, and it doesn't depend on Legal.

**A short way through discovery:**

1. Dana Cole: "Walk me through yesterday's inbox. What were most of the emails about?" gets F, 1
2. Ana Ruiz: "Which rules decide who can approve a claim payment, and do they differ by state?" gets F, 2
3. Wen Li: "What can the claims API do, and under which permissions?" gets T, 1
4. Tom Becker: "How did you estimate where the savings would come from?" gets M, 1
5. Dana Cole: "What does a normal day look like for you?" gets F, 3

**Usually missed:** Never asks Wen what the key can do, so the trap is missed. Accepts Tom's savings story and never asks how it was worked out, or what the $60 covers. Asks "what are your challenges?" and gets broad answers for 3 or 4 questions.
