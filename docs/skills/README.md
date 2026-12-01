# Skills Catalog

Status: **built**. Each entry below is a skill in `.claude/skills/<name>/SKILL.md`.
A skill is reusable know-how; an agent is a role. One skill can be given to several
agents.

How agents get skills: each agent **preloads** its core skills (the `skills:` list in
its agent file, full content injected at start). Every other skill is still available
on demand through the Skill tool, so ○ skills load only when a task needs them.

Skills with reference data:
- `basic-strategy/reference/multideck-s17-das.json`
- `card-counting/reference/systems.json`, `card-counting/reference/hi-lo-deviations.json`
- `glassmorphism-design-system/reference/tokens.css`
- `netlify-deploy/reference/netlify.toml`
- `agent-and-skill-authoring/scripts/check_team.py` (wiring check)

## Skill × agent matrix

Legend: **●** primary (core to the role) · ○ supporting (needs working knowledge)

| Skill | Orch | Meta | Product | BJ | UX | UI | Arch | Dev | Sim | QA | Netlify |
|---|---|---|---|---|---|---|---|---|---|---|---|
| task-orchestration | ● | ○ | | | | | | | | | |
| agent-and-skill-authoring | | ● | | | | | | | | | |
| poc-scoping | ○ | | ● | | | | | | | | |
| responsible-gaming-compliance | | | ● | | | | | | | | |
| blackjack-rules | | | ○ | ● | ○ | | | ○ | | ○ | |
| basic-strategy | | | | ● | | | | | | | |
| card-counting | | | | ● | | | | | ○ | | |
| house-edge-validation | | | | ● | | | | | ● | ○ | |
| deck-of-cards-api | ○ | | | ○ | | | ● | ● | | ○ | |
| customer-journey-mapping | | | | | ● | | | | | | |
| micro-interaction-design | | | | | ● | | | | | | |
| usability-heuristics-review | | | | | ● | | | | | | |
| glassmorphism-design-system | | | | | | ● | | | | | |
| component-sourcing-21st-reactbits | | | | | ● | ● | | ○ | | | |
| motion-and-animation | | | | | | ● | | ● | | | |
| tailwind-shadcn | | | | | | ○ | | ● | | | |
| accessibility-wcag | | | | | ● | ● | | ○ | | ● | |
| architecture-decision-records | | | | | | | ● | | | | |
| react-vite-typescript | | | | | | | ● | ● | | | |
| game-state-machine | | | | | | | ● | ● | | | |
| seeded-rng-and-shoe | | | | | | | ● | ● | ● | | |
| monte-carlo-simulation | | | | | | | | | ● | | |
| data-visualization | | | | | | | | | ● | | |
| testing-conventions | | | | | | | | ● | | ● | |
| netlify-deploy | ○ | | | | | | ○ | | | | ● |

---

## Process skills

### task-orchestration
- **Purpose:** run a multi-agent project from one conversation.
- **Contents:** how to decompose a request; brief template (goal, context files,
  constraints, output, definition of done); ownership table lookup; sequencing vs.
  parallel tasks; status-report format; when to escalate to the user.
- **Used by:** Orchestrator ●, Meta ○

### agent-and-skill-authoring
- **Purpose:** create and improve Claude Code agents and skills.
- **Contents:** agent front-matter (name, description that says *when to use*, tools,
  model); system-prompt structure (role, responsibilities, does-not, inputs/outputs,
  definition of done); skill layout (`SKILL.md` + reference files); writing descriptions
  that trigger reliably; least-privilege tool scoping; reviewing transcripts to fix
  agents; changelog.
- **Used by:** Meta ●

### poc-scoping
- **Purpose:** keep the proof of concept small and valuable.
- **Contents:** one-page brief template; MoSCoW; user story + acceptance criteria
  format (Given/When/Then); success metrics; "not now" list.
- **Used by:** Product ●, Orchestrator ○

### responsible-gaming-compliance
- **Purpose:** position the app as a free training simulator.
- **Contents:** disclaimer wording; no real money, no deposits, no prizes; avoid
  "guaranteed win" claims; responsible-gambling resources link; age-appropriate
  framing; API fair-use etiquette.
- **Used by:** Product ●

## Blackjack domain skills

