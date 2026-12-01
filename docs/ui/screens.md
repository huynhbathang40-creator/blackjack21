# Screens: visual spec (first draft)

Owner: Lumen (UI). Tokens and classes: `src/styles/tokens.css`, `src/styles/theme.css`,
rationale in `docs/ui/design-system.md`. States, copy and behaviour come from Juniper
(`docs/ux/`, pending); this file fixes placement, material and size only.

Reference viewports: **mobile 390 x 844** (gutter 16px, content 358px) and **desktop
1440 x 900** (content max-width 1200px, gutter 32px). Tablet (640-1023) uses the mobile
structure with desktop card sizes.

Whole app sits on `.felt` (radial felt gradient + noise). Safe-area insets
(`env(safe-area-inset-*)`) pad the top bar and the bottom dock.

---

## 0. App shell (both modes)

```
+--------------------------------------------------+
| Strategy Lab     [ Play | Simulate ]       (gear)|  top bar, 56px, no glass on the bar itself
+--------------------------------------------------+
|                    screen                        |
+--------------------------------------------------+
| Free training simulator. No real money.  More... |  footer disclaimer
+--------------------------------------------------+
```

- Title: `text-subhead` 600, `--text-primary`, directly on felt (white on felt passes AA).
- Mode switch: segmented control in `glass glass-thin`, `rounded-full`, height 44,
  segments 44 high x 96 wide; selected segment = solid `--glass-tint-pressed` thumb with
  `--shadow-glass-sm` (thumb slides with `layoutId`, `spring.snappy`). Mobile: centred under
  the title row if it does not fit (it fits at 390: title 120 + switch 192 + gear 44).
- Settings: 44x44 icon button, `.btn-secondary`, gear icon (Lucide `settings`) + `aria-label`.
- Footer: `text-footnote`, `--text-secondary`, on felt, centred, 16px padding. Wording
  from Morgan / compliance skill, not Lumen. On Play mobile it sits under the dock as a
  single line; full text in the settings sheet.

---

## 1. Play: mobile (390)

```
 top bar                                             56
+------------------------+ +-----------------------+
| BANKROLL               | | HI-LO        [Hot]    |    HUD row, 2 x glass-regular
| 1,000 u                | | RC +5  TC +2.1  3.5dk |    each ~171 x 76
+------------------------+ +-----------------------+
            [Hint o]  [Count o]          (shoe pill)    toggles + shoe, glass-thin, 36 tall
                     DEALER
              [card][card]                               dealer cards, 64 x 89
                 ( 17 )                                  total pill, glass-thin
      BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON SOFT 17   printed felt text
             [ Win +2 ]                                  outcome badge above hand
         [card][card][card]                              player hand(s)
               ( 19 )
+--------------------------------------------------+
|  [   Hit   ]   [  Stand  ]                       |    action dock, glass-regular,
|  [ Double ] [  Split  ] [ Surrender ]            |    r-lg top corners
+--------------------------------------------------+
   Free training simulator. No real money.
```

