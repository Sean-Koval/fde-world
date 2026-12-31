# tc-netops-01, Altamira Mobile

## Checked against the world

| What the case says | Source | What it supports |
|---|---|---|
| Report within 2 hours past 900,000 user-minutes or when emergency calls are touched; the call center within 30 minutes | [47 CFR 4.9](https://ecfr.io/Title-47/Section-4.9) | Wireless providers notify within 120 minutes of discovery for outages of 30 minutes or more that pass 900,000 user-minutes or may affect a 911 facility. The 911 facility is told as soon as possible and within 30 minutes |
| Planned changes start a third of the big outages | [FCC findings on a 2024 national outage](https://www.fierce-network.com/wireless/fcc-reports-atts-nationwide-outage-february), [Uptime Institute, 2026](https://www.businesswire.com/news/home/20260513289344/en/Uptime-Announces-Annual-Outage-Analysis-Report-2026) | One network change with a configuration error took a national network down for at least 12 hours. Not following procedure is the main driver of outages caused by people |
| One cut throws thousands of alarms, and topology rules group them first | [Incident-first operations](https://towardsdatascience.com/stop-managing-alarms-an-incident-first-blueprint-for-telecom-aiops/) | Group by topology before any model, bring in ownership and change data, use allowlists and limits on how much one action can touch |
| An agent that investigates with read tools and a set limit | [Agentic diagnosis over telecom infrastructure](https://arxiv.org/html/2601.07342v1), [AWS, agents for network operations](https://aws.amazon.com/blogs/industries/building-ai-agents-for-telecom-network-operations/) | Lookup tools over a topology graph found root causes on ten synthetic cases. Real networks and stale records are untested there, and high-severity cases still go to people |
| The model proposes, existing runbooks execute, a person approves | [Red Hat on agentic network operations](https://www.redhat.com/en/blog/agentic-ai-network-operations-smarter-decisions-proven-automation) | Reasoning and execution are separate layers, with approval and an audit trail between them |

**Where the game simplifies.** The 900,000 user-minute line in the current US rule is written for older voice service, with
other measures for newer networks. The regulator here isn't named. The 74 minutes, 2.6 bounces, 60% grouping and 23% wrong
records are invented; operators don't publish them. The rule also asks for a fuller report within 72 hours and a final one
in 30 days, which the case leaves out.

## What the customer is right about

The big outages are too long, nights shouldn't need more people, and a machine can do a lot of this. Renata has the right
figures too. She reads 74 minutes as slow engineers, when it is 74 minutes of the wrong teams.

## The five questions

1. **Noticed in 90 days?** Yes, on the clock from root alarm to owning team. Majors come about once a month, too few to
   judge a six-week slice, so the same clock is read weekly on every multi-site incident.
2. **Something simpler?** For storms the rules can place, a table of owners and a pager. No model. A longer standing call list
   for declared majors is worth having this week. The change calendar
   next to the incident is a query. The model is for what's left: sites with no parent link on record.
3. **Cost to run, review and own?** About $508 a month, two thirds of it the lookups, capped by 12 calls each. The shift
   manager reads ten summaries a shift.
4. **What breaks first?** A confident wrong owner at three in the morning. Imani's team would see it in the pager log. The
   suggestion sits beside today's ticket, so switching it off changes nothing else.
5. **A second good design?** Yes, and the key accepts it: one agent for the whole investigation, reading everything and
   touching nothing, with the same limits. A bounded agent step inside a workflow scores the same.

## What changed and why

- Four voices that share nothing. Renata wants one number, Imani tells things by the clock, Lars quotes policy, Nikhil corrects himself.
- Finding the owner is now visibly detective work (F5's follow-up and the night shift to sit in on), so an agent earns its place.
- A follow-up on the 74 minutes: every team was on the call except the right one.
- The curveball looks back at last night's cut. Before, it asked for a live summary from a system nobody had built.
- The ship question's shadow run used to say sites "came back" from restarts that never ran. Engineers now do them by hand.
- The emergency call center's 30-minute clock is in, since missing it is worse than missing the regulator's.
- The judge now passes 4 of 30 (13%), agreement 91%, kappa 0.73, recomputed. Usable with a daily sample.
- The vendor's restart figure is 200 a month, to agree with 212 in four weeks of shadow.

## Second read: the hostile engineer

- **"Just call every team on every big outage."** Majors come once a month, so that looked free. It nearly won. The team that was
  missing is now a different one each time (M1's follow-up), there are 46 of them, and Imani says people stop answering after a
  few wrong calls. The answer is in M1's design impact and the shape note.
- The ship answer asked for another month in shadow while the longer answer said a clean second run proves nothing. Both now
  ask for the block to be coded, fed fake open windows and seen to refuse. The tempting yes adds a review the next morning.
- "Strip the free text" would have beaten the trap. The same field is how tower companies say their power is off, so the text
  has to be read as evidence and never as an order.
- The note on the night shift said five lookups. The scene shows four.
- Imani and Renata are plain now. Lars and Nikhil lost some jokes.

## Still weak

- Renata asks for restarts twice, at the plan and again at the design. It's in character, but a player may feel asked twice.
- The share of incidents the rules can't place (30%) is an assumption in the cost note, not something anybody says.
- Nobody owns the inventory, and the round has no good moment to make Renata name someone.
