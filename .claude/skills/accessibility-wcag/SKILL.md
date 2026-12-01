---
name: accessibility-wcag
description: WCAG 2.2 AA accessibility for the blackjack app - contrast on glass surfaces, keyboard play and shortcuts, focus management, screen-reader announcements of cards and outcomes, touch targets, reduced motion and transparency, and automated axe checks. Use when designing, building, testing or reviewing anything for accessibility.
---

# Accessibility (WCAG 2.2 AA)

## Must-haves for this app

**Perceivable**
- Text contrast ≥ 4.5:1 (≥ 3:1 for large text, icons, focus rings), checked on the
  busiest area behind glass in light and dark mode.
- Cards have text alternatives: `alt="10 of spades"` (from `value` + `suit`).
- Never meaning by colour alone: win/loss/push badges have text or icon + label;
  count "hot" state has a label.

**Operable**
- Everything playable by keyboard. Shortcuts: `H` hit, `S` stand, `D` double,
  `P` split, `R` surrender, `I` insurance, `Space`/`Enter` deal. Shortcuts must not
  fire while typing in an input, and must be listed in a help panel.
- Visible focus on every control (≥ 2px, ≥ 3:1 contrast).
- Touch targets ≥ 44×44 px for game actions (WCAG minimum is 24×24).
- Animations: honour `prefers-reduced-motion`; no flashing > 3 times/second.
- Modals/sheets trap focus and return it on close; `Esc` closes.

**Understandable**
- Disabled actions explain why (tooltip/`aria-describedby`): "Double is only allowed
  on your first two cards".
- Consistent placement of actions across rounds.

**Robust**
- Use semantic elements and correct roles (buttons are `<button>`).
- One `aria-live="polite"` region announces game events, e.g. "You have 16.
  Dealer shows 10." / "Dealer busts. You win 2 units." Keep it concise; don't
  announce every animation frame.

## Testing
- Automated: `@axe-core/playwright` on each main screen in both themes; zero serious
  or critical violations.
- Manual: play a full round keyboard-only; a round with VoiceOver or NVDA; check with
  reduced motion, reduced transparency and 200% zoom.
