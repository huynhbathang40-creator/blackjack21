---
name: customer-journey-mapping
description: Customer-journey and experience design for the Blackjack Strategy Lab - persona and journey-map templates, the journey stages from first visit to running experiments, user-flow notation, screen-state checklist, first-run experience and progressive disclosure of advanced features. Use when designing personas, journey maps, user flows, onboarding, information architecture or screen states.
---

# Customer-journey mapping

## Personas (start with two; refine with Morgan)

```markdown
## <Name>, <one-line description>
- Goal: what they want from the app
- Knows: what they already know about blackjack
- Context: device, time available, mood
- Frustrations: with existing trainers/sites
- Success looks like: the moment they get value
```

Default pair: **the curious learner** (knows the rules, wants to learn basic strategy)
and **the experimenter** (knows basic strategy, wants to test counting and bet spreads).

## Journey stages for this product
Discover → First hand → Learn (hints, count) → Experiment (simulation) → Understand
results → Return.

## Journey map template (`docs/ux/journey-map.md`)

| Stage | User goal | Actions | Touchpoints | Thinking / feeling | Pain points | Opportunities |
|---|---|---|---|---|---|---|
| First hand | Play right away | Taps Deal | Table, Deal button | "Is this free? Do I sign up?" | Setup friction | Playable in <10 s, no sign-up, defaults preset |

Fill one row per stage per persona. Emotions drive micro-interaction priorities: the
"moments that matter" (first win, first correct hint, first simulation result) get the
most care.

## User flow notation (`docs/ux/flows.md`)

```
[Screen] → (user action) → {system decision} → [Screen]
[Table: betting] → (tap Deal) → {API ok?} → yes: [Table: player turn]
                                          → no:  [Toast: offline mode] → [Table: player turn, local shoe]
```

Flows to cover: play a round, double, split (multiple hands), insurance/peek,
surrender, toggle hints, toggle count, change rules, reshuffle, run simulation,
compare results, first run.

## Screen-state checklist (every screen)
```
- [ ] Empty / first time
- [ ] Loading (API call in flight; keep it < 300 ms perceived or show skeleton)
- [ ] Ideal / success
- [ ] Error (API down → local shoe fallback, with a calm message)
- [ ] Edge: end of shoe / reshuffle, dealer blackjack, max split hands, long simulation
```

## First-run principles
- Playable immediately with sensible defaults; no forced tutorial.
- One optional, skippable coach mark per concept, shown at the moment it's relevant
  (e.g. first time a split is possible).
- Advanced features (count, deviations, simulation settings) are one level deeper:
  progressive disclosure, not hidden.

## Information architecture
Three areas: **Play** (table) · **Train** (hints, count drills) · **Simulate**
(set up runs, results). Settings (rules, speed, sound, motion) in a sheet reachable
from all three.
