---
name: seeded-rng-and-shoe
description: One Shoe interface with two implementations for the blackjack app - ApiShoe over the Deck of Cards API for visual play and LocalShoe with a seedable PRNG and Fisher-Yates shuffle for fast, reproducible simulations - plus cut-card handling and replaying a shoe from a seed. Use when implementing or designing shuffling, drawing, random numbers, shoes or reproducible simulations.
---

# Seeded RNG and the Shoe

## Interface

```ts
export interface Card { code: string; value: string; suit: string; image?: string }

export interface Shoe {
  draw(count: number): Promise<Card[]>;
  remaining(): number;
  shuffle(): Promise<void>;
  readonly decks: number;
}

export interface SyncShoe {           // LocalShoe also offers this for simulations
  drawSync(count: number): Card[];
  remaining(): number;
  shuffleSync(): void;
}
```

`ApiShoe` follows the `deck-of-cards-api` skill. `LocalShoe` implements both.

## Seedable PRNG (mulberry32, fast and good enough for simulation)

```ts
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

## Fisher–Yates shuffle

```ts
export function shuffleInPlace<T>(arr: T[], rand: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
}
```

## LocalShoe rules
- Build `decks × 52` cards with the same `code`/`value`/`suit` format as the API
  (ten = `"0"` code, value `"10"`), so the engine can't tell the difference. Image
  URLs can point to the API's static images.
- Constructor takes `{ decks, seed }`. Each reshuffle advances the same PRNG, so a
  seed reproduces the whole session.
- **Cut card:** `needsReshuffle(penetration) = dealt / total >= penetration`, checked
  between rounds.
- For common random numbers (comparing strategies), give both runs the same seed so
  they see the same sequence of shoes. (Card usage diverges within a shoe once
  decisions differ; that's expected.)

## Don't
- Don't use `Math.random()` anywhere in engine or simulation code.
- Don't use the API for simulation.
- Don't claim cryptographic randomness; it isn't needed.
