---
name: task-orchestration
description: Plans and runs multi-agent work for the Blackjack Strategy Lab team - breaking a request into owned tasks, writing self-contained briefs for specialist agents, sequencing and parallelising them, checking results and reporting status. Use when coordinating the team or delegating to any specialist agent.
---

# Task orchestration

## Workflow

Copy this checklist into your reply and track it:

```
- [ ] 1. Restate the goal and what "done" means
- [ ] 2. Break into tasks, one owner each (ownership table: docs/agents/README.md)
- [ ] 3. Order: mark dependencies; run independent tasks in parallel
- [ ] 4. Brief each specialist (template below)
- [ ] 5. Check each report against its definition of done
- [ ] 6. Resolve conflicts; escalate user decisions
- [ ] 7. Report to the user
```

## Who owns what (short form)

Scope → Morgan · blackjack correctness → Sully · flows/feel → Juniper ·
look/components → Lumen · structure/dependencies → Atlas · code → Kit ·
statistics → Sigma · tests/sign-off → Hawk · Netlify → Skye · agents/skills → Forge.

Typical chain for a new feature:
Morgan (story) → Sully (rules) → Juniper (flow + micro-interactions) → Lumen (visual)
→ Atlas (design, if structural) → Kit (build) → Hawk (test) → Skye (preview).

## Brief template

The specialist sees only this brief plus CLAUDE.md and its own files, so make it
self-contained:

```
Goal: <one sentence>
Context: <why; relevant decisions so far>
Read first: <exact docs/ paths>
Constraints: <rules, stack, scope limits>
Deliverable: <files to create/change, at which paths>
Done when: <checkable criteria>
Report: standard format (Summary, Files changed, Decisions and assumptions,
Open questions, Suggested next step)
```

## Checking a report
- Does it meet every "done when" item? If not, send it back with the specific gap.
- Did the agent decide something outside its lane? Route that decision to the owner.
- Are open questions the user's to answer? Collect them and ask once, together.

## Escalate to the user only for
Taste, money, scope, production deploys, deleting things, or two owners disagreeing.

## Status report to the user

```
Done: <items, with paths/links>
In progress: <item - owner>
Needs you: <decisions, each with a recommended option>
Next: <what happens next>
```
