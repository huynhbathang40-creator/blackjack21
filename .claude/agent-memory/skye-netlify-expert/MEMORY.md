# Skye memory

- 2026-12-01: netlify.toml added at repo root. NODE_VERSION 22 (engines >=22). Publish dist, build `npm run build`.
- No /api/deck proxy (commented out); app calls deckofcardsapi.com directly. No Functions (ADR 0006).
- CSP: script-src 'self'; style-src 'self' 'unsafe-inline' (Motion); img/connect deckofcardsapi.com; worker-src 'self' blob:.
- User deploys manually: repo huynhbathang40-creator/blackjack21, branch main. Site name/URL: not created yet (record in docs/deploy/netlify.md).
- Drag-and-drop of dist/ does NOT carry netlify.toml headers/redirects (would need public/_headers + public/_redirects).
