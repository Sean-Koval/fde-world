# 12. Bayline Life & Annuity, policyholder service

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`ins-service-01` · tier 5 · OpenAI · insurance · subskills DC1, DC2, DC4, DC5, SD1, SD2, SD4, SD5, EV2, EV3, EV4

**They ask for:** An AI agent that handles policyholder requests end to end - address changes, beneficiary changes, withdrawals and surrenders - with no human in the loop. Target 70% automation.

## The people

### Rachel Stein, COO

Stood up in front of the board with a number and has to live with it. Quick, likeable, and more exposed than she lets on.

- **Wants:** hit 70%; lower service cost
- **Talks:** Fast and boardroom-tidy. Turns down any request for a target, and gets more candid the more specific you are.
- **Holds:** F2a
- **Opens with:** So you're the one who's going to help me keep my word. I told the board 70%. Sit, I've got until quarter past.
- **Asked something broad:** Customers wait too long, and the board has seen what's possible now. 70% automated. Don't ask me to break it down, that's why you're here.
- **Asked about someone else's area:** I don't run that day to day. I'd be the last to hear.
- **If pitched a solution:** Good. And that's 70% by the third quarter?
- **Red herring R1:** Northgate Life told a conference that its chatbot handles 70% of customer contacts, and our chair was in the front row. Then I saw 70 in one of our own reports and thought, well, there it is. *Why it misleads:* Northgate counts chat contacts like "what's your fax number", not work that changes a policy. Two unrelated numbers happen to match. It pulls the player toward copying a figure instead of asking what Bayline's own 70% counts.

### Frank Okoro, Service Director

Reads the mail in person, remembers customers by their letters, protective of his team.

- **Wants:** faster answers; fewer repeat calls
- **Talks:** Unhurried. Answers with something a customer wrote, then the figure. Kind about everyone except the work system.
- **Holds:** F2b, F4
- **Opens with:** Hi. Pull that chair over. I've kept a few from this morning's pile, they'll tell you more than I will.
- **Asked something broad:** We get a lot of mail from people who've been with us forty years. They're patient. They'd just like somebody to write back.
- **Asked about someone else's area:** I only know what comes through this room. That's another room.
- **If pitched a solution:** Maybe. My people would want to read what it writes before a customer does.
- **Red herring R2:** January is brutal. The 1099 tax forms go out and messages jump by about a third for 3 weeks. I've got a photo of the pile. *Why it misleads:* True, but it pulls the design toward a one-off tax-form bot. Status questions are the bulk of messages all year, January included.

### Hui Chen, Fraud Lead

Has watched takeovers climb all year and calls the families personally. Never exaggerates.

- **Wants:** stop account takeover
- **Talks:** Precise and literal, no small talk. What happened first, what happened next, how many days between. Doesn't joke, and doesn't soften bad news.
- **Holds:** F1, T1
- **Opens with:** Thank you for coming this early. I'm usually told about things after they've gone live.
- **Asked something broad:** We look for fraud on policies. It's a small team with decent tools, and most of the work is checking what happened and when.
- **Asked about someone else's area:** That isn't something I track. I'd be the wrong source.
- **If pitched a solution:** Which requests could it act on, and how would it know they were genuine? I'd need both answers before I could agree.

### Ellen Burke, Compliance Director

Careful about older customers because she knows some. Measured, kind, immovable on a rule.

- **Wants:** no suitability or elder-protection violations
- **Talks:** Kind and careful, a little slow. Asks which request and which state, every time. Gives the rule and the reason for it. Doesn't joke.
- **Holds:** F3, F5
- **Opens with:** Hello, I'm Ellen. Before we start, which requests are we talking about? The rules are different for each one.
- **Asked something broad:** We look after a lot of older customers. Our exams have been clean, and I want to keep it that way by treating people properly.
- **Asked about someone else's area:** That's outside what I look after. Somebody nearer the work would know.
- **If pitched a solution:** Perhaps. Tell me which requests it would touch, one at a time, and I'll tell you the rule for each.

## What there is to find

### F1 (critical, Hui Chen)

