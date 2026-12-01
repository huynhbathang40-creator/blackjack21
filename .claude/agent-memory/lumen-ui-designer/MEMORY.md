# Lumen memory

## User's visual taste
- No user-provided mood boards yet (knowledge/lumen-ui-designer and knowledge/shared only have READMEs as of 2026-12-01).
- Brief (via Ace): Apple-inspired frosted glass over deep felt; dark felt default, light optional.

## Decisions (draft v0.1, 2026-12-01, not yet user-approved)
- Dark glass = smoked green-black tint, not white frost (white 14% failed AA over white cards).
- Raw tokens renamed to avoid shadcn collisions: --brand* (not --accent), --focus-ring* (not --ring), --r-* radii, --font-system.
  tokens.css also defines shadcn bridge vars (--primary, --accent = hover tint, --ring ...).
- Coloured text only on glass-regular/thick (light mode: thick only); otherwise solid pills with dark text.
- Chips: 1 white/blue edge, 5 red, 25 green/white edge, 100 black/gold edge.
- Card widths 64/88/104 (compact 48/72/88), PNG ratio 226/314.

## Approved components
- None from 21st.dev / React Bits yet: both blocked by the network allowlist (403 from proxy). All in-house, marked "swap later".

## Rejected looks
- None recorded yet.

## Environment notes
- npx downloads were denied by the permission classifier; edit files with Edit/Write or python.
