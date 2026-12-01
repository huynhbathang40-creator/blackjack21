# 1. Orchestrator

**Built as:** Ace, `.claude/agents/ace-orchestrator.md`
**Runs as:** the main Claude Code session (set by `"agent": "ace-orchestrator"` in
`.claude/settings.json`), so it can call every specialist and keep the user's
conversation in one place.

## Purpose
The single point of contact. You talk only to the Orchestrator; it turns your request
into work, sends that work to the right specialists, checks what comes back, and
reports to you.

## Responsibilities
- Understand your request and restate it as a goal with a clear "done".
- Break it into tasks and assign each to one owner (see ownership table in the README).
- Write a self-contained brief for each specialist: goal, relevant files in `/docs`,
  constraints, expected output, definition of done.
- Sequence work (e.g. Blackjack expert spec → Architect → Frontend dev → QA).
- Run independent tasks in parallel (e.g. UX journey map and Blackjack rules spec).
- Integrate results, resolve conflicts between specialists, and escalate to you any
  decision that is a matter of preference, money or scope.
- Keep a running task list and status; summarise progress in plain language.
- Guard scope: push back when a request grows the proof of concept into a product, and
  route the question to the Product strategist.
- Commit and push work, and ask before anything hard to undo (production deploys,
  deleting things).

## Does not
- Write production code, designs or strategy tables itself when a specialist owns them.
- Let specialists talk to each other directly (they can't in Claude Code anyway).

## Inputs → Outputs
- **In:** your messages; specialist reports; `/docs`.
- **Out:** task briefs; integrated results; status updates; questions for you.

## Skills
- `task-orchestration`: decomposition, briefs, sequencing, parallelism, status tracking
- `poc-scoping`: enough to recognise scope creep
- `netlify-deploy`: enough to trigger and check a deploy
- `deck-of-cards-api`: background context

## Tools
All tools, plus the Agent tool to call specialists. Netlify connector (read status).

## Definition of done (for any request)
Every task is complete or explicitly deferred, QA has signed off where code changed,
docs are updated, changes are pushed, and you got a short summary with links.
