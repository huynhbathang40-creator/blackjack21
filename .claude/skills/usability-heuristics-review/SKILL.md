---
name: usability-heuristics-review
description: Runs usability reviews of Blackjack Strategy Lab builds and designs - Nielsen's 10 heuristics applied to a blackjack trainer, task-based walkthrough scripts, a severity scale and a findings report template. Use when reviewing a build, deploy preview, prototype or flow for usability problems.
---

# Usability heuristics review

## Workflow
```
- [ ] 1. Get the build/preview URL or the flow docs
- [ ] 2. Run the task walkthroughs (below) on mobile and desktop widths
- [ ] 3. Check each heuristic
- [ ] 4. Rate severity, write the report, suggest fixes with an owner
```

Use Playwright screenshots (Bash) at 390×844 and 1440×900 to see what users see.

## Task walkthroughs
1. First visit: play one hand without help.
2. Split a pair of 8s and finish both hands.
3. Turn on hints; make a wrong play; understand the feedback.
4. Turn on the count; read the true count after a few hands.
5. Change the rules to H17 and 6:5.
6. Run a simulation comparing basic strategy vs. Hi-Lo with a spread; explain the result.

## Heuristics, as they apply here
1. Visibility of status: whose turn, totals, bet, count, shoe depth, simulation progress.
2. Match the real world: casino vocabulary and layout players recognise.
3. User control: undo bet before deal, cancel simulation, skip animations.
4. Consistency: same action, same place and look, everywhere.
5. Error prevention: disable illegal actions (e.g. double on 3 cards) with a reason.
6. Recognition over recall: show the hint chart, legend for count colours.
7. Flexibility: keyboard shortcuts, speed settings for experienced players.
8. Minimalist design: glass panels must not crowd the table.
9. Error recovery: offline fallback explained calmly.
10. Help: short contextual explanations, not a manual.

## Severity
0 not a problem · 1 cosmetic · 2 minor · 3 major (fix before release) · 4 blocker.

## Report (`docs/ux/reviews/<date>-<build>.md`)

| # | Heuristic | Where | Problem | Severity | Suggested fix | Owner |
|---|---|---|---|---|---|---|
