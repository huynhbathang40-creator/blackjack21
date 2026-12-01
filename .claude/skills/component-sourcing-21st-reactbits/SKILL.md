---
name: component-sourcing-21st-reactbits
description: Finds, vets, installs and restyles React components from 21st.dev (community shadcn-compatible registry) and React Bits (animated React components) for the glassmorphic blackjack UI, and keeps the component inventory. Use when choosing a ready-made component, a micro-interaction or animated effect, installing one via the shadcn or jsrepo CLI, or reviewing third-party components.
---

# Component sourcing: 21st.dev and React Bits

## The two sources

**21st.dev**: community registry of React + Tailwind components, shadcn-compatible,
with live previews. Quality varies by author, so preview before taking.
Install into a shadcn-configured project:
```bash
npx shadcn@latest add "https://21st.dev/r/<author>/<component>"
```
Some registry installs, and the optional 21st.dev Magic MCP (search/generate
components from the agent), need an API key. Keep keys in local env
(`API_KEY_21ST`), never in the repo or a `VITE_*` variable.

**React Bits** (reactbits.dev): free animated React components: text animations,
animations, backgrounds and UI components. Each comes in JS or TS, and CSS or
Tailwind variants. **Use the TypeScript + Tailwind variant.** Install via the shadcn
CLI or jsrepo CLI using the command shown on the component's page, or copy the source.

A shadcn MCP server can also search and install from configured registries
(`npx shadcn@latest mcp init --client claude`); use it if it's set up.

## Workflow
```
- [ ] 1. Start from Juniper's micro-interaction spec (what must it communicate?)
- [ ] 2. Shortlist 2-3 candidates across both sources; open live previews
- [ ] 3. Vet each (checklist below)
- [ ] 4. Pick one (Lumen decides; Juniper agrees on behaviour)
- [ ] 5. Ask Atlas to approve any new npm dependency it pulls in
- [ ] 6. Kit installs, then restyles to glass tokens (no foreign colours/radii)
- [ ] 7. Record it in docs/ui/component-inventory.md
```

## Vetting checklist
- Accessible: keyboard operable, focus visible, correct roles/labels, not
  colour-only meaning.
- Respects `prefers-reduced-motion` (or can be wrapped to).
- Weight: what dependencies does it add (e.g. GSAP, three.js, Motion)? Avoid heavy
  WebGL effects unless they're the point of the screen.
- Licence: read it on the component/repo page; record it. If unclear, don't ship it.
- Restylable to our tokens; works over glass in light and dark.
- Mobile performance: no jank at 60 fps on a mid-range phone.

## Good fits for this app
Animated numbers (count, bankroll), subtle animated backgrounds behind the table,
spotlight/tilt cards for menus, animated lists for results, magnetic or glow buttons
(sparingly), dock-style navigation, toasts, sheets.

## Inventory format (`docs/ui/component-inventory.md`)

| Component | Source URL | Licence | Added deps | Changes made | Used in |
|---|---|---|---|---|---|