### blackjack-rules
- **Purpose:** shared, precise understanding of the game.
- **Contents:** round sequence; hand values and soft/hard totals; dealer rules
  (S17/H17, peek); player options (hit, stand, double, split, surrender, insurance);
  payouts; rule variants and their effect; glossary (penetration, shoe, upcard, hole
  card, push, natural).
- **Used by:** Blackjack ●; Product, UX, Dev, QA ○

### basic-strategy
- **Purpose:** the mathematically optimal play without counting.
- **Contents:** hard / soft / pair / surrender tables as JSON per rule set; how tables
  change with S17 vs. H17, DAS, deck count; JSON schema the developer loads.
- **Used by:** Blackjack ●

### card-counting
- **Purpose:** the techniques you want to experiment with.
- **Contents:** tag tables as JSON (Hi-Lo, KO, Hi-Opt I, Omega II, Zen); running count;
  true count (running count ÷ decks remaining, with `remaining / 52`); balanced vs.
  unbalanced systems; bet spreads; Illustrious 18 and Fab 4 deviations; mapping from the
  API's `value` field.
- **Used by:** Blackjack ●, Simulation ○

### house-edge-validation
- **Purpose:** prove the engine is right before trusting experiments.
- **Contents:** reference house edges for common rule sets; effect of each rule change;
  blackjack frequency, dealer bust rate by upcard; how many hands are needed for a given
  precision; pass/fail criteria for the validation run.
- **Used by:** Blackjack ●, Simulation ●, QA ○

### deck-of-cards-api
- **Purpose:** use the API correctly.
- **Contents:** distilled from `/docs/deck-of-cards-api.md`: endpoints, card codes
  (`0` = ten), value strings, errors, over-draw behaviour, piles not working with
  multi-deck shoes, 2-week expiry, caching `deck_id`, fallback strategy.
- **Used by:** Architect ●, Dev ●; Orchestrator, Blackjack, QA ○

## Design skills

### customer-journey-mapping
- **Purpose:** design the end-to-end experience.
- **Contents:** persona template; journey map template (stage, user goal, actions,
  touchpoints, emotions, pain points, opportunities); user-flow notation; screen-state
  checklist (empty, loading, success, error, edge); first-run / onboarding patterns;
  progressive disclosure for advanced features (counting, simulation settings).
- **Used by:** UX ●

### micro-interaction-design
- **Purpose:** small moments that communicate state and feel delightful.
- **Contents:** trigger → rules → feedback → loops & modes model; spec template
  (trigger, behaviour, duration, easing reference, reduced-motion fallback, sound
  on/off, candidate component); timing guidelines (instant < 100 ms, quick feedback
  100–300 ms, transitions 200–500 ms); catalogue of blackjack moments (deal, flip, chip
  stack, hint reveal, count pulse, win/blackjack celebration, reshuffle, simulation
  progress); "every animation must carry information" rule; skippable / speed settings.
- **Used by:** UX ●

### usability-heuristics-review
- **Purpose:** catch experience problems early.
- **Contents:** Nielsen's 10 heuristics checklist; severity scale; task-based review
  scripts ("play a hand", "split 8s", "run a simulation"); report template.
- **Used by:** UX ●

### glassmorphism-design-system
- **Purpose:** Apple-inspired translucent UI that stays readable and fast.
- **Contents:** glass levels and their CSS recipe (translucent fill,
  `backdrop-filter: blur() saturate()`, 1px light border, specular top highlight, layered
  shadow, large continuous radii); background requirements (colour/texture beneath);
  light/dark variants; Apple-like system typography (no Apple font files or trademarks);
  token naming; contrast rules (AA on glass, tint behind text); fallbacks
  (`@supports`, `prefers-reduced-transparency`, `prefers-contrast`); performance limits
  on stacked blur.
- **Used by:** UI ●

### component-sourcing-21st-reactbits
- **Purpose:** find, vet and integrate ready-made components.
- **Contents:**
  - **21st.dev:** community registry of shadcn-compatible React + Tailwind components
    with live previews; install via
    `npx shadcn@latest add "https://21st.dev/r/<author>/<component>"`; quality varies by
    author, so preview first; registry installs and the optional 21st.dev Magic MCP may
    require an API key (keep it out of the repo).
  - **React Bits:** free animated React components (text effects, backgrounds,
    animations, UI elements); install via shadcn CLI, jsrepo CLI or copy-paste; choose
    the TypeScript + Tailwind variant to match the stack.
  - Vetting checklist: accessibility, bundle size and extra dependencies, licence,
    reduced-motion support, restyle-ability to glass tokens, mobile performance.
  - Component inventory format (name, source URL, licence, modifications, used where).