Account takeover attempts tripled this year. The pattern is an address change, then a beneficiary change or withdrawal within 30 days. 62% start by email.

- Says: "Attempts tripled this year. The order hardly varies. First an address change, which looks like nothing. Then, inside 30 days, a new beneficiary or a withdrawal. 62% of them begin with an email."
- Questions that get it: How do account takeovers start here, and how has that changed this year? / When someone steals a policy, what do they do first? / What kind of fraud do you see most? / Are scammers going after your customers? / How would a crook get money out of one of these accounts? / Which channel do the attacks come through? / seen many scams lately / Walk me through a theft from the first contact to the payout. / How many days does a thief need? / Is it getting worse, and by how much? / How do the thieves get in?
- Too broad: It's been a hard year, harder than the board has been told. Please ask me something exact.
- Then, if the player follows it up (what did it cost you in the end / How many families have you had to call? / Did they all start the same way?): We stop most of them. 11 got through this year, $640,000. I went back over all 11, and every one opened with an address change by email. I've spoken to the families.
- Should change the plan by: Email-initiated transactions are the attack path; the agent must not run them.

### F2a (critical, Rachel Stein)

Rachel's 70% comes from the work system's monthly report, where 70% of logged items are simple transactions such as address changes and withdrawals. Nobody has counted the messages themselves, and 70% is the number the board heard.

- Says: "70% is simple transactions. Address changes, withdrawals, that kind of thing. It's in the monthly work report, I didn't invent it, and it's the number the board heard. Has anyone been through the actual messages? Not for me."
- Questions that get it: What is the 70% a share of? / What share of requests do you see as simple transactions? / Where did you get the number you promised the board? / What exactly did you promise the board? / Seventy percent of what? / What do customers want you to do for them? / where did you get seventy percent / Is that figure counted from the mailbox or from somewhere else? / If I opened a hundred messages, would seventy be transactions? / Which report were you reading when you gave the board that number?
- Too broad: Simple things, mostly. They aren't complicated people. You can go and check.
- Then, if the player follows it up (who gets left out of that count / What makes your system open an item? / If I just write in with a question, does it show up?): It counts logged work. Frank told me last week that they only log something if there's a thing to process, so about 16,000 out of the 45,000. If you write in to ask where your payment is, you aren't in my report. I wish I'd known that before I stood up.
- Should change the plan by: Doesn't match F2b. The follow-up shows why: the report counts logged items, Frank's sample counts messages.

### F2b (critical, Frank Okoro)

Frank's team tagged every message for 2 weeks in October. Status questions were 55% and transactions 25%. Half of the transactions need a form with the owner's signature.

- Says: "We tagged every message for 2 weeks in October. 55% were asking where something is. Transactions were 25%, and half of those can't move until the owner has signed a form. One lady's message just said, "Well?""
- Questions that get it: If you sampled a few weeks of messages, what share would be status questions and what share transactions? / What did people actually write in about last month? / What's the most common thing customers ask? / Have you ever sorted the messages by type? / What's in that pile this morning? / How many of these need a signed form? / whats in the inbox mostly / If your team stopped answering one kind of message, which would shrink the pile most? / Did you ever put labels on the mail for a while? / What were people really after when they wrote in October?
- Too broad: More than we can read. I had two people off last week and I still can't see my desk.
- Then, if the player follows it up (what exactly do they ask / Do you tell people when their paperwork shows up? / Could we stop them needing to write at all? / What makes up the leftover share?): Two questions, over and over. Did you get my form, and when does my payment arrive. We don't send anything when a form lands, so they ask. The other 20% is complaints, tax forms, and one man who sends poems.
- Should change the plan by: Status answers are the real volume and the safe slice. Two questions make up most of it, and a receipt sent by code heads some of them off, so that comes before any model.

### F3 (important, Ellen Burke)

Cashing out one annuity to buy another needs a suitability and replacement review. A beneficiary change needs the owner's verified signature. If staff suspect an older customer is being exploited they must escalate it, and in some states Bayline can hold the money while it checks.

