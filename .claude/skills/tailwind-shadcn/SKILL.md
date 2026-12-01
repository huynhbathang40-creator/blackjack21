---
name: tailwind-shadcn
description: Tailwind CSS and shadcn/ui conventions for the blackjack app - project setup so 21st.dev and React Bits components install cleanly, mapping glass design tokens into the Tailwind theme, the cn() helper, adding components with the shadcn CLI and adapting imported components to project tokens. Use when setting up styling, adding or restyling components, or editing the Tailwind theme.
---

# Tailwind + shadcn conventions

## Setup (once, by Kit, per Atlas's ADR)
1. Vite + React + TS project with Tailwind CSS (use the current official Tailwind
   install guide for Vite).
2. `npx shadcn@latest init`: creates `components.json`, `src/lib/utils.ts` (`cn()`),
   and CSS variables. Use the `@/` path alias.
3. Import the glass tokens (from the `glassmorphism-design-system` skill's
   `reference/tokens.css`) into the global stylesheet.

## Tokens → Tailwind theme
Expose CSS variables as theme values so classes stay semantic. Example (Tailwind v4
`@theme` in CSS):

```css
@theme {
  --color-accent: var(--accent);
  --color-win: var(--win);
  --color-loss: var(--loss);
  --radius-glass: var(--radius-md);
  --font-sans: var(--font-sans);
}
```

Then build glass utilities with `@utility glass { ... }` or keep the `.glass` classes
from `tokens.css`. If the project uses Tailwind v3, put the same mapping in
`tailwind.config.ts` under `theme.extend`.

## Adding components
```bash
npx shadcn@latest add button dialog sheet tooltip
npx shadcn@latest add "https://21st.dev/r/<author>/<component>"
```
Components land in `src/components/ui/`. Third-party components go in
`src/components/vendor/<source>/` if the architecture says so (follow Atlas's layout).

## Adapting imported components
- Replace hard-coded colours, radii and shadows with tokens/utilities.
- Merge classes with `cn()` so callers can override.
- Keep a comment at the top: source URL and licence.
- Don't leave unused variants or demo code.

## Conventions
- Utility classes in JSX; extract a component (not `@apply` soup) when a pattern repeats.
- No inline `style` except dynamic values (positions, motion values).
- Dark mode via `data-theme` attribute plus `prefers-color-scheme`, matching the tokens.
