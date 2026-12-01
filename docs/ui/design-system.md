# Design system: Blackjack Strategy Lab (first draft)

Owner: Lumen (UI). Status: **draft v0.1**, 2026-12-01. Behaviour and timing budgets are
Juniper's (`docs/ux/`, not yet written); where this doc names a duration it is a default
Juniper can override.

**Source of truth for values:** `src/styles/tokens.css` (CSS variables + classes) and
`src/styles/theme.css` (Tailwind v4 `@theme inline` mapping). This doc explains them; if
the two ever disagree, the CSS wins and this doc gets fixed.

Import order in the app's global stylesheet (`src/ui/styles/globals.css` per
`docs/architecture/overview.md`; paths relative to it):

```css
@import "tailwindcss";
@import "../../styles/tokens.css";
@import "../../styles/theme.css";
```

`theme.css` replaces `docs/ui/tailwind-tokens.md` for this project (Tailwind v4 is
CSS-first, so the theme is real CSS, not a doc to paste).

## 1. Concept

Frosted smoked glass over deep felt. The table is a physical object: the felt stays
green in both appearances; only the glass and chrome change. Light comes from above:
every panel has a 1px top edge light and a sheen that fades out by 42% of its height.
Colour comes from cards and chips; the chrome itself stays near-neutral so outcomes
and the hint read instantly.

## 2. Appearance

| | Decision |
|---|---|
| Default | **Dark** (`:root`). No attribute needed. |
| Light | Optional for draft: `<html data-theme="light">`. Felt gets lighter, glass becomes white frost, text dark. |
| System | Kit resolves "System" in JS (`matchMedia('(prefers-color-scheme: light)')`) and sets `data-theme`. |
| Tailwind | Dark utilities are the default; `light:` custom variant for the rare override. |

## 3. Glass levels

Dark glass is a **smoked green-black tint**, not white frost. White frost at 14% (the
starter value) lets bright cards behind a panel drop white text below AA; the tint keeps
it ≥ 10:1 over any felt.

| Level | Dark fill | Light fill | Blur (desktop / phone) | Radius | Used for |
|---|---|---|---|---|---|
| `glass glass-thin` | `rgba(14,30,24,.40)` | `rgba(250,252,251,.55)` | 16 / 16px | 18 | Hand-total pills, shoe indicator, top segmented switch (Play/Simulate), toasts over felt |
| `glass glass-regular` | `rgba(12,26,21,.55)` | `rgba(250,252,251,.70)` | 24 / 20px | 18 | HUD panels: bankroll, count, bet tray, action dock; Simulate config form |
| `glass glass-thick` | `rgba(10,22,18,.78)` | `rgba(250,252,251,.84)` | 40 / 32px | 28 | Settings sheet, shortcut help, Simulate results cards and charts, anything with long text or that can overlay cards |
| fallback | `rgba(14,26,21,.96)` | `rgba(245,247,246,.97)` | none | same | No `backdrop-filter`, reduced transparency, increased contrast |

Recipe (all levels): fill + `backdrop-filter: blur() saturate(170%)` (with `-webkit-`),
1px border `--glass-border`, top sheen gradient as `background-image`, inset top edge
light + layered `--shadow-glass`. The sheen is a background layer (not a `::before`), so
it never paints over text.

Rules:
- Hierarchy through material: thicker = closer / more important. No extra borders for hierarchy.
- **Max two stacked blur layers.** Controls inside a glass panel use `.surface-inset` or
  `.btn-secondary` (tint only, no blur). The sheet's scrim is a flat `--scrim`, not blurred.
- **Placement rule:** `glass-thin`/`glass-regular` never overlap the card zones (they sit
  over felt only). Anything that can cover cards (sheet, toast over hands) is `glass-thick`.
- Never animate `backdrop-filter`; fade/translate the panel instead.

## 4. Colour roles

