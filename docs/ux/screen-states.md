# Screen states (first draft)

"Disabled" always means `aria-disabled="true"`. The control stays focusable and gives its reason through
`aria-describedby` (see MI-04). Always visible on every screen: the Play/Simulate tabs, Settings, and the disclaimer line.

## Play
| State | Visible | Enabled actions |
|---|---|---|
| First run (`betting`, no history) | Empty table, shoe, bankroll 1,000, 1-unit bet pre-placed, inline first-run note, hint toggle on, count toggle off | Chips, Backspace, Clear, Deal (focused), toggles, Settings |
| Betting | Previous round's cards cleared, bet circle with total, bankroll, chip tray, count panel (if on) | Chips, Clear, Deal (disabled if bet 0 or > bankroll); H/S/D/P/R disabled ("Place a bet and deal first") |
| Dealing (`dealing`, draw in flight) | Cards animating in; card-slot skeletons if the draw takes > 300 ms; dealer hole card face down | All actions disabled ("Dealing…"); toggles + Settings still work |
| Insurance (`insurance`) | Compact prompt above the action bar: "Dealer shows an Ace. Insurance costs N units." (or "Even money?") | Yes (Y), No (N/Esc); other actions disabled ("Answer insurance first") |
| Peek (`peek`) | "Dealer checks for blackjack…" next to the dealer hand | None (≤ 600 ms at Normal) |
| Player turn (`playerTurn`) | Active hand highlighted, "Hand 1 of 2" if split, hand total ("soft 17"), hint marker (if on), coach feedback from the last action | Legal actions from `legalActions`; the rest disabled with a reason |
| Drawing card (in flight) | Skeleton slot on the active hand after 300 ms | Actions disabled ("Drawing a card…") |
| Dealer turn (`dealerTurn`) | Hole card flips, dealer cards arrive one by one, dealer total updates | None; skippable with any key/click (jumps to the final state) |
| Round result (`settlement`/`roundOver`) | Per-hand badges, insurance result line, bankroll delta counting, celebration (player BJ only) | Deal ("Deal next hand", focused), chips/Clear (to change the bet), toggles |
| Out of units (`roundOver`, bankroll 0) | Message "You're out of units. It's only practice." | "Reset bankroll" (focused), Settings |
| Reshuffle (between rounds) | Shoe shuffle animation, "New shoe" label, count rolling to 0, decks left = full | Everything disabled ("Shuffling…") for ≤ 800 ms; Settings still works |
| Cut card reached (mid-round) | Cut-card marker on the shoe | Normal round actions |
| Error / offline | Toast (MI-13), then the "Local shoe" status chip next to the shoe; rendered card faces | Same as the matching state; nothing is blocked |
| Settings sheet open | Sheet over the table, round paused visually (no auto dealer play under the sheet) | Sheet controls only; Esc closes |

## Simulate
| State | Visible | Enabled actions |
|---|---|---|
| Idle (first time) | Two strategy cards (A, B) with presets, hands, seed, rules summary, one-line explainer "Same shuffled cards for A and B, so the comparison is fair." | Edit config, New seed, Run |
| Idle (invalid input) | Inline error under the field ("Enter 1,000 to 10,000,000 hands") | Run disabled ("Fix the hands field") |
| Running | Progress bar, hands done/total, hands/s, time left, seed; config shown read-only | Cancel (focused), tabs, Settings (read-only for rules while running) |
| Done | Results: edge ± CI per strategy, difference + verdict, outcome rates (win/loss/push/BJ/bust/surrender %), bankroll chart; "Seed 48213 · 100,000 hands · 6D S17 3:2" | Edit config, Run again, New seed |
| Stale (config edited after done) | Results dimmed + label "Settings changed. Run again to update." | Run, edit |
| Cancelled | "Cancelled at 34,000 of 100,000 hands." Partial results if ≥ 1,000 hands, labelled "Partial (wider uncertainty)" | Run (from the start, same seed), edit |
| Error | Calm message "The simulation stopped unexpectedly. Your settings are kept." | "Run again (same seed)", edit |
