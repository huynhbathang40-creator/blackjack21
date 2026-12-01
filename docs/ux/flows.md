# UX flows (first draft)

Owner: Juniper. Behaviour only; visuals are Lumen's. Phase names follow the
`game-state-machine` skill (`betting · dealing · insurance · peek · playerTurn · dealerTurn · settlement · roundOver`).
Notation: `[Screen] → (action) → {decision} → [Screen]`.

## Personas
**Lena, the curious learner.** Knows the rules and wants to learn basic strategy without being judged.
Plays on her phone, in 5-10 minute breaks. Sticks around if the coach feels kind and the first hand starts straight away.

**Theo, the experimenter.** Knows basic strategy and wants to see what counting and bet spreads actually do.
Uses a laptop and keyboard, and runs long sessions. Sticks around if the simulation results are reproducible and show uncertainty honestly.

## Journey (both personas)
| Stage | Goal | Feeling / risk | What we do |
|---|---|---|---|
| Discover | "What is this?" | "Real money? Sign-up?" | Disclaimer line always visible; no sign-up; table ready on load |
| First hand | Play right away | Setup friction | 1-unit bet pre-placed; Deal is focused; works in under 10 s |
| Learn | Know the right play | Fear of being told off | Hint on by default; neutral feedback after each action; count is one toggle away |
| Experiment | Compare A vs B | "Is this rigged/random?" | Presets, visible seed, Cancel, honest progress |
| Understand | "Did B really win?" | Misreading noise as signal | Edge with 95% CI, plain-language verdict |
| Return | Pick up where they left off | Losing settings | Rules, toggles, bankroll and speed saved locally |

## F1 First visit
```
[App load] → {saved state?} → yes: restore rules/toggles/bankroll → [Play: betting]
                            → no: defaults (6D, S17, 3:2, late surrender on, DAS on, Normal speed,
                                  hint ON, count OFF, bankroll 1,000 units, bet 1 unit) → [Play: betting]
[Play: betting] shows the inline first-run note "Free educational simulator, no real money. Press Deal to start."
  → (Deal / Space / Enter) → the note closes for good → F2
In parallel: {API create shoe ok within 4 s?} → no: F8 (the player never waits on this; Deal uses the local shoe)
```

## F2 Full round
```
[betting] → (chips / Backspace) → bet ≤ bankroll and ≤ 100 → (Deal)
  → {draw 4 in flight > 300 ms?} → show card-slot skeletons
  → [dealing] P, D-up, P, D-hole (MI-01)
  → {dealer up = Ace and insurance enabled?} → yes: [insurance prompt] (Y take / N decline, half bet)
        • player has blackjack → the prompt reads "Even money?" (same keys)
        • bankroll < bet/2 → Yes is disabled with a reason; N or Esc declines
  → {dealer up = Ace or ten-value} → [peek] "Dealer checks for blackjack…" (MI-02a)
        → dealer BJ: flip hole card → insurance pays 2:1 → player BJ pushes, otherwise lose → [roundOver]
        → no BJ: "No dealer blackjack" → insurance lost (if taken) → continue
  → {player blackjack?} → yes: pays 3:2 (or 6:5) at once, celebration MI-08 → [roundOver]
  → [playerTurn] buttons come from legalActions; illegal ones are disabled with a reason (MI-04)
     Hit: draw 1 → {bust?} yes: Bust badge, move to next hand | {21?} auto-stand
     Stand: next hand, or dealer turn
     Double: first 2 cards only, bankroll ≥ bet → bet ×2, exactly 1 card, auto-stand
     Split: pair (ten-values by value) → MI-09; each hand plays in turn, left to right;
            the 2nd card is dealt to a hand as it becomes active; split aces get 1 card each and auto-stand;
            up to 4 hands; DAS follows the rules
     Surrender: first 2 cards, not after a split, rule on → lose half, hand greys out, "Surrendered −0.5"
  → {any hand still live (not bust/surrendered)?}
        yes: [dealerTurn] flip hole card (MI-02), draw to 17 per S17/H17, one card at a time
        no:  flip hole card only (so the count stays correct); dealer does not draw
  → [settlement] badges per hand, left to right (MI-07); bankroll counts up or down
  → [roundOver] focus moves to Deal ("Deal next hand"); bet stays the same (clamped to the bankroll)
  → {cut card reached, or a shoe-level rule changed?} → F5 → [betting]
Bankroll 0 → Deal disabled ("Out of units") + an inline "Reset bankroll" button (no confirmation needed at 0)
```

