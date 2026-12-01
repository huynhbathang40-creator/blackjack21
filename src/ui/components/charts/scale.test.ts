import { describe, expect, it } from "vitest";
import { extent, linearScale, linePath, niceTicks } from "./scale";

describe("chart scales", () => {
  it("maps a domain onto a range linearly (and inverted for y)", () => {
    const x = linearScale([0, 10], [0, 100]);
    expect(x(5)).toBe(50);
    const y = linearScale([-1, 1], [200, 0]);
    expect(y(0)).toBe(100);
  });

  it.each([
    [0, 10, [0, 2, 4, 6, 8, 10]],
    [-0.012, 0.004, [-0.015, -0.01, -0.005, 0, 0.005]],
    [950, 1080, [950, 1000, 1050, 1100]],
  ])("nice ticks for [%d, %d]", (lo, hi, expected) => {
    const t = niceTicks(lo, hi, 5);
    expect(t[0]).toBeLessThanOrEqual(lo);
    expect(t.at(-1)).toBeGreaterThanOrEqual(hi);
    expect(t).toEqual(expected);
  });

  it("handles a flat domain", () => {
    expect(niceTicks(5, 5).length).toBeGreaterThan(1);
  });

  it("extent can force zero into the domain", () => {
    expect(extent([2, 3], 0)).toEqual([0, 3]);
    expect(extent([])).toEqual([0, 1]);
  });

  it("builds a polyline path", () => {
    expect(linePath([[0, 0], [1.25, 2]])).toBe("M0.0,0.0L1.3,2.0");
  });
});
