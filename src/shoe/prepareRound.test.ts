import { describe, expect, it } from "vitest";
import { LocalShoe } from "./LocalShoe";
import { prepareRound, prepareRoundSync, roundNeedsFullShuffle } from "./prepareRound";

/** Leaves a 1-deck shoe right after an emergency mid-round reshuffle (edge case 60). */
function afterEmergency(): LocalShoe {
  const shoe = new LocalShoe({ decks: 1, seed: 11 });
  shoe.drawSync(45);
  shoe.markRoundStart();
  shoe.drawSync(5);
  shoe.drawSync(4); // only 2 left → emergency reshuffle of the tray
  return shoe;
}

describe("prepareRound (BUG-001: shared by the simulator and the Play table)", () => {
  it("needs a full shuffle after an emergency reshuffle even though the cut card is not reached", () => {
    const shoe = afterEmergency();
    expect(shoe.midRoundReshuffle).toBe(true);
    expect(roundNeedsFullShuffle(shoe, 0.9)).toBe(true);
  });

  it("sync: reshuffles the whole shoe (52 cards) and clears the flag", () => {
    const shoe = afterEmergency();
    const gen = shoe.generation;
    expect(prepareRoundSync(shoe, 0.9)).toEqual({ reshuffled: true });
    expect(shoe.remaining()).toBe(52);
    expect(shoe.generation).toBe(gen + 1);
    expect(shoe.midRoundReshuffle).toBe(false);
  });

  it("async: same behaviour for the Play table", async () => {
    const shoe = afterEmergency();
    await expect(prepareRound(shoe, 0.9)).resolves.toEqual({ reshuffled: true });
    expect(shoe.remaining()).toBe(52);
  });

  it("does nothing before the cut card on a normal shoe", () => {
    const shoe = new LocalShoe({ decks: 6, seed: 1 });
    shoe.drawSync(20);
    expect(prepareRoundSync(shoe, 0.75)).toEqual({ reshuffled: false });
    expect(shoe.remaining()).toBe(292);
  });

  it("reshuffles at the cut card (6 decks × 0.75 → 234 dealt)", () => {
    const shoe = new LocalShoe({ decks: 6, seed: 1 });
    shoe.drawSync(234);
    expect(prepareRoundSync(shoe, 0.75).reshuffled).toBe(true);
    expect(shoe.remaining()).toBe(312);
  });
});
