# FDE World — a walkable 3D city and playable client engagements

December 22, 2026 · Design for review · Starting point `cb4912a`

Sean chose a fixed, angled 3D view, detailed pixel-art textures, three-dimensional buildings and animated characters. The original 3D checkout is currently inaccessible. This is a reconstruction from his brief and the available game. The choices below about the first location, controls, mechanics, technical approach and delivery order are proposals.

## What a player does

At Larchmont Community Credit Union, walk around the stone balustrade, up the open center of the steps and through the door. The near wall cuts away to reveal the lobby. Ask Renee Alvarez about an abandoned application, inspect a redacted example at her desk and pin the relevant fact. Take it to the whiteboard. Split the document check from the approval decision. Send a sample through the proposed system and watch a missing document take the wrong path. Fix the routing, defend the tradeoff to Sam and show the executive what changed.

Leave halfway through, visit the tram stop, reload and return. The people, discoveries, open board, remaining questions and career progress are still there. The next client has a different floor plan, evidence and decisions.

## Approaches

| Camera | Benefit | Cost |
| --- | --- | --- |
| Fixed angled 3D, chosen | Real roofs, returns, stairs and shadows. Stable orientation for signs, movement and touch targets. | Needs deliberate cutaways and consistent viewing angles. |
| Orbit with zoom | Explore every facade. | Additional controls, hidden doors, label placement and camera collision work in every scene. |
| Behind the player | Close encounters at street level. | Less overview of routes and people. Requires a different movement model and more detailed distant scenery. |

Use an orthographic camera with a locked heading and tilt. Keep north and input direction predictable. Allow limited zoom with a reset. Use real geometry for the built environment and layered, directional pixel characters. Preserve the existing scenario engine, saved identifiers and accessible text controls. Recreating an exact unseen screenshot, replacing all game logic, multiplayer, and deploying to production are outside this rebuild.

## The visual standard

- **Definition.** Start with 32 texels per existing 16-pixel ground tile and 32 × 64 character frames. Redraw details at the new density. Keep physical sizes, walking speeds and trigger ranges in world units. Check window mullions, bike spokes, faces and medals at normal zoom. Preserve sharp pixel edges while the camera moves.
- **Architecture.** Give each building a distinct silhouette, roof equipment, recessed entrances, side walls, window depth, signage and night lighting. Each door, stair, landing, fence and rail has explicit geometry and interaction bounds. Use an upper-left light, shaded returns, contact shadows, and roof or wall fading where the player would vanish.
- **Public space.** Warm stone pedestrian routes, dark asphalt, contrasting accessible crossings and district-specific inlays lead to doors. Model planters, layered tree crowns, planting beds, bicycle frames and stands, benches, shelters, railings, curb cuts and platforms. The tram has visible bogies, articulated turns, opening doors, a route sign, lighting and a boarding cue synchronized with stops. Keep seasonal variation, day and night, moving water and weather. Audit every prop and floor family in the city, Harbor Park, Spire, Yard, Docks and Works, including their interiors.
- **People.** Give player and staff visible facing, idle breathing, planted steps, running, sitting and interaction poses. Coordinate hair, cloth, accessories and medals with the body. Keep earned items and existing outfits recognizable. Offer reduced motion without losing state cues.
- **Map.** Reuse world positions for routes, doors, player and tram. Show a shaded district overview, clear region names and a current objective. Reveal businesses at closer zoom. Resolve overlapping labels by priority, keep selected names readable at the edges, and provide a searchable keyboard-accessible list with equivalent routing. Distinguish locked, visited, active and completed locations with symbols and text as well as color.

## Movement and conversations

Use the same footprint definitions for movement, pointer routing, NPC routes and visible obstacles. Project taps onto walkable surfaces, respecting stairs, railings and different elevations. A click behind a railing routes around it. Walking diagonally must not slip between a post and its rail. A door opens only from the accessible side. Keep a clear return position outside each door and an accessible way out even if an NPC moves.

Client offices become freely walkable during engagements. This supersedes the older menu-only rule in the architecture notes. A desk, cast member or exhibit opens its relevant interaction. Show the available verb and name before interaction. Retain the existing direct navigation as a keyboard, touch and accessibility alternative. No repeated commute between follow-up questions. Walking alone never spends a question, reveals hidden evidence or awards points.

A scripted conversation shows the speaker, portrait, “2 of 4”, Next, and an explicit Close on the last line. Escape and a touch close control work throughout. Closing returns movement and focus to the player with no stale bubble or immediate retrigger. A branching script counts the current known segment. Open-ended discovery shows the question budget separately. Free-form model replies have no invented total.

## Every engagement phase

