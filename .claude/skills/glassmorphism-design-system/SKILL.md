---
name: glassmorphism-design-system
description: Apple-inspired glassmorphic design system for the blackjack app - glass material levels and their CSS recipe, felt-table backgrounds, system typography, light/dark tokens, contrast rules on translucent surfaces, fallbacks for no backdrop-filter and reduced transparency, and performance limits. Use when designing or implementing visual styles, design tokens, panels, cards or any translucent "frosted glass" UI.
---

# Glassmorphism design system

Starter tokens: [reference/tokens.css](reference/tokens.css) (CSS variables plus
utility classes). Map them into Tailwind's theme (see the `tailwind-shadcn` skill).

## The material
Glass reads as glass only when four things combine:
1. **Translucent fill**: white (light) or near-black (dark) at 8–35% alpha.
2. **Backdrop blur + saturation**: `backdrop-filter: blur(16–40px) saturate(160–180%)`.
3. **Edge light**: 1px inner border at low alpha white, plus a subtle top highlight
   gradient (specular).
4. **Depth**: soft, layered shadows; larger radii (16–28px) for an Apple-like feel.

Levels: `glass-thin` (overlays on content, toasts), `glass-regular` (panels, HUD),
`glass-thick` (sheets, modals, anything with long text).

## Background
Glass needs colour and texture beneath it. Default: deep felt green radial gradient
with subtle noise; cards and chips provide the colour accents. Never put glass on a
flat white or flat black page.

## Typography
`font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Inter",
"Segoe UI", Roboto, sans-serif;` Use the system font stack only; don't bundle Apple
font files. Tabular numbers for totals, bets and counts
(`font-variant-numeric: tabular-nums`).

## Rules
- **Contrast:** body text on glass ≥ 4.5:1 against the *worst-case* background behind
  it; large text and icons ≥ 3:1. When in doubt, use `glass-thick` or add a tint layer.
- **Hierarchy through material, not borders:** thicker glass = more important / closer.
- **Max two stacked blur layers** on screen at once (performance on phones).
- Animate `opacity`/`transform` of glass elements, not `backdrop-filter` values.
- Apple-*inspired* only: no Apple logos, SF Symbols files or trademarked names in the UI.

## Fallbacks (required)

```css
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass { background: var(--glass-fallback); }
}
@media (prefers-reduced-transparency: reduce) {
  .glass { background: var(--glass-fallback); backdrop-filter: none; }
}
@media (prefers-contrast: more) {
  .glass { background: var(--glass-fallback); border-color: var(--text-primary); }
}
```

Always include the `-webkit-backdrop-filter` prefix for Safari.

## Review checklist
```
- [ ] Every surface uses a glass level or a token, no one-off rgba values
- [ ] Text contrast checked on the busiest background area, light and dark
- [ ] Fallbacks present and tested (toggle in DevTools rendering panel)
- [ ] ≤ 2 stacked blur layers; scrolls smoothly on a mid-range phone
```
