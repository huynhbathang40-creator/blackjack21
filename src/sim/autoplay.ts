import { betForTrueCount } from "../counting/betRamp";
import { HI_LO_INSURANCE_INDEX } from "../counting/systems";
import type { Counter, TrueCountRounding } from "../counting/types";
import { legalActions, legalPlayActions } from "../engine/legal";
import { roundReducer } from "../engine/reducer";
import type { RoundState } from "../engine/types";
import { visibleCards } from "../engine/visible";
import type { SyncShoe } from "../shoe/types";
import { decide } from "../strategy/decide";
import type { Policy, PolicyContext, SimConfig } from "./types";


/** Basic strategy play; flat 1 unit or a Hi-Lo bet ramp; insurance never or at the Hi-Lo index. */
export function makePolicy(config: SimConfig): Policy {
  if (config.play !== "basic") throw new Error(`Play policy "${config.play}" is not available in this draft`);
  const ramp = config.betRamp;
  const insureAtIndex = config.insurance === "index";
  return {
    bet: (ctx) => (ramp ? betForTrueCount(ramp, ctx.trueCount) : 1),
    insurance: (_state, ctx) => insureAtIndex && ctx.trueCount >= HI_LO_INSURANCE_INDEX,
    act: (state) => {
      const hand = state.player.hands[state.player.activeHandIndex]!;
      return decide(hand, state.dealer.cards[0]!, state.rules, { legal: legalPlayActions(state) }).action;
    },
  };
}

function ctxOf(counter: Counter | null, shoe: SyncShoe, rounding: TrueCountRounding): PolicyContext {
  if (!counter) return { runningCount: 0, trueCount: 0 };
  return { runningCount: counter.runningCount, trueCount: counter.trueCount(shoe.remaining(), rounding) };
}

/**
 * Plays one round from "betting" (bet already placed) to "roundOver" with the same reducer the UI
 * uses. The counter sees each card as it becomes visible: the hole card only when revealed.
 * On an emergency mid-round reshuffle (shoe.generation changes during a draw) the count is reset
 * to the tags of the cards still on the table (rules-spec §5).
 */
export function playRoundSync(
  state: RoundState,
  shoe: SyncShoe,
  policy: Policy,
  counter: Counter | null,
  rounding: TrueCountRounding = "floor",
): RoundState {
  let s = roundReducer(state, { type: "DEAL" });
  if (s.lastError) throw new Error(`DEAL rejected: ${s.lastError.reason}`);
  for (let guard = 0; guard < 1000; guard++) {
    if (s.pendingDraw) {
      const pd = s.pendingDraw;
      const gen = shoe.generation;
      const cards = shoe.drawSync(pd.count);
      if (counter) {
        if (shoe.generation !== gen) {
          counter.reset(shoe.decks);
          counter.observeAll(visibleCards(s));
        }
        for (let i = 0; i < cards.length; i++) {
          if (pd.target === "initial" && i === 3) continue; // hole card: counted on reveal
          counter.observe(cards[i]!);
        }
      }
      const holeWasRevealed = s.dealer.holeRevealed;
      s = roundReducer(s, { type: "CARDS_DRAWN", cards });
      if (counter && !holeWasRevealed && s.dealer.holeRevealed) counter.observe(s.dealer.cards[1]!);
      continue;
    }
    const holeWasRevealed = s.dealer.holeRevealed;
    switch (s.phase) {
      case "roundOver":
        return s;
      case "insurance": {
        const take = policy.insurance(s, ctxOf(counter, shoe, rounding)) && legalActions(s).includes("TAKE_INSURANCE");
        s = roundReducer(s, { type: take ? "TAKE_INSURANCE" : "DECLINE_INSURANCE" });
        break;
      }
      case "playerTurn": {
        const action = policy.act(s, ctxOf(counter, shoe, rounding));
        const next = roundReducer(s, { type: action });
        if (next.lastError) throw new Error(`Policy chose illegal ${action}: ${next.lastError.reason}`);
        s = next;
        break;
      }
      default:
        throw new Error(`Unexpected phase ${s.phase} without a pending draw`);
    }
    if (counter && !holeWasRevealed && s.dealer.holeRevealed) counter.observe(s.dealer.cards[1]!);
  }
  throw new Error("Round did not finish");
}
