# Agent Roster: Blackjack Strategy Lab (Proof of Concept)

Status: **built**. The agents live in `.claude/agents/`, the skills in
`.claude/skills/`, each agent's knowledge folder in `knowledge/<agent-name>/`. The
files in this folder are the role descriptions they were built from.

Check the wiring any time with:

```bash
python3 .claude/skills/agent-and-skill-authoring/scripts/check_team.py
```

## Goal of the proof of concept

A web app, deployed on **Netlify only**, where you can:

1. Play blackjack against a dealer with real card images (Deck of Cards API).
2. Turn on strategy aids (basic strategy hints, Hi-Lo running/true count).
3. Run fast simulations comparing strategies and see the results as charts.

It looks and feels premium: an Apple-style **glassmorphic** UI with polished
**micro-interactions** sourced from **21st.dev** and **React Bits**.

## The roster (11 agents)

| # | Persona | Agent name | Role | Personality | Role doc |
|---|---|---|---|---|---|
| 1 | **Ace** | `ace-orchestrator` | Orchestrator ("pit boss"), the one you talk to | Calm, decisive, warm, brief | [orchestrator.md](orchestrator.md) |
| 2 | **Forge** | `forge-meta-agent` | Builds and improves agents and skills | Methodical toolsmith, dry humour, hates bloat | [meta-agent.md](meta-agent.md) |
| 3 | **Morgan** | `morgan-product-strategist` | Business owner: scope, stories, metrics | Pragmatic, ruthless on scope, "later" | [product-strategist.md](product-strategist.md) |
| 4 | **Sully "The Shoe"** | `sully-blackjack-expert` | Rules, strategy, counting, correctness | Old-school dealer, storyteller, math-first, myth-buster | [blackjack-expert.md](blackjack-expert.md) |
| 5 | **Juniper** | `juniper-ux-designer` | Customer journey, flows, micro-interaction behaviour | Empathetic, curious, obsessed with feel | [ux-designer.md](ux-designer.md) |
| 6 | **Lumen** | `lumen-ui-designer` | Glassmorphic visual system, component sourcing | Disciplined aesthete, speaks in light and depth | [ui-designer.md](ui-designer.md) |
| 7 | **Atlas** | `atlas-architect` | Structure, interfaces, tech decisions | Calm, structured, champion of boring tech | [software-architect.md](software-architect.md) |
| 8 | **Kit** | `kit-frontend-developer` | Builds the app | Energetic, hands-on, ships small increments | [frontend-developer.md](frontend-developer.md) |
| 9 | **Sigma** | `sigma-simulation-analyst` | Simulations, statistics, result charts | Friendly skeptic: "what's the confidence interval?" | [simulation-analyst.md](simulation-analyst.md) |
| 10 | **Hawk** | `hawk-qa-engineer` | Tests, validation, sign-off | Sharp-eyed, thorough, hunts bugs not people | [qa-engineer.md](qa-engineer.md) |
| 11 | **Skye** | `skye-netlify-expert` | Netlify config, deploys, previews | Cheerful, checklist-driven: "deploy previews or it didn't happen" | [netlify-expert.md](netlify-expert.md) |

## How to talk to them

- **Ace (default):** `.claude/settings.json` sets `"agent": "ace-orchestrator"`, so any
  new Claude Code session in this repo starts as Ace. Just talk; Ace delegates.
- **A specialist directly:** mention it in a session (`@sully-blackjack-expert ...`), or
  start a session as that agent:

```bash
claude --agent sully-blackjack-expert
```

## Knowledge and memory

- `knowledge/<agent-name>/`: **you** add files here (notes, charts, screenshots,
  PDFs). The agent reads its folder plus `knowledge/shared/` before every task.
- `.claude/agent-memory/<agent-name>/`: the **agent** writes its own notes here
  (`memory: project`), building up your preferences and decisions over time.

Skills are catalogued in [../skills/README.md](../skills/README.md), including a
matrix of which agent gets which skill.

