# Atlas memory: architectural decisions (2026-12-01, first draft)

Source of truth: docs/architecture/overview.md, interfaces.md, adr/0001-0007.

- Reducer never draws: sets `pendingDraw {count, target}`; caller answers `CARDS_DRAWN`.
  Why: one reducer for async UI (useRound) and sync sim (playRoundSync). legalActions = [] while pending.
- Phases trimmed to betting/dealing/insurance/playerTurn/dealerTurn/roundOver; peek + settle
  inside transitions; no DEALER_DRAW / RESHUFFLE events (reshuffle = hook concern between rounds). ADR 0004.
- Bankroll lives in RoundState (null = unlimited for sim) so the reducer can reject unaffordable double/split.
- Card type lives in engine/cards.ts (engine imports nothing); shoe imports engine.
- Count in UI is derived: committedRC + tags(visibleCards(state)); reset on shoe.generation change.
- FallbackShoe: swap to LocalShoe permanently on first ShoeError (no flapping). ApiShoe always reshuffles cached deck on load.
- Charts: hand-rolled SVG (ADR 0007). Recharts 3 pulls redux toolkit/immer/reselect.
- TypeScript pinned ~6.0: typescript-eslint 8.x peer is <6.1 (TS 7.0 is latest on npm as of 2026-12).
- Versions checked 2026-12-01: vite 8, @vitejs/plugin-react 6 (needs vite 8), vitest 5, tailwind 4.3, motion 14, react 19.3, eslint 10.
- Approved runtime deps: react, react-dom, motion, clsx, tailwind-merge, class-variance-authority, radix-ui, lucide-react. Not approved by default: gsap, three, ogl, recharts, zustand, zod, router.
- Sim protocol: run(arms 1-4, same seed)/cancel -> progress(<=200ms)/result/cancelled/error; chunk 2000 rounds + setTimeout(0) yield; terminate if no cancel ack in 1s.
- Arm comparison SE is conservative sqrt(a^2+b^2); paired-per-shoe SE deferred.
- Data JSON: docs/blackjack -> src/data via scripts/sync-data.mjs; Vitest test fails on drift. h17 overrides expected as {table,row,upcard,code}; adapter loaders absorb Sully's actual schema.
