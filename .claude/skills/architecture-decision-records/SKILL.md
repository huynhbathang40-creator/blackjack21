---
name: architecture-decision-records
description: Writes and maintains Architecture Decision Records (ADRs) for the blackjack app - template, numbering, when an ADR is required (new dependency, interface change, new service, Netlify Functions) and how to supersede one. Use when making or recording a technical decision, approving a dependency, or asking why something was built a certain way.
---

# Architecture Decision Records

Location: `docs/architecture/adr/NNNN-kebab-title.md`, numbered from `0001`, never
renumbered. Index in `docs/architecture/adr/README.md` (number, title, status).

## Write an ADR when
- Adding a runtime dependency (including each 21st.dev / React Bits component that
  pulls new packages).
- Changing a shared interface (`Shoe`, `Strategy`, `Counter`, `RoundState`, rules config).
- Adding any server-side piece (Netlify Functions, edge functions).
- Choosing between real alternatives (state management, chart library, RNG algorithm).

Small, reversible, local choices don't need one.

## Template

```markdown
# NNNN. <Decision in a few words>

Status: Proposed | Accepted | Superseded by NNNN
Date: YYYY-MM-DD
Deciders: Atlas (+ who was consulted)

## Context
What problem or force makes this decision necessary.

## Decision
What we will do, stated plainly.

## Alternatives considered
- Option: why not

## Consequences
What gets easier, what gets harder, what we must now do.
```

## Seed ADRs for this project
0001 React + TypeScript + Vite (for 21st.dev / React Bits compatibility) ·
0002 Tailwind + shadcn conventions · 0003 One `Shoe` interface, `ApiShoe` + `LocalShoe` ·
0004 Pure-TS engine with reducer-based round state machine · 0005 Simulation in a Web
Worker with seeded RNG · 0006 Static hosting on Netlify, no Functions for the proof of
concept.

## Superseding
Never edit an accepted ADR's decision. Write a new ADR and set the old one's status to
"Superseded by NNNN".
