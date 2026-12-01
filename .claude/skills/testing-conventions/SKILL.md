---
name: testing-conventions
description: Testing conventions for the blackjack app - Vitest unit test layout and naming, table-driven tests from the blackjack edge-case list, mocking the Deck of Cards API, deterministic tests with seeded shoes, Playwright end-to-end flows, axe accessibility checks and the merge gate. Use when writing, organising, running or reviewing tests.
---

# Testing conventions

## Layout
- Unit tests next to code: `src/engine/handValue.test.ts`.
- End-to-end: `tests/e2e/*.spec.ts` (Playwright).
- Fixtures: `tests/fixtures/` (API responses, stacked decks).

## Unit tests (Vitest)
- Name by behaviour: `it("treats A,6 as soft 17")`.
- **Table-driven** from `docs/blackjack/edge-cases.md`:

```ts
it.each([
  [["ACE", "6"], 17, true],
  [["ACE", "6", "10"], 17, false],
  [["ACE", "ACE", "9"], 21, true],
])("%j totals %i (soft=%s)", (values, total, soft) => {
  expect(handValue(cards(values))).toEqual({ total, soft });
});
```

- **Deterministic:** use `LocalShoe` with a fixed seed or a *stacked* shoe (a shoe
  that deals a given card sequence) for scenario tests like "split 8s vs dealer 10".
- Engine tests never touch the network or React.

## API tests
Mock `fetch` with fixtures for: new shoe, draw success, over-draw
(`success:false` with partial cards), 404 expired deck, network error. Assert the
fallback to `LocalShoe` and that no more than 1 retry happens and fallback occurs within ~5 s.

## End-to-end (Playwright)
- Run against `npm run preview` locally and against Netlify deploy previews.
- Use `--trace off` by default; turn on for debugging a failure.
- Make games deterministic in e2e with a test-only query param (e.g. `?seed=42&shoe=local`)
  that Atlas approves.
- Core flows: play round, split, double, hints on/off, count on/off, change rules,
  run short simulation, mobile viewport (390×844), keyboard only, reduced motion.
- Accessibility: `@axe-core/playwright` scan on each main screen, both themes.

## Merge gate
`npm run typecheck && npm run lint && npm test && npm run build` pass, e2e smoke
passes on the deploy preview, no serious/critical axe violations.

## Bug report format (`docs/qa/bugs.md`)
`BUG-012 | severity | owner` · Steps · Expected · Actual · Seed/URL · Screenshot.
