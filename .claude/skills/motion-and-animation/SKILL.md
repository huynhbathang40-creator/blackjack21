---
name: motion-and-animation
description: Implements and styles motion in the React blackjack app with the Motion library - motion tokens, springs and easing, AnimatePresence, layout animations for splits, staggered card deals, 3D card flips, reduced-motion handling and animation performance. Use when building or reviewing animations, transitions, card movement or micro-interactions in code.
---

# Motion and animation

Library: **Motion** (`motion` package, import from `motion/react`; formerly Framer
Motion). Durations and easing come from the design tokens
(`--dur-*`, `--ease-*`), mirrored as JS constants in one file (e.g. `ui/motion.ts`).

## Presets

```ts
export const spring = { snappy: { type: "spring", stiffness: 500, damping: 35 },
                        soft:   { type: "spring", stiffness: 260, damping: 26 } };
export const dur = { instant: 0.1, quick: 0.18, base: 0.28, slow: 0.42 };
export const ease = { standard: [0.2, 0, 0, 1], emphasized: [0.3, 0, 0, 1.2] };
```

## Patterns

**Staggered deal**
```tsx
<motion.div
  initial={{ x: shoeX, y: shoeY, rotate: -8, opacity: 0 }}
  animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
  transition={{ ...spring.soft, delay: index * 0.1 * speed }}
/>
```

**Card flip (hole card)**: wrapper with `perspective: 1000px`; inner element rotates
`rotateY` 0 → 180; front and back faces use `backface-visibility: hidden`, back
pre-rotated 180°.

**Split**: give each hand a stable `key` and `layout` prop so the hand slides apart.

**Enter/exit** (toasts, outcome badges): `<AnimatePresence>` with `initial`/`exit`.

**Number tick** (count, bankroll): animate a motion value with `animate()` and render
the rounded value; use `tabular-nums`.

## Reduced motion and speed
- `useReducedMotion()` → replace movement with ≤150 ms opacity fades; no flips (swap
  image), no celebration particles.
- Wrap the app in `<MotionConfig reducedMotion="user">`.
- Game speed setting multiplies durations/delays (Normal 1, Fast 0.5, Instant 0 =
  render final state).

## Performance
- Animate only `transform` and `opacity`. Never animate `backdrop-filter`, `width`,
  `top/left` or box-shadow size.
- Keep < ~20 simultaneously animating elements; avoid animating large blurred glass areas.
- Never block input on an animation: game state updates immediately; animation follows.

## Third-party components
React Bits / 21st.dev components may use their own animation libraries (GSAP, CSS).
Keep their timing consistent with our tokens and wrap them to honour reduced motion.
