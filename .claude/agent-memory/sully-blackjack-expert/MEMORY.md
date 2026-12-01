# Sully memory

## Rule set chosen (Ace decided for the user, 2026-12-01; user may change in settings)
- Defaults: 6D, S17, double any 2, DAS, max 4 hands, no RSA, split aces one card, 3:2, late surrender, peek, insurance offered (BS declines), reshuffle between rounds at 75% penetration.
- Configurable in the draft: decks 1-8, S17/H17, 3:2/6:5, surrender on/off, DAS on/off.

## Counting
- Draft: Hi-Lo only. Spread TC<=1:1, 2:2, 3:4, 4:6, >=5:8 units. TC = RC/(remaining/52), floor, divisor clamped at 0.5 deck.
- I18/Fab4 are out of scope for the draft (Morgan).

## Corrections and findings
- Skill reference chart multideck-s17-das.json: all cells correct, BUT its surrender table "16" catches 8,8 (surrender is looked up first). Added surrender key "8,8" (no surrender under S17) in docs/blackjack/strategy/basic-multideck-s17-das.json. The skill reference file itself was not edited.
- The web was blocked (wizardofodds.com unresolvable) on 2026-12-01: the chart was checked from knowledge. Re-verify when the network is allowed.

## Files I own
- docs/blackjack/{rules-spec.md, edge-cases.md, expected-results.md, strategy/basic-multideck-s17-das.json, strategy/h17-adjustments.json, counting/hi-lo.json}
