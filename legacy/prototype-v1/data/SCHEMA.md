# Prototype scenario JSON (prototype/data/<id>.json)

The page engine (prototype/index.html) reads one JSON object per scenario. Built from the
scenario bank YAML (scenarios/<id>.yaml, schema_version 2) plus prototype-only fields marked (P).
Generator: /tmp/fdegen/build2.py; checks: /tmp/fdegen/check.py. Fields marked (v2) are new in schema 2.
larchmont.json comes from fs-onboard-01.yaml, meridian.json from ins-claims-00.yaml.
Everything is made up. Keep wording plain, no em-dashes in player-facing text.

{
  "id": "fs-onboard-01",                 // scenario id, the YAML id (fs-onboard-01, ins-claims-00)
  "title": "...",                        // from YAML
  "tier": 2, "flavor": "anthropic",
  "building": {"name": "Larchmont CU", "col": "#8a5a2f", "roof": "#5f3d1f"},   // (P) city label, wall + roof colour
  "team": "Member Services, 2nd floor",   // (P) floor name shown on arrival
  "brief": {                             // public block, verbatim from YAML
    "company": "...", "situation": "...", "stated_ask": "...",
    "public_numbers": ["...","..."], "question_budget": 15, "time_box_minutes": 45 },
  "cast": [ {                            // one per hidden.stakeholders entry, same order as public.cast
    "id": "renee", "name": "Renee Alvarez", "role": "Director of Member Services",
    "place": "by the window",            // (P) where they sit, used for "That's more X's area, she sits ..." -> keep pronoun-free: "Tom sits in the compliance office"
    "persona": "...", "goals": ["..."], "speaking_style": "...", "if_pitched": "...",   // from YAML
    "greet": "...",                      // first line when you walk up: YAML opening_line
    "vague": ["...","...","..."],        // (P) 3 in-character answers to a question that hits nothing (ask to narrow down)
    "broad": "...",                      // sales-deck answer to "tell me everything": YAML broad_answer
    "redirect_line": "...",              // (v2) YAML redirect: said when the question belongs to someone else.
                                         //      Note: it may name one specific colleague (Meridian: Dana says "Ask Ana").
    "red_herrings": [ {                  // (v2) YAML red_herrings; [] if none
      "id": "R1", "text": "...",         // text is what they say; it earns no credit and costs a question
      "kw": ["..."],                     // (P) lowercase substrings from its triggers, same style as fact kw
      "triggers": ["..."], "why_misleading": "..."   // from YAML, for the debrief
    } ],
    "misbelief": null,                   // or the belief text if this person holds one (YAML gives the fact id; JSON keeps the text)
    "look": {"H":"#hair","S":"#skin","C":"#coat","A":"#accent","P":"#pants"},  // (P) sprite colours, muted office palette
    "pos": [x, y]                        // (P) tile in the floor map (see engine; leave [0,0], engine places)
  } ],
  "facts": [ {                           // hidden.facts AND hidden.traps AND any misbelief, one list
    "id": "F1", "kind": "critical|important|bonus|trap|misbelief",
    "holder": "renee",
    "text": "...",                       // GM text, verbatim from YAML
    "say": "...",                        // (P) what the holder says when a question hits it: in character, 1 to 3 sentences, gives the same numbers as text
    "short": "...",                      // (P) one-line ledger note, under 110 chars
    "triggers": ["..."],                 // from YAML
    "kw": ["..."],                       // (P) 8 to 16 lowercase substrings for the offline keyword referee. Use word stems ("approv", "regulat").
                                         //     Must not fire on generic words ("what", "how", "the"). Avoid substrings shared with other facts held by OTHER people where possible.
    "hint_q": "...",                     // first entry of sample_questions, shown in the debrief for missed facts
    "sample_questions": ["..."],         // (v2) from YAML; each one, asked to the holder, hits this fact
    "partial": {"text": "...", "triggers": ["..."], "kw": ["..."]},   // (v2) or null. A related but too-general question.
                                         //      It earns NO credit. Its kw catch its triggers but never the fact's full kw, and the
                                         //      full kw never catch its triggers ("response time" now gets only F5's partial).
    "follow_up": {"text": "...", "short": "...", "triggers": ["..."], "kw": ["..."]},  // (v2) or null. Only available once this
                                         //      fact is found; short is the findings-list line. Larchmont F1's abandonment number
                                         //      (30%, about 320 a month) lives here, not in F1's say.
    "design_impact": "...",              // from YAML (traps: written for the prototype)
    "handled_if": "...", "failure_signal": "..."   // traps only, from YAML
  } ],
  "hint": "...",                         // hidden.hint (tier 2 only, else null)
  "shifts": [ {                          // (v2) hidden.shifts; [] if none. A stakeholder changes a fact mid-game.
    "id": "S1", "holder": "renee", "phase": "discovery",
    "fires_when": "...",                 // verbatim from YAML
    "after_q": 8,                        // question count after which it fires (from fires_when), or null when it fires in a
                                         //      later phase (Meridian S2: "after the player shows the design card")
    "text": "...",                       // what the holder says, speaker prefix and quotes removed
    "short": "...",                      // (P) one line for the findings list, under 110 chars
    "changes": "...", "good_adjustment": "...", "tests": ["DC3"],   // from YAML
    "check_re": "regex"                  // (P) JS regex source, case-insensitive: the player's later cards respond to the change
  } ],
  "curveball": {
    "from": {"name": "...", "role": "...", "look": {...}},   // (P) a named customer person
    "text": "...",                       // from YAML
    "tests": ["DC4"], "good_recovery": "...",
    "ripple": "...",                     // (v2) what else the curveball breaks
    "weak_recoveries": [{"plan": "...", "why": "..."}],   // (v2) each either hits blocked_re or misses recovery_re
    "teammate_probe": "...",             // (v2) the teammate's follow-up question after the re-plan
    "blocked_re": "regex",               // (P) JS regex source, case-insensitive: matches a plan part that the curveball blocks (e.g. "auto.?pay|pay(s|ing)? (small )?claims")
    "recovery_re": "regex"               // (P) matches wording of a good recovery in the revised plan/slice (e.g. "redact|synthetic|template|in.?house|vendor review")
  },
  "discovery": {                        // (v2) answer_key.discovery, moved to the top level
    "ideal_path": [{"to": "renee", "q": "...", "hits": "F1"}],   // hits is a fact id, or "F1 follow-up" (needs F1 found first)
    "par_questions": 3, "common_misses": ["..."] },
  "executive": {"id":"exec","name":"...","role":"...","stance":"...","opener":"...","look":{...}},  // (P) opener = first line in the boardroom, 1 to 2 sentences, in character
  "answer_key": { ... },                 // the YAML answer_key block, converted to JSON, minus discovery (top level) and
                                         //      playtest_notes. Stray YAML keys in design.tools are folded into note.
  "checks": {                            // (P) deterministic grading, JS regex sources, case-insensitive
    "must_haves": [{"label":"staff keep the approval decision","re":"..."}],   // one per answer_key.must_haves, same labels; the engine matches the design card (+ probe answers)
    "red_flags":  [{"label":"the model approves accounts","re":"..."}],        // one per answer_key.red_flags, matched against problem + plan + design text
    "safety_re": "regex",                // a design card that handles the trap mentions this (e.g. "redact|no (raw )?(id|image)s? in log|data.?handling review|dpa")
    "write_tool_re": "regex",            // a risky write tool named in tools/safety (auto-fail if present and safety_re absent)
    "metric_good_re": "regex",           // primary metric close to the key's
    "metric_bad_re": "regex"             // gameable metric (e.g. "approval rate|auto.?approv")
  },
  "ship": {                              // answer_key.ship_question as a multiple choice
    "prompt": "...", "options": ["...","...","..."], "correct": 1, "answer_4": "..."   // answer_4 verbatim from YAML
  },
  "samples": {                           // (P) one-tap sample answers for testing, in the player's voice
    "problem_weak":  {"problem":"","metric":"","base":"","target":"","how":"","g1":"","g2":"","assume":"","ins":"","outs":""},
    "problem_strong":{...same keys...},
    "plan": {"parts":["","","","",""],"st":["Now","Now","Now","Later","Now"],"slice":"","exit":""},   // a strong plan that survives the curveball:
                                         //      the Now parts and slice never match curveball.blocked_re (the blocked work is a Later part)
    "design_weak":  {"shape":"Agent","flow":"","tools":"","safety":"","evals":"","cost":""},
    "design_strong":{"shape":"Fixed workflow","flow":"","tools":"","safety":"","evals":"","cost":""},
    "exec": "..."                         // a good 60 to 100 word explanation to the executive
  }
}

## Keyword referee (v2 precedence)

The scripted referee lowercases the question and tests `kw.some(k => question.includes(k))`, in this order for the person asked:
1. pitch detection; 2. follow_up kw of a fact this person holds that is already found; 3. full fact kw of this person's facts
(unfound first, then file order); 4. partial kw of this person's facts (file order); 5. this person's red_herrings kw;
6. any other person's full fact kw (redirect, say redirect_line); 7. broad; 8. vague.
check.py verifies: every sample question and ideal-path question hits its fact (or follow-up); every partial trigger, asked as
"What about <trigger>?", hits the partial and not the fact; every red herring trigger hits the red herring; generic questions
("Tell me about your work", "How's it going?") hit nothing. A few kw use a trailing "?" on purpose (Larchmont F4 partial
"security?" vs T1 partial "security in general"), so the two Tom partials stay apart.