| Phase | Player action | Consequence the player can observe |
| --- | --- | --- |
| Brief | Meet the sponsor, inspect the work queue and mark the stated ask. | The notebook distinguishes claims from verified facts. |
| Discovery | Talk to specific people, inspect permitted records and pursue contradictions. | Discoveries retain speaker or object, evidence and any remaining uncertainty. |
| Framing | Connect a problem, affected group, baseline and goal on the board. | The game highlights unsupported assumptions and mismatched units. |
| Decomposition and scope | Order work, link dependencies and move tasks between first release and later. | A walkthrough exposes a missing path to user value. Scope pressure makes the player choose what moves. |
| System design | Place input, rule, model, human, tool and output steps. Connect branches, set read/write access and approval conditions. | Sample records traverse the graph. Unauthorized sends, broken paths and loops stop at the responsible step with a trace. |
| Blueprint Works | Build and revise a pipeline under demand, latency and cost constraints. | Watch queues, retries, bottlenecks and budget counters respond to traffic and a curveball. Carry comparisons across attempts. |
| Evaluation and review | Choose representative and difficult examples, set pass criteria, label errors and explain contested calls to Sam. | Show false positives, false negatives, disagreement and missing coverage against the chosen examples. |
| Executive conversation | Select evidence, make a recommendation and respond to an objection. | The decision reflects the case, costs, risks and human ownership. Preserve plain-language explanation. |
| Go-live, where enabled | Follow the deployment over eight weeks and respond to incidents caused by the design. | Link outcomes to prior decisions. Preserve existing rollout choices on resume and keep the simulation separate from the score. |
| Self-assessment and debrief | Predict weaknesses, compare the result to evidence and revise the weakest decision. | Show the before-and-after reasoning, next skill and progression impact. Preserve existing replay rules and the go-live work in progress. |

Allow drag, tap-to-place, keyboard reorder/connect, undo and explicit deletion. Keep optional text for original reasoning and existing written answers. Never silently discard free text when opening a board. Preserve the fast text route in every round. The first playable visit exercises one complete brief-to-debrief path. Extend the shared mechanics across all 25 client scenarios, covering 15 companies in the city and 10 in Harbor Park, with scenario-specific evidence, props and failure cases.

### How actions count

- **Evidence.** Keep existing fact owners, budgets and event triggers. At Larchmont, opening Renee's conversation is free. Submitting a question uses one of the 15 questions through the existing referee. Records show public context and corroborate earned facts. Until a fact is earned, a record can point to a question or a person but cannot disclose the answer or earn credit. Every route uses the same rules.
- **Design.** Keep separate saved drafts for the board and text. Show the active submission and its preview before locking. A board submission grades the explicit graph decisions plus the player's supporting explanations. The graph determines routing and permissions. Flag conflicting explanations for revision and never award credit twice. A text submission uses the existing written rubric. Only a confirmed board runs executable samples. Never guess an executable graph from prose.
- **Blueprint Works.** The in-engagement simulator runs the actual board, including approval branches. Standalone Blueprint Works retains independent practice briefs, component choices, stars and saves. Share traffic visualization and metrics where applicable. Practice results and sample run counts cannot affect a client's verdict.

## Grading, persistence and progression

- Grade player decisions against scenario evidence. Keep decorative flow labels unscored. Score explicit board decisions through the same rubric as an equivalent written answer, with a stable evidence reference for each reason. A default block, copied prompt or visited object alone earns no credit. Keep hidden answers on the server in public mode. Validate submissions on the server for ranked play.
- Build paired cases for equivalent wording, negation, actor versus job title, numerical targets and units, unsupported claims, contradictory answers, missing safeguards and safe delegation. Compare before and after against hand-labeled cases. Publish false positives and false negatives by category, including regressions. Require a net reduction in errors on held-out cases and parity for equivalent board/text submissions before claiming improved grading.
- Save versioned drafts, board nodes and connections, evidence, conversation position, office and player position, pending choices, question budget and award identifiers. Keep one active client engagement as today. Visiting another building is free. Starting a different engagement requires an explicit choice about the current draft. Save on meaningful changes and before exits. Pause active-play time outside the engagement. Re-enter through the door or Resume. A failed write keeps the draft in memory with retry and export options.
- Migrate existing local, imported and cloud saves without losing progress. Keep a last good copy, prevent late responses from changing the wrong visit, and offer a choice for conflicting drafts. Reloading or returning must never duplicate rewards, charges, question costs or grade entries. Show why a tier, region, medal or outfit unlocked and the next attainable goal.

## Delivery and evidence

1. **Larchmont and its street.** Prove the camera, detailed street, tram stop, occlusion, entrance, accessible routes and a walkable office with a numbered conversation and evidence object. Verify exit, reload and re-entry. Capture matched screenshots and movement footage.
2. **One complete engagement.** Make every phase above playable at Larchmont, including blueprint simulation, grading comparisons, revision and save recovery. Test the existing text path alongside it.
3. **World and content coverage.** Extend the environment, movement and engagements to every company and region. Track a per-location and per-asset checklist. Exercise map routing, tram travel, day/night, weather, outfits, side games and unlocks.
4. **Release checks.** Verify standalone and public builds, keyboard and touch, narrow phones and desktop, lower-powered graphics fallback, reduced motion, migration, interrupted saves and deterministic grading. Record headless checks separately from human visual review. Keep existing tests and review golden-image changes against intended improvements.

Use the current JavaScript project and single-file build. Prefer an isolated 3D rendering layer over shared world coordinates, input and scenario data. Keep the existing Phaser presentation available while coverage grows and as a fallback where 3D cannot initialize. Pick the rendering library, batching and atlas strategy after measuring the first street. Target smooth 60 fps on the development desktop and at least 30 fps on a representative phone, with lower shadow and effects quality before reducing legibility. Report actual measured hardware and limits.

Commit and push each meaningful checkpoint to a dedicated GitHub branch. Compare its remote SHA with the local commit, include required art and asset sources, and test a fresh checkout. Keep concurrent work separate and reconcile it before integration. Never overwrite the inaccessible original if it later becomes available.