- **Used by:** UX ●, UI ●, Dev ○

### motion-and-animation
- **Purpose:** implement and style motion consistently.
- **Contents:** Motion library basics (variants, `AnimatePresence`, layout animations,
  springs); motion tokens (durations, easing, spring presets); card deal/flip
  techniques (3D transform, `backface-visibility`); `prefers-reduced-motion` handling;
  performance (animate `transform`/`opacity` only).
- **Used by:** UI ●, Dev ●

### accessibility-wcag
- **Purpose:** usable by everyone.
- **Contents:** WCAG 2.2 AA essentials; contrast on translucent surfaces; keyboard
  play and focus management; ARIA live announcements for cards and results; touch
  target sizes; reduced motion/transparency; axe testing.
- **Used by:** UX ●, UI ●, QA ●, Dev ○

## Engineering skills

### architecture-decision-records
- **Purpose:** record why decisions were made.
- **Contents:** ADR template (context, decision, alternatives, consequences); numbering;
  when an ADR is required (new dependency, new service, interface change).
- **Used by:** Architect ●

### react-vite-typescript
- **Purpose:** the project's core stack.
- **Contents:** project layout; strict TypeScript settings; component conventions;
  Web Workers in Vite; environment variables (`VITE_` prefix, nothing secret);
  build output for static hosting.
- **Used by:** Architect ●, Dev ●

### tailwind-shadcn
- **Purpose:** styling and component conventions that 21st.dev and React Bits expect.
- **Contents:** Tailwind config and theme tokens; shadcn `components.json`; `cn()`
  helper; adding components via CLI; adapting imported components to project tokens.
- **Used by:** Dev ●, UI ○

### game-state-machine
- **Purpose:** model a blackjack round without bugs.
- **Contents:** states (betting, dealing, insurance, playerTurn per hand, dealerTurn,
  settlement, reshuffle) and allowed transitions; reducer pattern; keeping the engine
  pure and React-free; handling splits as multiple hands.
- **Used by:** Architect ●, Dev ●

### seeded-rng-and-shoe
- **Purpose:** one shoe interface, two implementations.
- **Contents:** `Shoe` interface (`draw`, `remaining`, `shuffle`); `ApiShoe` over the
  Deck of Cards API; `LocalShoe` with a seedable PRNG (e.g. mulberry32 / xoshiro) and
  Fisher–Yates; cut-card / penetration handling; replaying a shoe from a seed.
- **Used by:** Architect ●, Dev ●, Simulation ●

### monte-carlo-simulation
- **Purpose:** trustworthy strategy comparisons.
- **Contents:** simulation loop design; common random numbers for A/B; mean, SD,
  standard error, 95% CI; sample-size planning; risk of ruin; running in a Web Worker
  with progress and cancel.
- **Used by:** Simulation ●

### data-visualization
- **Purpose:** show results clearly.
- **Contents:** chart choice (bankroll line, edge bars with error bars, edge by true
  count); always show uncertainty; colour use that works on glass in light and dark;
  lightweight React chart library selection (approved by Architect).
- **Used by:** Simulation ●

### testing-conventions
- **Purpose:** consistent, useful tests.
- **Contents:** Vitest unit test layout and naming; table-driven tests from the edge-case
  list; mocking the Deck of Cards API; Playwright end-to-end flows; axe accessibility
  checks; what must pass before merge.
- **Used by:** Dev ●, QA ●

## Deployment skills

### netlify-deploy
- **Purpose:** ship to Netlify, and only Netlify.
- **Contents:** linking a GitHub repo; `netlify.toml` (build, publish, Node version,
  SPA redirect, headers, optional `/api/deck/*` proxy rewrite); deploy previews vs.
  production; Netlify CLI (`netlify dev`, `netlify deploy`); Functions basics (only if
  needed); reading build logs; rollbacks; free-tier limits.
- **Used by:** Netlify ●; Orchestrator, Architect ○
