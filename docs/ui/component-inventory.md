# Component inventory (first draft)

Owner: Lumen (UI). Updated 2026-12-01.

**Sourcing status:** 21st.dev and reactbits.dev are **not reachable** from the build
environment (`curl -sI` on both returned `403 Forbidden (agent proxy: no rule or network
setting allows this host)`, checked 2026-12-01). For the first draft every component is
built in-house with Motion and our tokens, *inspired by* the named library component.
Rows marked **swap later** should be compared against the real library version once
the sites are reachable (preview, vet, licence) and swapped only if it is better.

No new dependencies beyond the stack approved in ADR 0002 (Tailwind v4, shadcn
conventions, `radix-ui`, `lucide-react`, `clsx`, `tailwind-merge`, `cva`) plus Motion.
Charts are hand-rolled SVG per ADR 0007. Paths follow `docs/architecture/overview.md`
(`src/ui/components/...`).

## Inventory

| Component | Source URL | Licence | Added deps | Changes made / build notes | Used in |
|---|---|---|---|---|---|
| **GlassPanel** | In-house (tokens.css `.glass`) | Project | none | `<div class="glass glass-{level}">`, `level` prop thin/regular/thick, `as` prop for semantic element. No own animation. | All HUD panels, dock, sheet, result cards |
| **GlassButton** | In-house; inspired by 21st.dev glass/"liquid glass" buttons. **Swap later** (compare) | Project | Motion | `motion.button` with `.btn .btn-primary/.btn-secondary`; `whileTap={{ scale: 0.97 }}` (skip when reduced motion); `aria-disabled` + `aria-describedby` reason; optional `shortcut` key-cap; `recommended` prop sets `data-recommended` and appends `<span class="sr-only">, recommended</span>`. | Action dock, Deal, Run, Clear |
| **SegmentedControl** (Play/Simulate, speed) | In-house; inspired by 21st.dev animated tabs / React Bits "Dock" feel. **Swap later** | Project | Motion | `role="tablist"` (mode switch) or radio group (settings). Sliding thumb = `motion.span` with shared `layoutId`, `spring.snappy`. Arrow-key navigation. Glass-thin track. | Top bar, settings |
| **Toggle (switch)** | In-house | Project | Motion | `<button role="switch" aria-checked>`, 32x20 track inside a 44 hit area; thumb x via `spring.snappy`; on = `--brand`. Label always visible. | Hint, Count toggles; settings |
| **AnimatedNumber** | In-house; inspired by React Bits **CountUp** (Text Animations). **Swap later** | Project | Motion | `useMotionValue` + `animate(mv, next, { duration: dur.base, ease: ease.standard })`, render `Math.round` (or 1 decimal for TC) via `useTransform`; `tabular-nums`; reduced motion = set instantly. Visible text updates; the polite live region (not this component) announces. | Bankroll, running/true count, bet spot, sim progress, edge % |
| **PlayingCard** | In-house | Project | Motion | `.card` wrapper; image / back / CSS fallback paths (see `screens.md` section 5); flip = two faces, `rotateY`, `backface-visibility: hidden`, perspective 1000px on parent; reduced motion swaps face with 150ms fade. Deal entry from shoe offset with `spring.soft`, delay `index * dur.dealStagger * speed`. | Dealer and player hands |
| **Hand** | In-house | Project | Motion | `.hand` flex row with overlap; `data-compact` for 3-4 splits; `motion.div layout` with stable `key` per hand so splits slide apart; active ring + lift; total pill + badge slot. | Play |
| **Chip** | In-house (CSS `.chip`) | Project | Motion | `motion.button` with `.chip[data-value]`; hover lift via CSS; on click, a clone flies to bet spot (`spring.snappy`, `layoutId` or absolute translate). `aria-label="Add 25 units"`. | Bet tray |
| **OutcomeBadge** | In-house; inspired by 21st.dev badge/toast entrance. | Project | Motion | `.pill .pill-{win,loss,push,bj}` + icon (check, x, equal, star) + text. `AnimatePresence`: enter scale .8 to 1 + opacity, `spring.snappy`; exit opacity `dur.quick`. No particles/confetti in draft. | Above each hand |
| **CountPanel** | In-house; inspired by React Bits **SpotlightCard** (glow only, no cursor tracking). **Swap later** | Project | Motion | GlassPanel regular + AnimatedNumber x3; hot state = amber inset ring fading in over `dur.base` + `.pill-hot` "Hot" (text label). No looping pulse. | Play |
| **ShoeIndicator** | In-house | Project | none | Glass-thin pill: mini CSS card back, "4.5 decks" text, `.track` with `transform: scaleX(dealtFraction)`, cut-card tick. `aria-label="Shoe: 4.5 decks left, cut card at 75%"`. | Play |
| **Sheet** (settings) | shadcn `sheet` (https://ui.shadcn.com/docs/components/sheet), Radix Dialog underneath | MIT | `radix-ui` (approved, ADR 0002) | Restyle: content gets `glass glass-thick`; overlay `bg-scrim` (no blur); motion via Motion or `tw-animate-css` with token durations. Bottom on mobile, right on desktop; Radix provides focus trap, `Esc` and focus return. If the CLI is unreachable, build in-house to the same spec. | Settings, shortcut help |
| **Tooltip / reason hint** | shadcn `tooltip` (Radix) or in-house | MIT | `radix-ui` (approved) | For disabled actions: reason text in `aria-describedby`, shown on hover/focus/long-press in glass-thick small bubble, `text-footnote`. | Action dock, chips |
| **ProgressBar** | In-house; inspired by React Bits animated progress / 21st.dev progress. **Swap later** | Project | none (CSS transform) | `.track > .fill` with `scaleX`, `role="progressbar"` + `aria-valuenow`; numeric label beside it. | Simulate run, shoe |
| **ResultCard** | In-house; inspired by React Bits **SpotlightCard** / 21st.dev glass stat cards. **Swap later** | Project | Motion | Glass-thick panel; AnimatedNumber for edge; staggered entrance (y 8 + fade, 60ms stagger, `dur.base`). | Simulate |
| **AnimatedList** (results rows) | In-house; inspired by React Bits **AnimatedList**. **Swap later** | Project | Motion | `AnimatePresence` + `layout`, fade/slide 8px, stagger 40ms; reduced motion = no stagger. Optional for draft. | Simulate (history of runs) |
| **Charts** (edge + CI, stacked outcome bar, bankroll lines) | In-house SVG per ADR 0007 (`src/ui/components/charts/`) | Project | none | Theme all marks from tokens (`--series-a/b`, `--chart-grid`, `--chart-axis`, win/loss/push solids); render inside glass-thick; "Show as table" alternative. | Simulate |
| **Felt background** | In-house (`.felt`, SVG noise data URI). Inspired by React Bits backgrounds (e.g. Aurora); **do not** use WebGL backgrounds in draft | Project | none | Static; no animation (performance and focus on the cards). | App root |
| **Icons** | Lucide (https://lucide.dev) | ISC | `lucide-react` (approved, ADR 0002) | Used: settings, check, x, equal, star, help-circle. 16-20px, `currentColor`. | Top bar, badges |

## Vetting notes for in-house components

- Accessibility: every interactive component is a native `<button>`/`<input>` or has the
  correct ARIA role; meaning is never colour-only; focus ring is global.
- Reduced motion: whole app inside `<MotionConfig reducedMotion="user">`; components above
  also check `useReducedMotion()` where they move things (deal, flip, chip fly).
- Performance: only `transform`/`opacity` animate; no animated blur; < 20 concurrent
  animations (a 4-hand split deal is the peak).

## To do when the sites are reachable

1. Preview CountUp, SpotlightCard, AnimatedList, Dock on reactbits.dev; vet TS + Tailwind
   variants (licence, deps, reduced motion).
2. Search 21st.dev for glass button, segmented control, sheet; check author licence.
3. Swap only where better than in-house; record the URL and licence in the table above.
