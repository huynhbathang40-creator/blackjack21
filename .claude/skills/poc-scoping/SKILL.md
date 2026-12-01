---
name: poc-scoping
description: Defines and defends the scope of the Blackjack Strategy Lab proof of concept - one-page product brief, MoSCoW prioritisation, user stories with Given/When/Then acceptance criteria, measurable success metrics and the "not now" list. Use when writing the product brief or stories, deciding whether a request is in scope, or prioritising features.
---

# Proof-of-concept scoping

## Starting scope (adjust with the user)

**Must:** play rounds vs. dealer with Deck of Cards API cards (6-deck shoe), hit /
stand / double / split, basic-strategy hint toggle, Hi-Lo running and true count
toggle, configurable core rules (decks, S17/H17, 3:2 vs 6:5), simulation mode
comparing two strategies with results charts, glass UI, works on mobile, deployed on
Netlify.
**Should:** surrender, insurance, bet spread by true count, keyboard shortcuts,
speed control.
**Could:** extra counting systems (KO, Hi-Opt I, Omega II, Zen), Illustrious 18
deviations, drill/training mode, sound.
**Won't (now):** accounts, real money, multiplayer, leaderboards, payments, native apps.

## One-page brief template (`docs/product/brief.md`)

```markdown
# Product brief
## Who it's for
## Problem
## Value proposition (one sentence)
## Core features (Must)
## Non-goals (Won't now)
## Success metrics
## Risks and assumptions
```

## User story format (`docs/product/user-stories.md`)

```markdown
### US-03 Toggle basic-strategy hint  [Must]
As a player learning basic strategy, I want to see the recommended play,
so that I learn the correct decision for each hand.

Acceptance criteria
- Given hints are on, when it's my turn, then the recommended action is highlighted.
- Given I choose a different action, when the hand resolves, then I see that it
  deviated from basic strategy.
- Given hints are off, then no recommendation is shown.
```

Every criterion must be checkable by Hawk without asking anyone.

## Success metrics (examples, make them measurable)
- First hand playable within 10 s of page load, no sign-up.
- 100,000-hand simulation completes in under 30 s on a mid-range laptop.
- Basic-strategy simulation matches the expected house edge within its 95% CI.
- Lighthouse accessibility score ≥ 90.

## Scope decision rule
For any new request answer: **Does it serve the core goal (learn and test blackjack
techniques)? Is it needed to prove the concept?** If no to either → "later", recorded
in the brief's Won't list with the reason.
