# User stories: first draft

Scope and priorities come from [brief.md](brief.md). Default rules: 6D, S17, DAS, double
any two, 3:2, late surrender, peek, reshuffle at 75% penetration. "Units" are play units
with no value. Hawk should test each criterion against the default rules unless the
criterion says otherwise. Shoe-dependent cases use the local shoe with a forced or seeded
order.

### US-01 Play a round  [Must]
As a learner, I want to bet and play a hand against the dealer straight away, so that I
can practise decisions without signing up.

Acceptance criteria
- Given a cold load, when the page is ready, then the Play table is shown and I can choose a bet (1–100 units, default 10) and Deal, with no login or blocking modal.
- Given I deal, then I get 2 face-up cards and the dealer gets 1 face-up card and 1 face-down card, and my hand total is shown with soft totals labelled (for example "Soft 17").
- Given it's my turn, when I press Hit, then I get one card, and if my total goes over 21 the hand is marked "Bust" and is lost.
- Given it's my turn, when I press Stand, then my turn ends and the dealer plays.
- Given I have exactly 2 cards and enough units, when I press Double, then my bet doubles, I get exactly one card, and my turn ends. Double isn't available on 3 or more cards.
- Given my first 2 cards are an ace and a ten-value card and the dealer has no blackjack, then the hand is settled right away as Blackjack and pays 3:2 (15 units on a 10-unit bet).

### US-02 Split pairs  [Must]
As a learner, I want to split pairs, so that I can practise the hardest decisions in the chart.

Acceptance criteria
- Given my first 2 cards have the same rank (or are both ten-value), when I press Split, then I get two hands, each with the original bet, and I play them left to right with the active hand highlighted.
- Given I split, then each new hand gets a second card, and I can double on it (double after split).
- Given I split aces, then each hand gets exactly one card and stands automatically, and ace + ten after a split counts as 21 (pays 1:1), not Blackjack.
- Given a split hand is paired again (not aces), then I can resplit up to 4 hands in total.
- Given I don't have enough units for a second bet, then Split is disabled.

### US-03 Late surrender and insurance  [Must]
As a learner, I want the surrender and insurance options a real table offers, so that I
learn when to use them and when to refuse them.

Acceptance criteria
- Given surrender is on and I have only my first 2 cards (not after a split), when I press Surrender, then the hand ends and I get half my bet back (−5 on a 10-unit bet).
- Given surrender is off in settings, then the Surrender button isn't shown.
- Given the dealer's upcard is an ace, then before I act I'm offered insurance with "Take" and "Decline" (maximum half the bet).
- Given I decline insurance and the dealer has blackjack, then I lose my main bet (unless I also have blackjack, which is a push).
- Given I take insurance and the dealer has blackjack, then insurance pays 2:1. If the dealer doesn't have blackjack, the insurance bet is lost and play continues.

### US-04 See what the dealer does  [Must]
As a learner, I want to watch the dealer play by the rules, so that I understand how hands are settled.

Acceptance criteria
- Given the dealer's upcard is an ace or a ten-value card, then the dealer peeks before I act. If the dealer has blackjack, the hole card is shown and the round settles right away. If not, the hole card stays face down and there's no visible tell.
- Given my turn is over and at least one of my hands hasn't busted or surrendered, then the hole card is revealed and the dealer draws cards one at a time with a running total.
- Given S17 is set, then the dealer stands on soft 17. Given H17 is set, then the dealer hits soft 17.
- Given every one of my hands busted, then the dealer reveals the hole card and doesn't draw.
- Given the round ends, then each hand shows Win, Lose, Push, Blackjack, Bust or Surrender, plus its net units (for example "+10 units").
- Given the cut card (75% of the shoe) has been reached, when the round ends, then the shoe is reshuffled before the next deal and a "Shoe reshuffled" notice is shown.

### US-05 Basic-strategy hint and deviation feedback  [Must]
As a learner, I want to see the basic-strategy play and be told when I deviate from it,
so that I learn the chart through practice.

