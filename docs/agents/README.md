# Agent Roster: Blackjack Strategy Lab (Proof of Concept)

Status: **documentation only**. These describe the agents and skills to build later
(as Claude Code `.claude/agents/*.md` files and `SKILL.md` skills). Nothing here is built yet.

## Goal of the proof of concept

A web app, deployed on **Netlify only**, where you can:

1. Play blackjack against a dealer with real card images (Deck of Cards API).
2. Turn on strategy aids (basic strategy hints, Hi-Lo running/true count).
3. Run fast simulations comparing strategies and see the results as charts.

It looks and feels premium: an Apple-style **glassmorphic** UI with polished
**micro-interactions** sourced from **21st.dev** and **React Bits**.

## The roster (11 agents)

| # | Agent | One-line role | File |
|---|-------|---------------|------|
| 1 | Orchestrator | The one agent you talk to; plans, delegates, integrates | [orchestrator.md](orchestrator.md) |
| 2 | Meta agent | Builds and improves the other agents and skills | [meta-agent.md](meta-agent.md) |
| 3 | Product strategist | Business owner: scope, user stories, success metrics | [product-strategist.md](product-strategist.md) |
| 4 | Blackjack expert | Rules, strategy, counting, correctness | [blackjack-expert.md](blackjack-expert.md) |
| 5 | UX designer | Customer journey, flows, micro-interaction behaviour | [ux-designer.md](ux-designer.md) |
| 6 | UI designer | Glassmorphic visual system, component sourcing | [ui-designer.md](ui-designer.md) |
| 7 | Software architect | Structure, interfaces, tech decisions | [software-architect.md](software-architect.md) |
| 8 | Frontend developer | Builds the app | [frontend-developer.md](frontend-developer.md) |
| 9 | Simulation analyst | Monte Carlo runs, statistics, result charts | [simulation-analyst.md](simulation-analyst.md) |
| 10 | QA engineer | Tests, validation, code review | [qa-engineer.md](qa-engineer.md) |
| 11 | Netlify expert | Configuration, deploys, previews | [netlify-expert.md](netlify-expert.md) |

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
- **Claude Code constraint:** subagents cannot start other subagents. So the
  Orchestrator must be the **main session** (configured via `CLAUDE.md` or started with
  `claude --agent orchestrator`), and every specialist is a subagent it calls.
  Specialists hand off *through* the Orchestrator, never directly.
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
