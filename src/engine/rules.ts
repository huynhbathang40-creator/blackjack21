export interface RulesConfig {
  readonly decks: number; // 1..8 in the UI (API allows 1..20)
  readonly dealerHitsSoft17: boolean; // false = S17
  readonly blackjackPayout: number; // 1.5 (3:2) or 1.2 (6:5)
  readonly doubleAllowed: "any2" | "9-11" | "10-11";
  readonly doubleAfterSplit: boolean;
  readonly maxHands: number; // 1 = no splitting, default 4
  readonly resplitAces: boolean;
  readonly hitSplitAces: boolean;
  readonly surrender: "none" | "late";
  readonly insurance: boolean; // offer insurance on dealer Ace
  readonly dealerPeek: boolean;
  readonly penetration: number; // fraction dealt before reshuffle
}

export const DEFAULT_RULES: RulesConfig = {
  decks: 6,
  dealerHitsSoft17: false,
  blackjackPayout: 1.5,
  doubleAllowed: "any2",
  doubleAfterSplit: true,
  maxHands: 4,
  resplitAces: false,
  hitSplitAces: false,
  surrender: "late",
  insurance: true,
  dealerPeek: true,
  penetration: 0.75,
};

export const RULE_LIMITS = {
  decks: { min: 1, max: 8 },
  maxHands: { min: 1, max: 4 },
  penetration: { min: 0.5, max: 0.95 },
  blackjackPayouts: [1.5, 1.2] as readonly number[],
} as const;

function clampInt(v: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, Math.round(v)));
}

/**
 * Fills defaults and clamps ranges. Invalid enum values fall back to the default.
 * If !dealerPeek, forces surrender "none" (no early surrender in v1).
 * Forces resplitAces false (BUG-003: not built in the draft).
 */
export function normalizeRules(input: Partial<RulesConfig>): RulesConfig {
  const r = { ...DEFAULT_RULES, ...input };
  const penetration = Number.isFinite(r.penetration)
    ? Math.min(RULE_LIMITS.penetration.max, Math.max(RULE_LIMITS.penetration.min, r.penetration))
    : DEFAULT_RULES.penetration;
  const dealerPeek = Boolean(r.dealerPeek);
  return {
    decks: clampInt(r.decks, RULE_LIMITS.decks.min, RULE_LIMITS.decks.max, DEFAULT_RULES.decks),
    dealerHitsSoft17: Boolean(r.dealerHitsSoft17),
    blackjackPayout: RULE_LIMITS.blackjackPayouts.includes(r.blackjackPayout)
      ? r.blackjackPayout
      : DEFAULT_RULES.blackjackPayout,
    doubleAllowed: ["any2", "9-11", "10-11"].includes(r.doubleAllowed) ? r.doubleAllowed : "any2",
    doubleAfterSplit: Boolean(r.doubleAfterSplit),
    maxHands: clampInt(r.maxHands, RULE_LIMITS.maxHands.min, RULE_LIMITS.maxHands.max, DEFAULT_RULES.maxHands),
    resplitAces: false, // BUG-003: re-splitting aces is not built in the draft; always off

    hitSplitAces: Boolean(r.hitSplitAces),
    surrender: dealerPeek && r.surrender === "late" ? "late" : "none",
    insurance: Boolean(r.insurance),
    dealerPeek,
    penetration,
  };
}

/** Returns a list of problems (empty = valid). Used to reject bad settings input (edge case 67). */
export function validateRules(input: Partial<RulesConfig>): string[] {
  const errors: string[] = [];
  const { decks, blackjackPayout, penetration, maxHands } = input;
  if (decks !== undefined && (!Number.isInteger(decks) || decks < RULE_LIMITS.decks.min || decks > RULE_LIMITS.decks.max)) {
    errors.push(`decks must be an integer ${RULE_LIMITS.decks.min}-${RULE_LIMITS.decks.max}`);
  }
  if (blackjackPayout !== undefined && !RULE_LIMITS.blackjackPayouts.includes(blackjackPayout)) {
    errors.push("blackjackPayout must be 1.5 (3:2) or 1.2 (6:5)");
  }
  if (penetration !== undefined && !(penetration >= RULE_LIMITS.penetration.min && penetration <= RULE_LIMITS.penetration.max)) {
    errors.push(`penetration must be ${RULE_LIMITS.penetration.min}-${RULE_LIMITS.penetration.max}`);
  }
  if (maxHands !== undefined && (!Number.isInteger(maxHands) || maxHands < RULE_LIMITS.maxHands.min || maxHands > RULE_LIMITS.maxHands.max)) {
    errors.push(`maxHands must be an integer ${RULE_LIMITS.maxHands.min}-${RULE_LIMITS.maxHands.max}`);
  }
  if (input.doubleAllowed !== undefined && !["any2", "9-11", "10-11"].includes(input.doubleAllowed)) {
    errors.push('doubleAllowed must be "any2", "9-11" or "10-11"');
  }
  if (input.resplitAces === true) {
    errors.push("resplitAces is not supported in this draft");
  }
  if (input.surrender !== undefined && input.surrender !== "none" && input.surrender !== "late") {
    errors.push('surrender must be "none" or "late"');
  }
  return errors;
}