All values verified for WCAG AA with alpha compositing over the worst-case backdrop
(brightest felt, and for `glass-thick` also a white card). Numbers are contrast ratios.

### Text
| Token | Dark | Light | Min ratio on its surfaces |
|---|---|---|---|
| `--text-primary` | white 96% | `#111316` | dark: 11.9 on regular; light: 11.8 on regular |
| `--text-secondary` | white 74% | `#111316` 72% | 7.7 / 5.9 |
| `--text-disabled` | white 40% | `#111316` 40% | ~3.2 (decorative; disabled controls also change border style and carry an explanation) |
| Text directly on felt | white only, on `--felt-1` or darker | white | 5.3 (light felt) to 11+ |

### Brand and semantic
Two variants per colour: **solid** (a fill carrying `--text-on-solid` `#111316` or
white) and **fg** (coloured text/icon on glass).

| Role | Solid fill (text on it) | fg dark | fg light | Notes |
|---|---|---|---|---|
| Brand / accent | `#0066d6` (white 5.4); hover `#0071e3` (4.7); pressed `#0058b8` | `#64b5ff` | `#0058b8` | Primary buttons, selected states, hint outline, series A |
| Win | `#30d158` (dark text 9.2) | `#30d158` | `#116329` | Badge: check icon + "Win +N" |
| Loss | `#ff453a` (dark text 5.5) | `#ff6961` | `#b3261e` | Badge: cross icon + "Lose -N"; also "Bust" |
| Push | `#ffd60a` (dark text 13.2) | `#ffd60a` | `#7a5600` | Badge: equals icon + "Push" |
| Blackjack | `#ffd60a` | - | - | Star icon + "Blackjack +1.5N" |
| Count hot | `#ff9f0a` | used as ring | ring | Count pill gets an amber ring + "Hot" label at TC >= +2 |
| Count cold | `#64d2ff` | ring | ring | Optional, "Cold" label at TC <= -2 |
| Series A / B | - | `#64b5ff` / `#d08cff` | `#0058b8` / `#7b2fb3` | Charts only; never win/loss colours for strategies |

Rule: **coloured text only on `glass-regular`, `glass-thick` or fallback.** In light mode
coloured text only on `glass-thick` (regular gives 4.1-4.7, too close). Everywhere else
use the solid pill. Meaning is never colour-only: every badge has an icon and a word.

## 5. Typography

System stack only (`--font-system`): `-apple-system, BlinkMacSystemFont, "SF Pro Text",
system-ui, "Inter", "Segoe UI", Roboto, ...`. No bundled font files. All numbers
(bankroll, bets, totals, counts, edge %) use `.num` / Tailwind `tabular-nums`.

| Token (Tailwind) | Size / line | Weight | Use |
|---|---|---|---|
| `text-caption` | 12/16 | 500 | Chart ticks only |
| `text-footnote` | 13/18 | 400-600 | Disclaimer, field labels, `.label-caps` HUD labels (600, +0.06em, uppercase) |
| `text-subhead` | 15/20 | 400-500 | Secondary values (true count, decks left), helper text |
| `text-body` | 17/22 | 400 / 600 buttons | Default, buttons |
| `text-title3` | 20/24 | 600 | Panel titles, hand totals (mobile) |
| `text-title2` | 22/28 | 600 | Hand totals (desktop), running count |
| `text-title1` | 28/34 | 700, -0.02em | Bankroll, section headings |
| `text-display` | 40/44 | 700, -0.02em | Edge % on result cards |

## 6. Shape, depth, spacing

- Radii: `--r-xs` 6 (tracks), `--r-sm` 12 (buttons, inputs), `--r-md` 18 (HUD panels),
  `--r-lg` 28 (sheets, thick panels), pill 999. Tailwind: `rounded-glass-sm|md|lg`.
- Shadows: `--shadow-glass` (panels), `--shadow-glass-sm` (thin glass, pills, buttons),
  `--shadow-card` / `--shadow-card-lift` (playing cards), `--shadow-chip`.
