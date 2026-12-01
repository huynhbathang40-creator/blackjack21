# Morgan memory

## Business goals (from user via Ace, 2026-12-01)
- First-draft PoC of Blackjack Strategy Lab, built in one day, pushed to main; user deploys to Netlify manually.
- Audience: people learning and testing blackjack techniques. Free, no sign-up, no real money.

## Scope decisions (first draft)
- Default rules: 6D, S17, DA2, DAS, 3:2, late surrender, peek, reshuffle at 75%. Settings: decks, S17/H17, 3:2/6:5, surrender.
- Hi-Lo only. Play (with Hint + Count toggles) + Simulate (Basic flat vs Basic + Hi-Lo spread, edge ± 95% CI).
- Must also covers: insurance take/decline, bankroll 1,000 units + reset, API fallback to local shoe, Tab-operable, disclaimer.
- Should: single-key shortcuts, results chart, accuracy tally, localStorage, sim cancel/seed.
- Won't now: accounts, money, multiplayer, leaderboards, other count systems, I18/Fab4, extra rule variants, native/PWA, analytics.
- Help resource: US NCPG / 1-800-GAMBLER (region not confirmed by user).
- Docs: docs/product/brief.md, docs/product/user-stories.md (US-01..US-12).