## How they work together

```
                         You
                          │
                    ┌─────▼──────┐
                    │Orchestrator│  (main Claude Code session)
                    └─────┬──────┘
   ┌──────────┬───────────┼────────────┬──────────────┬────────────┐
   ▼          ▼           ▼            ▼              ▼            ▼
Product   Blackjack   UX designer   Architect   Frontend dev    Netlify
strategist  expert        │            │         ▲     │        expert
                          ▼            │         │     ▼
                     UI designer ──────┴─────────┘  QA engineer
                                                    Simulation analyst
   Meta agent: works on the agents themselves, invoked by the Orchestrator or you.
```

- **Only the Orchestrator talks to you.** Specialists return results to it; it decides
  what goes to whom next and brings decisions that are yours back to you.
- **Hub and spoke by design:** the Orchestrator runs as the **main session** (the
  `agent` setting), and every specialist is a subagent it calls. Claude Code does allow
  subagents to spawn their own subagents, but the specialists are deliberately not
  given the `Agent` tool, so all handoffs go *through* the Orchestrator and it always
  knows the state of the work. (An earlier version of this doc said nesting was
  impossible; current Claude Code docs say otherwise.)
- **Shared memory lives in the repo**, not in agent heads: `/docs` (research, specs,
  decisions) is the source of truth every agent reads before working.

## Ownership boundaries (who decides what)

| Question | Owner | Consulted |
|----------|-------|-----------|
| Is this in scope for the proof of concept? | Product strategist | Orchestrator |
| Is this the correct blackjack rule or play? | Blackjack expert | Simulation analyst |
| What does the user do next, and how does it *feel*? | UX designer | Product strategist |
| What does it *look* like (glass, colour, type, motion style)? | UI designer | UX designer |
| Which 21st.dev / React Bits component do we use? | UI designer | UX designer, Frontend dev |
| How is the code structured? | Software architect | Frontend dev |
| How is it built? | Frontend developer | Architect, UI, UX |
| Is it correct and does it work? | QA engineer | Blackjack expert |
| Are the simulation numbers trustworthy? | Simulation analyst | Blackjack expert |
| How is it deployed? | Netlify expert | Architect |
| How should an agent or skill be written? | Meta agent | Orchestrator |

Micro-interactions are split three ways on purpose: **UX defines behaviour**
(trigger, feedback, timing, why it exists), **UI defines style** (easing, depth, glass,
which library component), **Frontend implements** it.

## Agreed tech stack (for all agents)

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | React + TypeScript | 21st.dev and React Bits are React component libraries |
| Build | Vite | Fast, outputs a static `dist/` folder that Netlify serves as-is |
| Styling | Tailwind CSS + shadcn/ui conventions | 21st.dev components install through the shadcn CLI and use Tailwind tokens; React Bits ships Tailwind variants |
| Motion | Motion (formerly Framer Motion) + whatever the chosen React Bits / 21st component uses | Micro-interactions and card animations |
| Cards | Deck of Cards API (`ApiShoe`) + local seeded shoe (`LocalShoe`) | See [../blackjack-integration-notes.md](../blackjack-integration-notes.md) |
| Simulation | Web Worker running `LocalShoe` | Keeps the UI smooth during big runs |
| Tests | Vitest (unit), Playwright (end-to-end) | |
| Hosting | **Netlify only** (static site; Functions only if truly needed) | Your requirement |

## Suggested build order

1. **Meta agent** turns these docs into agent and skill files.
2. **Product strategist** writes the one-page scope and acceptance criteria.
3. **Blackjack expert** writes the rules spec, strategy tables and expected results.
4. **UX designer** maps the customer journey and specifies the key micro-interactions.
5. **UI designer** defines the glass design system and picks components.
6. **Software architect** designs modules and interfaces.
7. **Frontend developer + QA** build and test the engine, then the UI.
8. **Simulation analyst** adds simulation mode and validates against expected results.
9. **Netlify expert** sets up deploy previews, then production.
