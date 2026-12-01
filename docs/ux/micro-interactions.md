# Micro-interactions (first draft)

## Global rules
- **Speed factor** `k` (from Settings): Normal 1, Fast 0.5, Instant 0. Every duration below is the Normal value × k.
- **Instant**: no movement and no fades; only state changes. Badges and labels still appear.
- **Reduced motion** (OS `prefers-reduced-motion` or an app toggle): no movement, scaling, flips or particles.
  Use opacity cross-fades of ≤ 150 ms instead. When both apply, Instant wins.
- **Never block input.** A new action jumps any running animation to its end state at once.
  Controls are locked only while a draw request is in flight ("Drawing a card…").
- **One easing family**: ease-out for things arriving, ease-in for things leaving, one spring for layout shifts (Lumen to tune).
  Cards always travel from the shoe (top right) to their hand; discards go to the tray (top left).
- **Live regions**: one `aria-live="polite"` region for the game and one for simulate. Announce one message per event and never per frame.
  Card names come from `value` + `suit`: "10 of spades", "Ace of hearts". Each card `img` uses the same text as `alt`;
  the hole card's alt is "Face-down card".

## Keyboard map (Play tab only; help panel opens with `?`)
| Key | Action | Key | Action |
|---|---|---|---|
| H | Hit | Space / Enter | Deal / Deal next hand (only when focus is not on another button or field) |
| S | Stand | Y / N | Take / decline insurance (Esc declines too) |
| D | Double | 1 / 2 / 3 | Add a 1 / 5 / 25 chip |
| P | Split | Backspace | Remove the last chip |
| R | Surrender | C | Read the count aloud (via the live region) |
| ? | Shortcut help | Esc | Close the sheet, coach mark or help; skip a celebration |

Shortcuts are ignored while typing in an input, while a sheet or dialog is open, and on the Simulate tab
(there, only Esc = Cancel while running). Pressing the key for a disabled action shows its reason (MI-04) and does nothing else.

---
### MI-01 Deal
- Trigger: Deal (button, Space, Enter).
- Rules: one draw of 4 cards; order: player, dealer up, player, dealer hole. Each card is drawn and then announced. The total appears once both player cards have landed.
- Feedback: each card slides from the shoe and flips face-up as it lands (hole card stays down). 250 ms travel, 100 ms stagger, about 550 ms total. Skeleton slots appear if the draw takes > 300 ms.
- Modes: Fast about 275 ms. Instant: all 4 appear at once. Reduced motion: cards fade in place, 150 ms, 50 ms stagger.
- SR: "You have 8 and 8, 16. Dealer shows 10." Soft hands: "Ace and 6, soft 17."
- Component: staggered list animation (Motion `staggerChildren`); a card flip like React Bits "Flip card" / 21st.dev card-flip.

### MI-02 Hole-card flip (and MI-02a peek)
- Trigger: dealer turn starts, a peek finds a dealer blackjack, or every player hand is bust/surrendered.
- Rules: 150 ms pause, then flip. The dealer total updates after the flip. Then dealer hits one card at a time with a 500 ms gap. The count includes the hole card only after the flip.
- Peek (A or ten up): label "Dealer checks for blackjack…" for 400 ms. On no blackjack, "No dealer blackjack" fades out after 600 ms. The card does not flip.
- Feedback: 3D Y-axis flip, 300 ms.
- Modes: Fast flip 150 ms, gap 250 ms. Instant: swap image, no gaps. Reduced motion: 150 ms cross-fade, gap kept at 300 ms so the order stays readable.
- SR: "Dealer reveals 7 of clubs. Dealer has 17." One message per dealer card: "Dealer draws 5, 22. Dealer busts."

### MI-03 Chip / bet change
- Trigger: chip click/tap, keys 1/2/3, Backspace, Clear; also the automatic clamp when the bet > bankroll.
- Rules: only in betting/roundOver. The bet can't exceed min(bankroll, 100). A chip that would go over is disabled ("Max bet is 100 units" / "Only 12 units left").
- Feedback: the chip drops onto the bet circle (200 ms, small settle); the bet total ticks (150 ms). Remove: the chip lifts back to the tray (150 ms). Clamp: the bet total ticks down, with the note "Bet lowered to your 12 units".
- Modes: Instant: the number changes only. Reduced motion: the chip fades in place, and the number changes with no count animation.
- SR: "Bet 6 units." (one message per change, debounced 300 ms).
- Component: animated number counter like React Bits "CountUp".