## F3 Toggle hint / count
```
(Hint toggle) → ON: during playerTurn the recommended button gets a "Hint" marker plus text "Basic strategy: Double";
                    after each action the coach feedback appears (MI-05)
              → OFF: marker and feedback are gone from the next decision
(Count toggle) → ON: panel shows Running count, True count, Decks left; the values already reflect every card seen
                 since the shuffle (counting always runs, the toggle only shows it); first time only: a coach mark
                 "Hi-Lo: 2-6 = +1, 7-9 = 0, 10-A = −1"
              → OFF: panel hidden; nothing is lost
Both can be switched in any phase, and the change takes effect immediately.
```

## F4 Change rules (Settings sheet)
```
(Settings button) → [Sheet: Rules · Speed · Resets] (focus trapped, Esc closes, focus returns to the Settings button)
  → (edit rule) → saved straight away (no Save button)
     {mid-round?} → banner "Changes apply from the next round."
     Payout / S17-H17 / surrender / DAS → apply when the next round is dealt
     Decks → apply at the next round boundary with a new shoe (F5); helper text "Changing decks shuffles a new shoe."
  → Speed Normal / Fast / Instant → immediate (it affects only animation)
  → Resets: "Reset bankroll" · "New shoe" · "Restore default rules", each with an inline confirm
     ("Reset bankroll to 1,000 units?" Confirm / Cancel). New shoe while mid-round → happens after the round.
```

## F5 Reshuffle
```
{cut card drawn mid-round} → small "Cut card" marker on the shoe + live message "Cut card reached. Shuffling after this round."
[roundOver] → (Deal) → [reshuffle] (MI-11): shuffle the API shoe or make a new local shoe; count resets to 0
           → [betting] → deal continues automatically with the same bet (the player already pressed Deal)
A reshuffle never happens mid-round.
```

## F6 Run / cancel a simulation
```
[Simulate: idle] defaults: A = basic strategy, flat 1 unit; B = basic strategy + Hi-Lo spread 1-8 units;
   hands 100,000 (10k / 100k / 1M / custom up to 10M); seed is random but shown, editable, with a "New seed" button;
   rules = the current table rules (summary line + "Edit in Settings")
  → (Run) → {inputs valid?} no: inline error at the field, focus moves to it
  → [running] Web Worker, MI-12 progress; config locked; Run turns into Cancel
       (switch to Play) → the run continues; the tab label shows "Simulate 42%"
       (Cancel / Esc while focus is in Simulate) → [cancelled] partial results if ≥ 1,000 hands, labelled "Partial"
       {worker error} → [error] "The simulation stopped unexpectedly." + "Run again (same seed)"
  → [done] results reveal (MI-12): edge ± 95% CI per strategy, difference A vs B with verdict,
     outcome rates, bankroll chart
  → (edit any config) → results dim with the label "Settings changed. Run again to update." (they stay readable)
```
Verdict wording: if the CIs of A and B overlap → "Not enough hands to tell these apart. Try more hands."
If they don't → "B beat A by 0.8% of units bet (95% CI …)". The edge is the *player's* edge (negative means the house wins).

## F7 Mode switch
Play / Simulate is a tablist at the top. Switching keeps the round state and any running sim. Play
shortcuts only work while Play is shown.

## F8 API offline fallback
```
{create shoe or draw fails, or takes > 4 s} → retry once silently
  → still failing → switch to LocalShoe for the rest of the session → toast MI-13 (once per session)
  Mid-round failure: a fresh local shoe finishes the round; the count resets and the live region says why.
  Card art: built-in rendered cards are used, because API images may be unreachable too.
  Settings shows "Cards: local shoe · Try online again" (it takes effect at the next shoe).
```