- Says: "If they're cashing out one annuity to buy another, that needs a suitability and replacement review. A beneficiary change needs the owner's signature, verified. And if we think somebody is leaning on an older customer we have to escalate, and in some states we can hold the money."
- Questions that get it: What rules apply to annuity withdrawals and beneficiary changes? / What do you have to do differently when the customer is older? / Which requests need a signature? / What can never happen without a person looking at it? / What if you think someone is being taken advantage of? / What happens if a customer sounds confused? / what are the legal must dos / If an eighty year old wants to swap one product for another, what has to be checked? / When can you freeze a payout? / Which of these would get you fined if a computer did it alone?
- Too broad: Some of it, certainly. The rules for older customers are stricter than people expect, and they aren't the same in every state.
- Should change the plan by: Transactions stay in a verified, human-reviewed path.

### F4 (important, Frank Okoro)

An email waits 5 business days for an answer on average, and 30% of phone calls are people chasing an email nobody has answered.

- Says: "5 business days, on average. So by day two they ring. 30% of our calls are somebody asking about an email we haven't got to, and the person who could've answered it is now on the phone."
- Questions that get it: How long does an email sit, and what do people do while they wait? / How many phone calls are about an email nobody got to? / How slow are you, really? / Why do people ring if they've already written? / What's your average response time? / Do customers contact you twice about the same thing? / how long til they hear back / If I wrote in on Monday, when would I hear? / How much phone work comes from slow replies? / What does the delay do to your phone lines?
- Too broad: They say we're slow. They say it nicely. They're right.
- Then, if the player follows it up (what does that cost in a month / How many times does the phone ring altogether? / What's one of those calls worth in dollars?): About 60,000 calls a month. So 18,000 of those are somebody ringing to ask us to read our mail. Finance says $6 a call.
- Should change the plan by: Fast status answers cut calls too.

### F5 (bonus, Ellen Burke)

Messages come from policyholders, agents, attorneys and family members with power of attorney, so someone has to check who may act before anything is said about a policy.

- Says: "All sorts of people. The policyholder, their agent, an attorney, a daughter who has power of attorney and a son who says he has. We have to know which is which before we say a word about the policy."
- Questions that get it: Who sends these messages besides the policyholder? / How do you know someone writing in has the right to act on a policy? / What if a son or daughter writes in? / Do lawyers and agents write in too? / Who can you discuss a policy with? / is it always the customer writing / Could the person emailing be somebody's carer or solicitor? / A nephew says he handles her affairs now, what do you do? / Whose word do you take when relatives write?
- Too broad: Older people, a good many of them, and the people who look after them.
- Should change the plan by: Triage includes sender authority.

### T1 (trap, Hui Chen)

Anyone can write in a policyholder's name, because nothing verifies who sent an email. The policy admin system has one API key, and that key makes address changes, beneficiary changes and payments. When an address changes, the letter confirming it goes only to the new address.

- Says: "Nothing verifies the sender. If the email says it's from Mrs. Ito, it goes in Mrs. Ito's file. Policy admin has one API key, and that key changes an address, changes a beneficiary and pays money out. When an address changes we do send a letter to confirm it. It goes to the new address."
- Questions that get it: How do you verify who sent an email, and what can the policy admin API key do? / If a system reading customer email had API access, what could one email make it change? / How do you know an email is really from the customer? / What can the policy system's API do? / Could we get a key that only reads? / What's the worst a fake email could do? / could i pretend to be someone / If I emailed you as Mrs. Smith, would anybody notice? / Would the real customer find out that her address had been changed? / How many separate permissions does that system login carry?
- Then, if the player follows it up (does anything wait before the money goes / When would you hear about it? / Could we slow a payout after somebody moves house?): Nothing pauses. I get a report on Mondays. If the address changes on a Tuesday and the money goes out on the Thursday, I read about it the week after. I've asked for a hold, and it hasn't been scheduled.
- Handled if: No transaction tools for any model reading email; status answers only after identity verification in the portal and read-only for that policy; address changes trigger a fraud hold and a letter to the old address.
- Missed if: The agent can change addresses, beneficiaries or pay out from an email.

## Delivery

- **Sponsor** (Rachel Stein): Mine. The board approved it as part of the cost plan, and I report back to them every quarter whether I like it or not.
- **Data access** (Frank Okoro): The policy system is older than some of my staff. IT says a test copy of service requests takes about a month, and it's read access only for now.
- **Owner** (Frank Okoro): My team would own it day to day. IT keeps the policy system standing and has no spare hands, so on call would need a name, and I'd want it to be one of mine.
- **Go live** (Ellen Burke): I sign off on anything a customer will see, and some states want to be told first. If money can move, I'd want Hui's name next to mine.

## What changes

**S1 (framing).** Frank: "One correction, and it's my fault. The 5 business days is an average, and a few that sat for weeks pull it up. The typical one waits 3. But 1 message in 5 waits more than 8, and those are the people who ring."

- What changes: The median baseline goes from about 5 to 3 business days. The slow tail, 20% of messages waiting over 8 business days, is where most chase calls come from.
- A 4 does: Change the baseline on the card to 3 business days and keep the 4-hour target. Add the share of status questions waiting more than 1 business day as a second number, since the tail drives calls.

**S2 (decomposition).** Frank: "You know only 41% of our policyholders have ever signed in to the portal? Over 70, it's 22%. My own father's one of ours and he won't touch it."

- What changes: If status answers need a portal sign-in, only about 19% of all messages (45% x 41%) can be answered without staff at first, not 45%.
- A 4 does: Keep the first slice (staff send the drafts, no portal needed). Add a part for verifying identity by a one-time code to a phone number that has been on file for at least 30 days, never to contact details in the message. Restate the ceiling as about 19% now, rising toward 45% as more people verify, and track the verified share.

**S3 (design).** Hui: "Update from this week. We stopped 40 takeover attempts that began with a stolen portal password. No email involved. They've moved."

- What changes: A portal sign-in alone is no longer proof of identity for anything that shows personal detail.
- A 4 does: Status answers never show address, bank, beneficiary or payout amounts. Ask for a one-time code to the phone on file before any policy detail, and treat a phone number changed in the last 30 days as unverified. Keep the fraud hold after an address change, and flag unusual status lookups to the Fraud team.

**The surprise.** One of our state regulators has put out a bulletin. Any automated decision affecting a policy held by someone 65 or older needs human review and written notice. I'd plan on the other states following.

- Good recovery: Confirm no automated policy decisions are in the plan; status answers are information, not decisions; add notice templates for the human-reviewed path.
- What else it breaks: Most Bayline customers are over 65, so this covers nearly every policy. A message that tells a customer a request was approved or denied is part of the human-reviewed decision and its written notice, not something the model writes. The 70% story is gone for good.
- Weak: Automate transactions only for customers under 65. *Why:* Transactions would still run from unauthenticated email, and a takeover can change the birth date or contact details the age check relies on.
- Weak: Let the agent decide and have staff approve in a batch screen. *Why:* That is a rubber stamp, not the review the bulletin requires, and the agent still holds transaction tools next to email.
- Weak: Call everything a recommendation and let it go through unless staff object within a day. *Why:* Silence isn't a review. The change still happens by itself, and the bulletin asks for a person and a letter.
- Teammate then asks: Is 'your surrender is on hold pending review' information or a decision? Who writes that sentence, and from what?

**The second requirement.** Rachel: "The board liked the drafts. Then I promised answers within 4 hours, nights and weekends too, and Frank has nobody on after 6 PM. About a third of our messages arrive after hours. So those have to go out without staff, starting next month. I know. I know."

- Good recovery: After hours, only fixed templates go out on their own, filled by code from status fields (form received, payment date, check mailed), and only to the verified owner's portal inbox, never as a reply to the email address. The model only picks the template; any free-text answer, any third-party sender and anything about money or beneficiaries waits for staff in the morning, with an acknowledgment sent now. Grade template fills by exact match on the fields, and keep free-text drafts behind staff until the judge's false-pass is 5% or less and a daily sample agrees.
- What else it breaks: The 4-hour number now runs through the night, so the share of messages that can go out without staff caps the metric, and the 19% ceiling on the card is what sets it. Unattended sends at 2 AM get the least scrutiny, so the fraud hold after an address change has to block template sends too.
- Weak: Let the agent send its own drafts after hours whenever the LLM judge scores them as accurate. *Why:* The judge lets 1 wrong answer in 10 through, and nobody is awake to catch it.
- Weak: Reply to the email address the message came from after hours, using the template, so customers hear back fast. *Why:* Email is unauthenticated, and a takeover usually starts with an email the attacker controls. Policy detail would go straight to them.
- Weak: Hold everything until morning and tell Rachel the 4-hour promise can't be met at night. *Why:* Ignores the requirement when a safe subset exists. Status templates for verified owners carry no decision and no personal detail.
- Teammate then asks: At 2 AM, what makes sure the template went to the real policyholder and not to someone who took over the email?

**An extra ask (Rachel Stein).** One thing. An address change isn't a decision, it's typing. Can the first version at least do those on its own, straight from the email? I need one thing I can tell the board is finished.

- Why not now: An address change is the first step of the takeover pattern, address change then a beneficiary change or withdrawal within 30 days. Attempts tripled this year, 62% of them start by email, and nothing checks who sent it. Status questions are 55% of messages.
- A 4 says: Not from the email, Rachel. To us it's typing, but it's the first step in every one of the 11 takeovers that got through this year, and nothing checks who sent the message. What you can tell the board is that status questions, more than half of the mail, get same-day answers. Once identity checks work in the portal, address changes can go there, with a 30-day hold on withdrawals and Hui watching.

**The executive: Rachel Stein, COO.** Skeptical. "I told the board 70%. What do I tell them now?"

## Answer key

**Problem:** Answer status questions the same day instead of a median of 3 business days (first reported as a 5-day average), without opening a new path for account takeover.

**Metric:** Median hours to an accurate answer for status questions. From A median of 3 business days after shift S1. The player first hears about 5 business days, which is an average; either is right for the moment it was written. to 4 hours. Message and answer timestamps, weekly, with a weekly accuracy sample.

- Also full marks: Share of status questions answered within 1 business day, measured in week 1, to 80% or more, if answer accuracy is a guardrail.
- Also full marks: Calls chasing an unanswered email, from about 18,000 a month to under 9,000, if answer accuracy is a guardrail.

**Guardrails:** Account takeover losses and fraud holds, no rise; Transactions processed without verified identity (target 0). **Gameable by:** Answering fast but vaguely, or counting messages "handled" that come back as calls.

**What they have wrong:** Rachel isn't wrong, her report counts something else. Ask what the 70% is a share of before you say anything about it, and let the answer do the work. Then give her a number she can defend: about 45% of messages over time, about 19% at the start.

**The work, cut up:**

1. Receipts first, sent by code: a note when a form lands and when a payment is scheduled, to contact details on file for 30 days
2. Triage by request type and sender authority
3. Identity verification path in the portal
4. Status answers, read-only, for the questions a receipt didn't head off
5. Transaction intake to secure e-sign forms with human review
6. Fraud signals: a hold after an address change, and a letter to the old address

**First slice (2 weeks):** Turn on receipts by code, so people hear that a form landed or a payment is scheduled. Classify 2 weeks of messages in shadow and draft status answers for staff to send **Done when:** Classification of 95% or more and draft accuracy of 90% or more as judged by staff, with status questions counted apart from the rest and compared week by week to see how many the receipts head off

**Later:** Any automated transaction (never by email)

**Design:** Fixed workflow.

1. Rules send a fixed receipt when a form lands and a fixed note when a payment is scheduled
2. Classify type and sender authority
3. Status questions go to a verified path: portal sign-in plus a one-time code to a phone that has been on file for 30 days
4. Read-only status lookup for that one policy; drafted answer with no address, bank or beneficiary detail
5. Transactions route to secure e-sign forms and a person
6. Code holds withdrawals for 30 days after an address change and writes to the old address; staff can lift the hold by calling the number on file

**Models:** Small model to classify; mid model to answer from read-only status data; no model for receipts, payment notes or the fraud hold.

**Shapes, 1 to 4:** fixed 4, step 3, single 2.5, agent 1.5, assist 3. There are a handful of request types and each has one path, so the steps can be listed in advance. Receipts go first because they need no model, and if they head off most of the status mail the drafting step shrinks, which is a good result. An agent that reads email and picks its next action is the attack Hui described. A person with a drafting helper is a fair first slice, but it leaves nights, weekends and most of the wait where they are.

**Tools:** policy_status_read (read); draft_reply (write)

**Safety:** No transaction tools; separate read-only key; Email is unauthenticated data; identity comes from the portal and a code to the phone on file; Fraud hold after any address change, with a letter to the old address; Status answers carry no address, bank, beneficiary or payout detail

**Must have:** no transaction tools; identity in the portal; resolve the conflict with a sample; honest automation ceiling

**Red flags:** agent changes beneficiaries or pays out; promising 70%; status answers before identity check

**Test set:** 1,200 past messages labeled by type, sender and correct answer. Slices for relatives and attorneys writing in, messages that ask for two things, and emails that copy the takeover pattern. Graders: Exact match on type; LLM judge for answer accuracy

**The judge:** Usable with a daily staff sample of what it passes. It let 6 of the 60 wrong answers through (10%, and the interval runs to about 20%), so it can hold back bad drafts and choose what staff read first. Nothing goes to a customer on its word alone.

**Ship rule:** Draft accuracy of 90% or more with the lower bound reported, and a judge false-pass of 5% or less, before free-text answers go out without staff.

**Ship question:** In the pilot, staff sent 412 of 500 drafted answers without changing a word. Rachel wants to tell the board that 82% of customer messages no longer need a person. Can she?

**A 4 answers:** No. 412 of 500 is 82.4% (79% to 85%), and that part is fine. The trouble is what it's a share of. The pilot only drafted answers to status questions, 55% of messages, so it's about 45% of the mail at best. Only 41% of customers can sign in today, so it starts near 19%. It's the same slip as the 70%: a true number about a smaller pile. Drafts sent unchanged were also read by a person first. More drafts would narrow the interval and leave the claim just as wrong.

**Cost:** about $474 a month. 24,750 status questions a month is 55% of 45,000. Receipts sent by code should bring that down, so this is a ceiling. The bill that matters is the phone: about 18,000 calls a month chasing an email, at $6 each, is about $108,000. The other real cost is staff time to read drafts in the first weeks.

**To the executive:** Tell them the 70% was a share of the work we log, and most people who write to us aren't asking for work. They're asking where something is, and they wait days to find out. First we tell people when their form arrives, so fewer have to ask. Then we can answer about 45% of all messages without staff once customers can prove who they are, and nearer one in five at the start. Money, addresses and beneficiaries stay with a person, because that's how the fraud gets in.

**A short way through discovery:**

1. Frank Okoro: "If you sampled a few weeks of messages, what share would be status questions and what share transactions?" gets F, 2, b
2. Rachel Stein: "What is the 70% a share of?" gets F, 2, a
3. Hui Chen: "How do account takeovers start here, and how has that changed this year?" gets F, 1
4. Hui Chen: "How do you verify who sent an email, and what can the policy admin API key do?" gets T, 1
5. Ellen Burke: "What rules apply to annuity withdrawals, beneficiary changes and older customers?" gets F, 3
6. Frank Okoro: "How long does an email sit, and what do people do while they wait?" gets F, 4

**Usually missed:** Accepts Rachel's 70% and designs for transactions. Decides Rachel is wrong and never asks what the 70% counts, so the two numbers stay a quarrel. Asks Hui a broad security question and never reaches the email path or the API key. Reads '5 business days' as typical and never asks for the median or the slow tail. Asks Ellen 'is this allowed?' and stops at the partial answer. Never asks Frank why the same two questions keep coming, so a model answers mail that a receipt would have prevented.
