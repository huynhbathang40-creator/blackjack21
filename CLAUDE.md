# Blackjack Strategy Lab

A web app for playing blackjack and experimenting with blackjack techniques (basic
strategy, card counting, bet spreads), with simulations to compare them. Deployed on
**Netlify only**. Apple-style glassmorphic UI with micro-interactions from 21st.dev
and React Bits.

## The team

Every session starts as **Ace**, the orchestrator (`.claude/settings.json` →
`"agent": "ace-orchestrator"`). Ace delegates to the specialists:

| Persona | Agent name | Role |
|---|---|---|
| Ace | `ace-orchestrator` | Orchestrator: the one you talk to |
| Forge | `forge-meta-agent` | Builds and improves agents and skills |
| Morgan | `morgan-product-strategist` | Product and business: scope, stories, metrics |
| Sully | `sully-blackjack-expert` | Blackjack rules, strategy, counting, correctness |
| Juniper | `juniper-ux-designer` | Customer journey, flows, micro-interaction behaviour |
| Lumen | `lumen-ui-designer` | Glassmorphic visual design, component sourcing |
| Atlas | `atlas-architect` | Architecture, interfaces, tech decisions |
| Kit | `kit-frontend-developer` | Builds the app |
| Sigma | `sigma-simulation-analyst` | Simulations and statistics |
| Hawk | `hawk-qa-engineer` | Testing and sign-off |
| Skye | `skye-netlify-expert` | Netlify configuration and deploys |

Role details: `docs/agents/`. Skills: `.claude/skills/` (catalog in `docs/skills/README.md`).

## Where things live

| Path | What |
|---|---|
| `docs/` | Research, specs and decisions; the shared source of truth |
| `docs/deck-of-cards-api.md` | Deck of Cards API reference |
| `knowledge/<agent-name>/` | Knowledge the user adds for one agent |
| `knowledge/shared/` | Knowledge the user adds for every agent |
| `.claude/agents/` | Agent definitions |
| `.claude/skills/` | Skills |
| `.claude/agent-memory/<agent-name>/` | Each agent's own learned notes (written by the agent) |

## Rules for every agent

- Before working, read your `knowledge/<your-agent-name>/` folder and `knowledge/shared/`.
  User-added knowledge overrides your defaults. If it contradicts a spec in `docs/`,
  point out the conflict instead of silently picking one.
- Stay in your lane (see the ownership table in `docs/agents/README.md`). If a task
  needs another role's decision, say so in your report rather than deciding it.
- Write outputs to the paths your agent file names, so other agents can find them.
- Stack: React + TypeScript + Vite + Tailwind (shadcn conventions) + Motion; Vitest and
  Playwright; static build deployed to Netlify. New dependencies need Atlas's approval.
- This is a free training simulator: no real money, no gambling claims.
- End every task with the standard report:
  **Summary** · **Files changed** · **Decisions and assumptions** · **Open questions** ·
  **Suggested next step** (and for whom).