- Spacing: 4px grid, identical to Tailwind's default spacing (`p-4` = 16px). Panel padding
  16 (mobile) / 20 (desktop); gap between HUD panels 12 / 16; screen gutter 16 / 32.
- Touch targets: `--tap-min` 44px for every game control.

## 7. Cards

Deck of Cards API PNGs are 226 x 314 (ratio `226 / 314`). Card width is a token that
changes per breakpoint; height follows the aspect ratio.

| Breakpoint | `--card-w` | Height | `--card-w-compact` (3-4 split hands) | Overlap |
|---|---|---|---|---|
| < 640px (390 reference) | 64px | 89px | 48px (67px tall) | each card shows 38% (`--card-overlap` = -0.62 x width) |
| 640-1023px | 88px | 122px | 72px | same |
| >= 1024px | 104px | 145px | 88px | same |

- Radius `7.5%` of width; `--shadow-card`; selected/active hand cards lift `--lift-y` (-6px).
- Image `alt`: "10 of spades" (from `value` + `suit`); hole card alt "Face-down card".
- Fallback face (`.card-fallback`): off-white `#fbfbf8`, 1px hairline, rank + suit in the
  top-left and rotated bottom-right corners (20% of width, bold), big centre pip (50% of
  width). Red suits `#c62828` (5.6:1 on the face), black `#111316`. Fallback back
  (`.card-back-fallback`): navy gradient with a white crosshatch and white border.
  Full spec in `screens.md`.

## 8. Chips

Classic casino palette, drawn in CSS (`.chip[data-value]`), each a 44px+ `<button>`.

| Value | Body | Edge inserts | Label |
|---|---|---|---|
| 1 | `#eeeeea` | blue `#2a5dab` | `#111316` (16.6:1) |
| 5 | `#c62828` | white | white (5.6:1) |
| 25 | `#1e7d45` | white | white (5.2:1) |
| 100 | `#1c1c1e` | gold `#e0b84b` | white (17:1) |

Anatomy: solid body, 8 edge inserts on the outer 20% (`repeating-conic-gradient`), a
dashed inner printed ring at 18% inset, centred bold tabular label (28% of size), drop
shadow. The white edge inserts give the green 25 chip a clear outline on green felt.
Size `--chip-size` 56 / 60 / 64px. Hover lifts 6px; press scales 0.97; disabled (cannot
afford) 40% opacity plus an explanation from Juniper's copy. Accessible name:
"Add 25 units".

## 9. Buttons

| Style | Look | Use |
|---|---|---|
| `.btn.btn-primary` | Solid `--brand`, white 600 text, small shadow; hover lighter, pressed darker | Deal, Run simulation, Save settings. One per view. |
| `.btn.btn-secondary` | Tint `--glass-tint-hover`, 1px `--glass-border-strong`, primary text; no own blur | Hit, Stand, Double, Split, Surrender, Clear bet, Cancel |
| `[data-recommended="true"]` | Adds 2px brand-fg outline (border + inset) | Strategy hint's recommended action; paired with a visually-hidden "recommended" and a small "Hint" dot/label |
| Disabled (`:disabled` or `aria-disabled="true"`) | Transparent fill, **dashed** border, 40% text | Unavailable actions. Prefer `aria-disabled` so the button stays focusable and can expose its reason via `aria-describedby`. |

All buttons: min 44 x 44, `--r-sm`, 17px semibold, press scale 0.97 (off under reduced
motion). Icons optional, always with a text label in the action dock.

## 10. Focus ring

Two-tone, so it is >= 3:1 against any backdrop: 2px outline `--focus-ring` with 2px
offset, and the offset gap filled with `--focus-ring-inner` via box-shadow.
Dark: `#7cc4ff` + `#04140d` (7.7 on felt-2, 9.6 between the tones).
Light: `#0058b8` + white. `prefers-contrast: more` widens it to 3px. Applied globally to
all focusable elements with `:focus-visible`.

