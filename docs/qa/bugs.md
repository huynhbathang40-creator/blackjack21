# QA bugs

Owner: Hawk · Format: `BUG-nnn | severity | owner` · Steps · Expected · Actual · Seed/URL · Evidence.
Severity: Critical (wrong money or crash in the default game) · High (a Must acceptance criterion fails) ·
Medium (spec violation users can reach) · Low (unreachable in the draft UI, or docs drift).
Ace routes these. Hawk does not fix non-test code.

---

## BUG-001 | Medium | Kit
**After the shoe runs out mid-round, the Play table does not fully reshuffle before the next round (rules-spec §5, edge case 60).**

- Steps: Play with 1 deck (Rules sheet). Play until about 13 cards remain past the cut, then split/re-split so the round needs more cards than remain. The emergency reshuffle fires and the round completes. Press Deal.
- Expected: the next round starts from a fully reshuffled shoe (all 52 cards, count 0, "Shoe reshuffled" notice). rules-spec §5: "Reshuffle the whole shoe again before the next round."
- Actual: `src/ui/hooks/useRound.ts` (deal path, about line 326) reshuffles only on `fresh || needsReshuffle(...)`. After an emergency reshuffle `LocalShoe.dealt()` is small, so `needsReshuffle` is false, and `manager.markRoundStart()` then clears `midRoundReshuffle`. Play continues on the partial tray shoe. The simulator does this correctly (`sim/runner.ts` `forceShuffle`).
- Evidence: `src/sim/shoe-lifecycle.test.ts` › "after an emergency reshuffle, needsReshuffle alone does NOT trigger the full reshuffle (callers must check midRoundReshuffle; see BUG-001)".
- Suggested fix: in the deal path, also reshuffle when `manager.current.midRoundReshuffle` is true (FallbackShoe/ApiShoe would need to expose it). Better: one shared core helper, e.g. `prepareRound(shoe, rules): { reshuffled }`, used by both the runner and the UI, so the two cannot drift. Related doc drift: rules-spec §5 says `round.midRoundReshuffle`, but `RoundState` (interfaces §4) has no such field. The flag lives on `LocalShoe`. Atlas should align the docs.
- Reachability: not reachable at 6 decks / 0.75. Reachable at 1-2 decks with split-heavy rounds.

## BUG-002 | Low | Kit (Sully to confirm the rule)
**The UI count after a mid-round reshuffle differs from the spec and the simulator.**

- Steps: Same as BUG-001, with Count on, using the local shoe (`?shoe=local`, or after the API fallback).
- Expected (rules-spec §5): "Reset the running count to the sum of the tags of the cards still on the table." `sim/autoplay.ts` does this, and it is correct for `LocalShoe` because the table cards are left out of the new shoe.
- Actual: `src/ui/game/countBook.ts` `midRoundReset` sets the adjustment to minus the table count, so the displayed RC restarts at 0 without the table cards, and the announcement says "Count reset to zero". That is right for `ApiShoe` (its `/shuffle/` puts the table cards back) but wrong for `LocalShoe`.
- Suggested fix: choose by shoe source: local → table tags, api → 0. Or get Sully to rule that both use one behaviour.

## BUG-003 | Low | Kit
**`resplitAces: true` has no effect: split aces are never offered a re-split.**

- Steps: rules `{ ...DEFAULT_RULES, resplitAces: true }`. Deal P: A,A vs 6 (hole T). SPLIT. The first hand receives an ace (A,A).
- Expected: SPLIT is legal on the A,A hand (`canSplit` explicitly allows it when `resplitAces` is on).
- Actual: `reducer.ts` `applyCards` "split" case sets split-ace hands to `stood` as soon as their second card lands, so the hand is never `playing` and `canSplit` is never reached. The round goes straight to the dealer.
- Evidence: `src/engine/edge-cases-qa.test.ts` › `it.fails("BUG-003: resplitAces on → A,A,A lets the first split hand re-split")`. Flip it to `it` once fixed.
- Impact: RSA is not in the draft (rules-spec §6) and not settable in the UI. But `RulesConfig` and the simulator accept it and silently ignore it, so a future "RSA on" simulation arm would report wrong numbers. Fix it, or make `normalizeRules`/`validateSimConfig` reject `resplitAces: true` until it is built.

## BUG-004 | Low | Atlas | FIXED by Ace (docs updated)
**ADR-0003 and overview §6 still say "max 2 retries, 8 s timeout". The code now follows Ace's US-10 ruling.**

- Actual code (`src/shoe/apiClient.ts` `API_DEFAULTS`): 1 retry, 300 ms backoff, 4 s per request, 5 s budget per call, plus a 5 s ready deadline in `FallbackShoe`. Tests: `ApiShoe.test.ts` "at most 1 retry…", "skips the retry when the 5 s call budget is nearly spent"; `createShoe.test.ts` "1 attempt + 1 retry (US-10)".
- Expected: the docs match the code (the testing-conventions skill also still says "no more than 2 retries").
- Fix: amend or supersede ADR-0003 and update overview §6 and `.claude/skills/testing-conventions`.