### MI-04 Action button press + disabled-with-reason
- Trigger: click/tap/key on Hit, Stand, Double, Split, Surrender, Deal, Insurance Yes/No.
- Rules: render from `legalActions`; the order and position of the buttons never change between rounds. A disabled button stays visible and focusable (`aria-disabled`).
- Feedback: press visual starts < 50 ms and lasts 100 ms. A key press shows the same pressed state on its button. Disabled: dimmed, and the reason shows on hover/focus as a tooltip. On touch, tapping a disabled button shows the reason under the action bar for 2.5 s. No shake.
- Reasons (exact copy): Double: "Double only on your first two cards" · "Not enough units to double" · "Double after split is off in Settings".
  Split: "Split needs a pair" · "Maximum 4 hands" · "Split aces can't be split again" · "Not enough units to split".
  Surrender: "Surrender is off in Settings" · "Surrender only on your first two cards" · "Surrender isn't allowed after a split".
  Deal: "Place a bet to deal" · "Bet is more than your bankroll". Any action outside your turn: "Wait for your turn".
  Insurance Yes: "Not enough units for insurance".
- Modes: the same in all modes (press is ≤ 100 ms; reduced motion uses colour only).
- SR: the button name includes its key ("Double, D"). A disabled press announces the reason.

### MI-05 Hint and coach feedback (hint toggle ON)
- Trigger: playerTurn begins on a hand (before the action), and every player action (after the action).
- Rules: before acting, the recommended button gets a small "Hint" marker, and the line "Basic strategy: Double" sits above the bar. If the best play isn't allowed, show the fallback: "Basic strategy: Double (not allowed), so Hit". After acting: a match gets a check and "Matches basic strategy", which fades after 1.5 s. A mismatch gets a neutral info note: "Basic strategy says Stand on 16 vs 10." It stays until the next action. Never red, never "wrong", no sound. The table rules feed the chart.
- Feedback: note fades in 150 ms. No movement on the table.
- Modes: Instant: appear/disappear. Reduced motion: fade only (it already is).
- SR: after the action's own announcement: "Matches basic strategy." or "Basic strategy says Stand here."
- Component: small inline callout/badge (21st.dev "badge" / "callout" kind).

### MI-06 Count pulse
- Trigger: any card becomes face-up (including the hole card at the flip); reshuffle.
- Rules: the panel is shown only when the count toggle is on, but it always counts. RC is an integer with a sign ("+3"). TC = RC / decks left, one decimal ("+1.4"; Sully to confirm rounding). Decks left goes to the nearest 0.5. State labels with text, not colour alone: TC ≥ +2 "Favourable"; TC ≤ −2 "Unfavourable".
- Feedback: the changed number pulses (scale 1 → 1.1 → 1, 200 ms) with a ▲/▼ glyph for 600 ms. Several cards inside 200 ms combine into one pulse.
- Modes: Fast 100 ms. Instant: number only. Reduced motion: no scale; the glyph alone shows the direction.
- SR: never per card. At roundOver, if the panel is visible: "Running count +3, true count +0.6, 4.5 decks left." The C key reads it on demand.
- Component: number ticker like React Bits "CountUp" / 21st.dev "number-ticker".

### MI-07 Outcome badges per hand
- Trigger: settlement.
- Rules: one badge per hand, left to right with a 150 ms stagger, then the insurance line, then the bankroll delta. Each badge has text and a value: "Win +2", "Lose −1", "Push 0", "Bust −1", "Blackjack +1.5", "Surrendered −0.5". Colour is only extra.
- Feedback: badge fades and scales 0.9 → 1 (200 ms). The bankroll counts to its new value (400 ms) with "+3" / "−1" next to it for 1.5 s.
- Modes: Instant: all at once, no counting. Reduced motion: fade 150 ms, no scale, no counting.
- SR: one summary: "Hand 1 wins 2. Hand 2 loses 1. Net +1. Bankroll 1,004 units."

### MI-08 Blackjack celebration
- Trigger: a player natural that pays (not when it pushes against a dealer blackjack). Nothing else celebrates.
- Rules: ≤ 1000 ms. Never blocks input; any key/click/Deal ends it immediately. Plays at most once per round.
- Feedback: soft glow pulse around the hand plus a brief sparkle burst (≤ 12 particles), and a "Blackjack +1.5" badge. No flashing: max 1 flash, never > 3 per second. Sound off by default.
- Modes: Fast 500 ms. Instant and reduced motion: badge only, no glow or particles.
- SR: "Blackjack! You win 1.5 units."
- Component: lightweight confetti/sparkle like React Bits "ClickSpark"/"Particles" kind, clipped to the hand area.