## 11. Motion tokens

CSS: `--dur-instant` 100ms, `--dur-quick` 180ms, `--dur-base` 280ms, `--dur-slow` 420ms,
`--dur-deal-stagger` 100ms, `--ease-standard` `cubic-bezier(.2,0,0,1)`,
`--ease-emphasized` `cubic-bezier(.3,0,0,1.2)`, `--ease-exit` `cubic-bezier(.4,0,1,1)`,
`--lift-y` -6px, `--press-scale` .97.

Mirror for Motion (in `src/ui/motion/` per `docs/architecture/overview.md`):

```ts
export const dur = { instant: 0.1, quick: 0.18, base: 0.28, slow: 0.42, dealStagger: 0.1 };
export const ease = { standard: [0.2, 0, 0, 1], emphasized: [0.3, 0, 0, 1.2], exit: [0.4, 0, 1, 1] } as const;
export const spring = {
  snappy: { type: "spring", stiffness: 500, damping: 35 }, // chips, buttons, badges
  soft:   { type: "spring", stiffness: 260, damping: 26 }, // card deal, split layout
} as const;
```

| Moment | Default treatment (Juniper may change timing) |
|---|---|
| Deal | Card flies from shoe position, `spring.soft`, rotate -8deg to 0, stagger 100ms x speed |
| Hole-card flip | rotateY 0 to 180, `dur.slow`, `ease.standard`, perspective 1000px |
| Chip to bet | `spring.snappy`, translate to bet spot |
| Outcome badge | Scale .8 to 1 + fade, `spring.snappy`; exit fade `dur.quick` |
| Bankroll / count change | Number tick over `dur.base` (CountUp-style) |
| Count hot | Ring fades in over `dur.base`, no pulse loop |
| Sheet | Slide up 24px + fade, `dur.base`, `ease.standard`; scrim fades `dur.quick` |
| Panel hover (desktop) | Tint change only, `dur.quick` |

Reduced motion (`prefers-reduced-motion` and `<MotionConfig reducedMotion="user">`): no
travel, no flip (swap the image), no lift/press scale; fades <= 150ms. Tokens already
shrink in CSS. Game speed multiplies durations (Normal 1, Fast .5, Instant 0).

## 12. Accessibility fallbacks (all in `tokens.css`)

| Condition | Effect |
|---|---|
| No `backdrop-filter` | Glass uses the opaque `--glass-fallback` fill |
| `prefers-reduced-transparency: reduce` | Fallback fill, no blur, no sheen, felt noise hidden, scrim 80% |
| `prefers-contrast: more` | Fallback fill, no blur; borders and secondary text become `--text-primary`; disabled text secondary; 3px focus ring |
| `forced-colors: active` | System colours, `CanvasText` borders on glass, buttons, pills, chips, fallback card; recommended action uses `Highlight` outline |
| `prefers-reduced-motion: reduce` | Short durations, zero lift/scale/stagger |
| Phones (< 640px) | Blur reduced to 20 / 32px for performance |

## 13. Third-party components (shadcn / 21st.dev)

`tokens.css` defines the shadcn variable names (`--background`, `--primary`, `--accent`,
`--ring`, `--radius`, ...) mapped to our tokens, and `theme.css` contains shadcn's colour
mapping. **When Kit runs `shadcn init`, delete the `:root`/`.dark` variable blocks and the
`@theme inline` block it writes**; imported components then pick up our look without edits.
Note shadcn's names: `accent` = subtle hover tint (our brand blue is `brand`), `card` =
surface (playing cards use `.card`).

## Review checklist

- [ ] Every surface uses a glass level or a token, no one-off rgba values
- [ ] Text contrast checked on the busiest area, light and dark
- [ ] Fallbacks toggled in DevTools (reduced transparency, contrast, no backdrop-filter, forced colours)
- [ ] <= 2 stacked blur layers; smooth scroll on a mid-range phone