Acceptance criteria
- Given Hints are on, when it's my turn (including the insurance prompt), then the recommended action is highlighted on its button, using the active rules.
- Given Hints are on and I choose a different action, then I see a message right away naming my action and the recommended one (for example "Basic strategy: Stand, you chose Hit").
- Given Hints are off, then no recommendation is highlighted. Deviation messages appear only while Hints are on.
- Given surrender is off, then a hint never recommends Surrender (it falls back to the chart's alternative).
- Given the dealer shows an ace, then the hint for insurance is "Decline".

### US-06 Hi-Lo running and true count  [Must]
As a learner of card counting, I want to check my running and true count, so that I can
practise keeping the count.

Acceptance criteria
- Given Count is on, then a panel shows the running count, decks remaining and true count (running count ÷ decks remaining, rounded according to Sully's spec).
- Given cards are dealt, then the running count changes by +1 for each 2–6 and −1 for each ten-value card or ace, and doesn't change for 7–9. It only counts face-up cards.
- Given the hole card is revealed, then it's added to the count at that point, not before.
- Given the shoe is reshuffled, then the running count goes back to 0 and decks remaining resets.
- Given Count is off, then the count panel is hidden but still tracked, so turning it back on mid-shoe shows the correct values.

### US-07 Change table rules  [Must]
As a learner, I want to change the main table rules, so that I can practise and test the games I'd really find.

Acceptance criteria
- Given I open the Rules sheet, then I can set decks (1, 2, 4, 6, 8), dealer S17/H17, blackjack 3:2/6:5, and surrender on/off. The defaults are 6, S17, 3:2 and on.
- Given I change a rule during a round, then the change takes effect from the next round, and changing the number of decks starts a new shuffled shoe.
- Given 6:5 is set, then a 10-unit blackjack pays +12 units.
- Given I press "Restore defaults", then all four settings go back to the defaults above.
- Given I open Simulate, then it uses the same rules and lists them above the results.

### US-08 Bankroll in units with reset  [Must]
As a learner, I want a play bankroll measured in units, so that I can track results with no money involved.

Acceptance criteria
- Given a first visit, then the bankroll is 1,000 units, and no currency symbol appears anywhere in the app.
- Given a round settles, then the bankroll changes by exactly the net units shown for that round.
- Given my bet is larger than my bankroll, then Deal is disabled and the maximum bet is capped at the bankroll.
- Given the bankroll is below the minimum bet, then I see "Out of units" with a "Reset bankroll" button.
- Given I press "Reset bankroll" (always available in the menu) and confirm, then the bankroll goes back to 1,000 units and the session stats are cleared.

### US-09 Compare two strategies by simulation  [Must]
As someone testing techniques, I want to simulate two strategies on the same rules, so that I
can see how counting changes the expected edge, with its margin of error.

Acceptance criteria
- Given I open Simulate, then Strategy A is "Basic strategy, flat 1 unit" and Strategy B is "Basic strategy + Hi-Lo bet spread", and B's bet ramp (true count → units) is shown.
- Given I choose a number of hands (10,000, 100,000 or 1,000,000; default 100,000) and press Run, then progress is shown and the page stays responsive (I can scroll and change tabs).
- Given a run finishes, then for each strategy I see the edge as a % of initial units wagered ± its 95% CI, the hands played, the units wagered and the net units.
- Given a run, then it makes no calls to deckofcardsapi.com (all hands are dealt from the local shoe).
- Given default rules and 100,000 hands, then the run finishes in ≤ 30 s on a mid-range laptop.
- Given results are shown, then the short-form disclaimer (from the brief) is visible next to them.

### US-10 Keep playing when the card API is down  [Must]
As a learner, I want the game to keep working when the card service is unavailable, so that my practice isn't interrupted.

Acceptance criteria
- Given deckofcardsapi.com is unreachable or returns an error, when I load or deal, then within 5 s the app switches to a local shoe and play continues with no error screen.
- Given the local shoe is in use, then a small "Offline shoe" indicator is visible, and the cards still show rank and suit.
- Given the API fails, then the app doesn't keep retrying (no more than 1 retry before switching).
- Given the API works, then a single `deck_id` is reused for the whole shoe, and reshuffling calls `/shuffle/` on it instead of creating a new deck.

### US-11 Play with the keyboard  [Should]
As a keyboard user, I want single-key shortcuts, so that I can play quickly without a mouse.

Acceptance criteria
- Given it's my turn, when I press H, S, D, P or R, then I Hit, Stand, Double, Split or Surrender. Keys for actions that aren't available do nothing.
- Given the insurance prompt is open, when I press Y or N, then I take or decline insurance.
- Given a round has ended, when I press Enter or Space with no button focused, then a new round is dealt at the same bet.
- Given focus is in a text or number field, then the shortcuts are inactive.
- Given I press "?", then a list of shortcuts is shown and can be closed with Esc.
- (Must, whatever the priority of the shortcuts) Given I use only Tab, Enter and Space, then I can play a full round, including a split, and focus is always visible.

### US-12 Disclaimer and help  [Must]
As a learner, I want to know clearly that this is a free educational tool, so that I don't confuse it with gambling.

Acceptance criteria
- Given any screen (Play, Simulate, Rules, About), then the footer disclaimer from the brief is visible or one scroll away, and "help is available" links to ncpgambling.org in a new tab.
- Given I open About, then I see the full disclaimer, "1-800-GAMBLER (US)", and a statement that the house has the edge under basic strategy.
- Given any text in the app, then it contains no currency symbols and none of "win money", "beat the casino", "guaranteed" or "risk-free".