### MI-09 Split separation + active hand
- Trigger: Split.
- Rules: the pair separates into two hands (one card each). Hand 1 becomes active and gets its second card; when it finishes, Hand 2 becomes active and gets its second card. Max 4 hands. With split aces, each hand gets one card, both auto-stand, and a note says "Split aces get one card each".
- Feedback: layout shift of 300 ms (spring). The active hand is raised and outlined, with a "Hand 1 of 2" label. Finished hands dim slightly and keep their total. The highlight moves to the next hand in 200 ms.
- Modes: Fast 150/100 ms. Instant: jump. Reduced motion: no slide; the hands cross-fade into place and the highlight changes without movement.
- SR: "Split. Playing hand 1 of 2: 8, dealt 3, 11." On each change: "Hand 2 of 2: 8, dealt 10, 18."
- Component: Motion `layout` animation (no third-party component needed).

### MI-10 Insurance prompt
- Trigger: dealer up-card is an Ace (after the deal).
- Rules: inline prompt (not a modal) that holds focus on No (the basic-strategy default; no nudge copy). Y/N/Esc. If the hint is on: "Basic strategy: decline insurance".
- Feedback: slides up from the action bar, 200 ms; leaves in 150 ms. Result line at settlement: "Insurance pays +1" / "Insurance lost −0.5".
- Modes: Instant/reduced motion: appear, or fade 150 ms.
- SR: "Dealer shows an Ace. Take insurance for 0.5 units? Y for yes, N for no."

### MI-11 Reshuffle
- Trigger: next deal after the cut card, a decks change, or New shoe.
- Rules: runs between rounds only. Shown for at least 600 ms so counters notice. The count resets to 0 and decks left returns to full.
- Feedback: the discard tray sweeps back into the shoe, then a short riffle in the shoe (800 ms total). The count numbers roll to 0, and a "New shoe" label shows for 2 s.
- Modes: Fast 400 ms (min 300). Instant: no animation; "New shoe" label for 2 s. Reduced motion: "Shuffling…" label fades for 600 ms.
- SR: "Shuffling a new shoe. Count reset to zero."

### MI-12 Simulation progress and results reveal
- Trigger: Run, worker progress messages, done, Cancel.
- Rules: UI updates at most every 100 ms. Runs that finish in < 500 ms skip the progress UI. ETA appears after 1 s of data.
- Feedback (progress): a determinate bar plus "42,000 / 100,000 hands · 85,000 hands/s · about 1 s left". No spinner-only state.
- Feedback (reveal): sections in order, staggered 120 ms: (1) edge cards A, B, then the difference, with numbers counting up over 600 ms and CI bars growing from the point estimate over 400 ms; (2) verdict sentence; (3) outcome-rate table; (4) the bankroll chart line draws over 800 ms. Focus moves to the "Results" heading (`tabindex=-1`).
- Modes: Fast halves every duration. Instant and reduced motion: everything appears at once; the progress bar updates without tweening.
- SR (sim live region): at 25/50/75%: "Simulation 50% done." When done: "Simulation complete. A: player edge −0.52%, 95% CI −0.61 to −0.43. B: +0.31%, 95% CI +0.12 to +0.50. B did better." Cancel: "Simulation cancelled at 34,000 hands." The chart has a text summary and a data table toggle.
- Component: progress bar (shadcn Progress), counter (React Bits "CountUp" kind), line chart from Lumen/Atlas's chart pick.

### MI-13 Offline toast
- Trigger: F8 fallback (once per session).
- Rules: bottom-centre, info tone. No red, no shake. It does not take focus. Auto-dismiss after 6 s, paused on hover/focus. Has a Close button. A persistent "Local shoe" status chip remains near the shoe afterwards.
- Copy: "Card server unavailable. Playing with a built-in shoe; everything else works the same."
- Feedback: fade + 8 px rise in 200 ms; leaves in 150 ms. Instant/reduced motion: fade only.
- SR: the same copy, polite.
- Component: toast (shadcn "Sonner" kind).

## Agreed with Lumen
None yet. Lumen picks the final components against the glass system, and the picks get recorded here.
