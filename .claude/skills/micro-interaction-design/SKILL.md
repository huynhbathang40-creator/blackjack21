---
name: micro-interaction-design
description: Designs purposeful micro-interactions for the blackjack table - the trigger/rules/feedback/loops model, a spec template with timing budgets and reduced-motion fallbacks, and a catalogue of the key blackjack moments (deal, hole-card flip, chips, hint feedback, count pulse, outcomes, reshuffle, simulation progress). Use when specifying how an interaction behaves, choosing animation timing, or reviewing whether motion and feedback serve the user.
---

# Micro-interaction design

## Model (per interaction)
1. **Trigger**: user action or system event.
2. **Rules**: what happens, in what order, with what constraints.
3. **Feedback**: what the user sees/hears/feels that communicates the change.
4. **Loops and modes**: repeats, first-time vs. later, speed settings, reduced motion.

**Rule:** every animation must carry information (whose turn, what changed, what
you won). If it only decorates, cut it or make it subtler.

## Timing budgets

| Type | Duration |
|---|---|
| Direct response (press, hover, toggle) | < 100 ms to start; 100–150 ms total |
| Small state change (count tick, chip add) | 150–250 ms |
| Transition (card deal, panel open) | 200–400 ms per element |
| Celebration (blackjack, big win) | ≤ 1200 ms, skippable, never blocks input |
| Full initial deal (4 cards) | ≤ 1 s total at normal speed |

Speed setting: Normal / Fast (×0.5) / Instant (no motion, state changes only).

## Spec template (`docs/ux/micro-interactions.md`)

```markdown
### MI-04 Dealer hole-card flip
- Trigger: player stands / busts on last hand
- Rules: flip after 150 ms pause; then dealer draws one card at a time
- Feedback: 3D flip 300 ms; dealer total updates after flip; count updates if visible
- Loops & modes: Fast = 150 ms; Instant = swap image; reduced motion = cross-fade 150 ms
- Keyboard / screen reader: announce "Dealer reveals 10 of spades, dealer has 17"
- Sound (optional, off by default): soft card snap
- Candidate components: <21st.dev / React Bits link>, agreed with Lumen: <yes/no>
```

## Catalogue for this product (spec each)
- Deal: cards slide from shoe to positions, staggered 80–120 ms.
- Hole-card flip (above).
- Chip placement / bet change: chip drops onto bet circle, total ticks.
- Action buttons: press state; disabled actions dim with a reason on hover/focus.
- Hint feedback: after the action, a gentle check or a "basic strategy says Stand"
  nudge, never shaming.
- Count change: running/true count number pulses briefly; colour shift above thresholds.
- Outcome: win/lose/push/blackjack badges per hand; blackjack gets the one celebration.
- Split: hand separates into two with a smooth layout shift; active hand highlighted.
- Reshuffle: cut card appears, shoe shuffle animation, count resets visibly.
- Simulation: progress ring with hands/s; results reveal chart by chart.
- Error / offline: calm toast, no shake or red flash.

## Review checklist
```
- [ ] Does each animation communicate something?
- [ ] Within the timing budget? Never blocks the next action?
- [ ] Reduced-motion and Instant variants defined?
- [ ] Keyboard and screen-reader equivalent defined?
- [ ] Consistent with other interactions (same easing family, same direction logic)?
```
