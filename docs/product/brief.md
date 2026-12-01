# Product brief: Blackjack Strategy Lab (first draft)

Owner: Morgan (product) · Status: first draft, built and pushed to `main` in a single day,
then deployed to Netlify by hand by the user · Stories: [user-stories.md](user-stories.md)

## Who it's for
Someone **learning and testing blackjack techniques**: a beginner learning basic strategy,
or a hobbyist curious about card counting who wants to see what it really changes,
without paying anything or putting money at risk. They use a laptop or phone and want to
play within seconds.

## Problem
Strategy charts and counting books are abstract. Learners have no cheap way to (a) practise
decisions and get told right away when they're wrong, or (b) check what a technique does to
the edge without trusting someone else's numbers. Casino apps are built for wagering, not
for learning.

## Value proposition (one sentence)
A free, no-sign-up blackjack table that coaches you on basic strategy and the Hi-Lo count,
and lets you simulate thousands of hands to see, with error bars, how a technique changes
the edge.

## Default rules (settled by Ace; the user can change them later)
6 decks, dealer stands on soft 17, double on any two cards, double after split, blackjack
pays 3:2, late surrender, dealer peeks, reshuffle at 75% penetration. The settings sheet
can change decks, S17/H17, 3:2 or 6:5, and surrender on/off. Counting system: Hi-Lo only.

## MoSCoW for the first draft
**Must (ships today)**
- **Play:** bet in units, deal, hit, stand, double, split, late surrender, insurance
  (take/decline). Dealer peek, visible dealer play, settlement, reshuffle at the cut card.
- **Cards:** drawn from the Deck of Cards API. If it fails, the app switches to a local
  shoe automatically and play continues.
- **Train toggles in Play:** basic-strategy hint with deviation feedback, and a Hi-Lo
  running and true count display.
- **Rules settings sheet:** decks, S17/H17, 3:2 or 6:5, surrender on/off.
- **Bankroll in units** with reset. No money and no currency symbols.
- **Simulate:** compare two preset strategies (basic strategy with flat bet vs. basic
  strategy with a Hi-Lo bet spread) on the local shoe. Shows edge ± 95% CI for each.
- **Disclaimer** in the footer and About, with a help link.
- Every control works with the keyboard (Tab/Enter/Space) and the layout works on mobile
  (360 px wide).
- A static build that deploys to Netlify.

**Should (if time allows today)**
- Single-key shortcuts (US-11).
- A results chart: an edge comparison bar with error bars. A sample bankroll path is optional.
- A decision-accuracy tally for the session ("14 of 16 matched basic strategy").
- Rules and bankroll saved in `localStorage`.
- Cancel a running simulation, and show the seed it used.

**Could (later)**
- A custom bet ramp editor, deal speed control, sound, a drill/flashcard mode, even money.

**Won't now** (with reason)
| Item | Why not now |
|---|---|
| Accounts, login, cloud save | No personal data in the PoC; adds a backend. |
| Real money, payments, prizes, purchasable chips | Out of scope permanently. This is an educational simulator. |
| Multiplayer, leaderboards, social sharing | Doesn't help anyone learn or test a technique, and leaderboards reward gambling-style play. |
| Other counting systems (KO, Hi-Opt I, Omega II, Zen) | Hi-Lo is enough to prove the concept. |
| Index plays and deviations (Illustrious 18, Fab 4) | Needs Sully's tables plus extra testing. Next iteration. |
| More rule variants (resplit aces, ENHC, DAS off, penetration slider) | The four settings cover the main edge changes. |
| Native apps, PWA install, i18n | The web on Netlify is enough for a first draft. |
| Analytics and tracking | No personal data. Metrics below are measured by the team. |

## Success metrics (first draft; measured by Hawk/Sigma before handing over)
1. **Time to first hand:** a hand can be dealt ≤ 10 s after a cold load on a mid-range
   laptop. No sign-up or modal blocks it.
2. **Correct play:** 100% of the blackjack edge-case tests in Hawk's list pass (soft
   totals, splits, peek, surrender, payouts for 3:2 and 6:5).
3. **Simulation speed:** 100,000 hands per strategy finish in ≤ 30 s on a mid-range
   laptop, and the UI stays responsive while they run.
4. **Simulation validity:** with default rules, the 95% CI for basic strategy flat bet
   contains Sigma's reference house edge for this rule set.
5. **Resilience:** with `deckofcardsapi.com` blocked, a full round can still be played and
   the user is told the app is using a local shoe.
6. **Accessibility:** Lighthouse accessibility ≥ 90 on Play and Simulate, and a full round
   can be played without a mouse.
7. **Responsible framing:** a copy review finds 0 instances of currency symbols, "win
   money", "beat the casino" or "guaranteed". The disclaimer is visible on every screen.

## Disclaimer text (exact copy for the app)
Footer and About:
> Blackjack Strategy Lab is a free educational simulator. No real money is involved.
> Results from simulations don't guarantee results in a real casino, and casinos may
> refuse service to card counters. If gambling stops being fun, [help is available](https://www.ncpgambling.org/).

Link the help text to the National Council on Problem Gambling (ncpgambling.org) and add
"1-800-GAMBLER (US)" on the About page. Short form for the Simulate results panel:
> Simulated results with a 95% confidence interval. The house has the edge under basic
> strategy. No real money is involved.

## Risks and assumptions
- **API availability and rate limits.** Mitigated by the local-shoe fallback. Simulations
  never call the API. We reuse a single `deck_id` and don't retry in loops.
- **A single day is tight.** If something must be cut, cut it in this order: the Should
  items, then the sample bankroll path, then insurance "take" (keep "decline"). Never cut
  the disclaimer or the fallback.
- **Assumption:** the US help resource is fine for a first draft. A regional resource
  depends on the user's target region.
- **Assumption:** the bet ramp for the "Hi-Lo spread" preset is fixed and shown in the UI.
  Sully and Sigma choose its values.
- **Assumption:** split details follow Sully's defaults: split aces get one card each, no
  resplitting aces, resplit up to 4 hands, and 21 after a split is not a blackjack.