| Element | Material | Size and spacing |
|---|---|---|
| Bankroll panel | `glass glass-regular`, `--r-md`, padding 12/16 | `.label-caps` "Bankroll"; value `text-title1` tabular, "u" suffix `text-subhead` secondary. Delta flash (+2 / -1) as `win-fg`/`loss-fg` `text-subhead` next to value for 1.2s. |
| Count panel (when Count on) | `glass glass-regular` | "Hi-Lo" label; running count `text-title2`; "TC +2.1" and "3.5 decks" `text-subhead` secondary. Hot: 2px `--count-hot` ring (`box-shadow: inset 0 0 0 2px`) + `.pill.pill-hot` "Hot" top-right. When Count off, bankroll spans full width. |
| Hint / Count toggles | `glass glass-thin` pills, 44 tall (36 visual + hit-area padding) | Switch track 32x20 inside; on = `--brand` track, white thumb; label `text-footnote` 600. |
| Shoe indicator | `glass glass-thin` pill, right-aligned on toggle row | Mini CSS card-back glyph 12x17 + "4.5 decks" `text-footnote` tabular + 48px `.track` showing dealt fraction, 2px `--push-solid` cut-card tick. Reshuffle: label swaps to "Shuffling" (Juniper's animation). |
| Dealer zone | none (felt) | `.label-caps` "Dealer" in `--text-secondary`, 8px above cards. Cards `.hand`, centred. Total pill 8px below. |
| Hand-total pill | `glass glass-thin`, `rounded-full`, height 28, padding 0 12 | `text-subhead` 600 tabular: "17", soft shown as "7 / 17", bust "Bust 24" uses `.pill.pill-loss` instead. |
| Felt print | none | `.label-caps` `--text-secondary`, centred, max 2 lines, 24px vertical margin. Decorative restatement of rules from settings. |
| Player zone | none (felt) | 1 hand: 64px cards. 2 hands: side by side, 64px, gap 16 (5-card hand is 160 wide; two fit in 358). 3-4 hands: `data-compact="true"` (48px cards), 2 x 2 grid, gap 12 x 16. |
| Active hand | ring only, no blur | Hand wrapper padding 8, `--r-md`, 2px `--brand-fg` ring (`box-shadow: 0 0 0 2px`), cards lifted `--lift-y`. Text label "Hand 2 of 3" `text-footnote` above hand for screen readers and sighted users (only when > 1 hand). |
| Outcome badge | `.pill` + `.pill-win/-loss/-push/-bj` | Centred 8px above the hand's cards (never covers the rank index). Icon 14px + word + amount: "Win +2", "Lose -1", "Push", "Blackjack +1.5", "Bust", "Surrendered -0.5". |
| Action dock | `glass glass-regular`, `--r-lg` (top corners only on mobile), padding 12, fixed to bottom with safe-area | Row 1: Hit, Stand, 2 equal columns, height 52. Row 2: Double, Split, Surrender, 3 equal columns, height 48. Gap 8. All `.btn-secondary`; hint target adds `data-recommended`. Hint caption above row 1 when Hint on: "Hint: Double" `text-footnote` `--brand-fg`. Unavailable actions stay in place (consistent positions) as `aria-disabled`. |
| Bet tray (betting phase, same dock slot) | `glass glass-regular`, same frame as action dock | Row 1: bet spot (circle 56, `.surface-inset`, dashed border, current bet `text-title3` tabular) + "Clear" `.btn-secondary`. Row 2: chips 1/5/25/100 at 56px, gap 12, centred (260px). Row 3: Deal `.btn-primary`, full width, height 52. |

Blur budget: HUD panels, toggles, shoe pill, dock are siblings over felt (1 layer each).
Opening the settings sheet adds the second layer. Nothing else stacks.

## 2. Play: desktop (>= 1024)

```
+------------------------------------------------------------------------------+
| Strategy Lab               [ Play | Simulate ]                         (gear) |
| +--------------+                                         +----------------+  |
| | BANKROLL     |               DEALER                    | HI-LO   [Hot]  |  |
| | 1,000 u      |          [card][card][card]             | RC +5  TC +2.1 |  |
| +--------------+               ( 18 )                    | Decks 3.5      |  |
| [Hint o] [Count o]                                       | (shoe ======|) |  |
|                    BLACKJACK PAYS 3 TO 2 ...             +----------------+  |
|                                                                              |
|        [Win +2]           [Lose -1]                                          |
|     [c][c][c]           [c][c]   <- active ring                              |
|       ( 19 )             ( 12 )                                              |
|               +--------------------------------------------+                 |
|               | Hint: Stand                                 |                 |
|               | [Hit] [Stand] [Double] [Split] [Surrender]  |                 |
|               +--------------------------------------------+                 |
|                   Free training simulator. No real money.                    |
+------------------------------------------------------------------------------+
```

- Table area: full content width (1136 at 1200 max). Card zones are centred and capped
  at 960px so corner HUD panels (width 240) never overlap cards.
- Bankroll panel top-left, count + shoe panel top-right: `glass glass-regular`, padding 20,
  `--r-md`. Toggles under the bankroll panel. Shoe indicator lives inside the count panel
  (or alone in `glass-thin` when Count is off), track width 160.
- Cards 104px. 1-2 hands at full size, gap 48. 3-4 hands in one row at
  `data-compact` 88px, gap 24 (a 5-card compact hand is 222 wide; 4 x 222 + 3 x 24 = 960,
  exactly the cap). Hands with 6+ cards may exceed this; below 1100px viewport width use
  the mobile 2 x 2 grid for 3-4 hands.
- Action dock: centred, auto width (~620), one row of 5 buttons, each min 104 wide,
  height 52, `glass glass-regular`, `--r-lg` all corners, 24px above footer. Keyboard
  shortcut letter shown as a small `text-caption` key cap right of each label
  (H, S, D, P, R), `--text-secondary`.
- Bet tray in the same frame: bet spot + chips (64px, gap 16) + Clear + Deal (primary) in one row.
- Vertical rhythm: dealer cards start 96px below the top bar; player cards sit ~56% down the viewport.

## 3. Settings sheet

- Mobile: bottom sheet, `glass glass-thick`, `--r-lg` top corners, max-height 85dvh,
  grab handle 36x5 `--glass-border-strong` pill centred 8px from top, internal scroll.
- Desktop: right-side sheet 400px wide, full height minus 16px inset, `--r-lg`.
- Flat `--scrim` behind (no blur). Header `text-title3` + close button (44, `.btn-secondary`).
- Groups (rules, table speed, appearance, shortcuts, disclaimer) separated by 24px and a
  `.label-caps` heading; rows 52 tall with `--glass-border` 1px dividers.
- Form controls: `.surface-inset` fields, `--r-sm`, height 44, focus ring global.

## 4. Simulate

### Mobile (single column, gap 16)
1. **Config panel** `glass glass-regular`, padding 16:
   - Two strategy blocks stacked, each `.surface-inset` with a 4px left stripe in
     `--series-a` / `--series-b` and a label "Strategy A" / "Strategy B" (stripe is not the
     only cue: the label is). Fields: strategy select, counting system, bet spread.
   - Shared: rules summary (link opens settings), hands (select: 100k / 1M / 10M), seed.
   - Run: `.btn-primary` full width 52. While running it becomes Cancel (`.btn-secondary`)
     and a progress block appears: `.track` (height 6) + "412,000 / 1,000,000 hands" tabular
     `text-footnote` + percentage. `aria-live` handled by Kit/Juniper.
2. **Result cards** (2, stacked) `glass glass-thick`, `--r-lg`, padding 20:
   - Series dot + strategy name `text-subhead` 600.
   - Edge `text-display` tabular, `--text-primary` (sign included: "-0.52%"); below it
     "± 0.04% (95% CI)" `text-subhead` secondary; "1,000,000 hands" `text-footnote`.
   - Verdict line `text-footnote`: "House edge" / "Player edge", plain words, no colour-only meaning.
3. **Edge comparison** `glass glass-thick`: horizontal bar per strategy with CI whiskers,
   zero line `--chart-zero` 1.5px, bars in series colours, direct labels.
4. **Outcome rates** `glass glass-thick`: one 100% stacked bar per strategy (height 20,
   `--r-xs`), segments win / push / loss in solid colours with 2px gaps; labels
   "Win 42.4%  Push 8.5%  Lose 49.1%" below each bar in `text-footnote` (text, not colour).
5. **Bankroll chart** `glass glass-thick`, height 220 mobile / 320 desktop: mean path per
   strategy 2px solid series colour, up to 20 sample paths 1px at 25% opacity, grid
   `--chart-grid`, axis labels `text-caption` `--chart-axis`, y axis "units", x "hands".
   Direct end-of-line labels. "Show as table" toggle under each chart.
6. Caption under each chart in plain language (wording: Sigma/Morgan).

### Desktop
Two columns: config 380px sticky left (top 88), results right (flex), gap 24. Result
cards side by side (2 columns), then edge comparison and outcome rates side by side,
bankroll chart full width. Empty state before the first run: one `glass glass-thick`
panel with a short explanation (Juniper's copy) and a dimmed chart placeholder skeleton.

---

## 5. Playing card rendering

Markup is one component (`PlayingCard`) with three render paths:

1. **Image** (default): `<img src={card.image} alt="10 of spades" width=226 height=314
   decoding="async" draggable=false>` inside `.card`. Always use the `image` URL from
   the card object (the ace of diamonds file is `aceDiamonds.png`, not `AD.png`); the
   local offline shoe must build URLs with the same exception.
2. **Back**: `https://deckofcardsapi.com/static/img/back.png`, `alt="Face-down card"`.
   On error: `.card-back-fallback` (navy gradient `#12345e` to `#0b2342`, white
   crosshatch, white border 5% of width).
3. **Fallback face** (image `onError`, or no network): `.card-fallback`

```
+--------------+   size: --card-w x (aspect 226/314), radius 7.5% of width
| 10           |   face #fbfbf8, 1px hairline rgba(17,19,22,.18), --shadow-card
| ♠            |   corner: rank over suit, 20% of width, bold, line-height 1,
|              |           top 6% / left 8%
|      ♠       |   centre pip: suit at 50% of width
|              |   bottom-right corner: same, rotated 180deg
|           ♠  |   colour: hearts/diamonds #c62828 (5.6:1), clubs/spades #111316
|           01 |   ranks: A 2-10 J Q K ("10" kerned -0.04em)
+--------------+   role="img" aria-label="10 of spades"; inner glyphs aria-hidden
```

Suit glyphs: U+2660 spade, U+2665 heart, U+2666 diamond, U+2663 club, with
`font-variant-emoji: text` and the text presentation selector U+FE0E appended so iOS
does not render emoji. Use the fallback after the first `error` event; do not retry the
image in the same round.

Loading: reserve the box (aspect-ratio), show `.card-back-fallback` until `load` so
nothing jumps; preload the 52 faces + back once at startup (Kit decides how).

## 6. Visual QA matrix (for Hawk / Lumen on deploy previews)

Screenshots at 390 x 844 and 1440 x 900, dark and light, for: Play betting, Play with
4 split hands + count hot + hint on, Play round over (all badge types), settings sheet
open, Simulate empty, running, results. Plus one pass each with reduced transparency,
increased contrast and forced colours.
