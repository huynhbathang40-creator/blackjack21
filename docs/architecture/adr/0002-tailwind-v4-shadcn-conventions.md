# 0002. Tailwind CSS v4 with shadcn/ui conventions

Status: Accepted
Date: 2026-12-01
Deciders: Atlas (consulted: Lumen)

## Context
21st.dev components are shadcn-registry components; React Bits ships Tailwind variants.
Both assume Tailwind, `cn()` and CSS-variable tokens. The glass design system needs tokens
for light/dark and fallbacks.

## Decision
Tailwind v4 via `@tailwindcss/vite` (no PostCSS/tailwind config file); tokens mapped in
`@theme` in `src/ui/styles/globals.css`. `shadcn` CLI with `components.json` aliases from
overview §2; generated components in `src/ui/components/ui/`, third-party in
`src/ui/components/vendor/<source>/` with source URL and licence in a header comment.
Approved runtime deps: `clsx`, `tailwind-merge`, `class-variance-authority`, `radix-ui`,
`lucide-react`; dev: `tw-animate-css`.

## Alternatives considered
- CSS Modules / vanilla CSS: imported components would need rewriting.
- Tailwind v3: legacy config; the shadcn CLI targets v4 now.
- A full component kit (MUI, Chakra): fights the glass look and adds weight.

## Consequences
Every new 21st.dev / React Bits import still needs Atlas approval if it adds a package
(e.g. `gsap`, `three`, `ogl` are not approved by default).
