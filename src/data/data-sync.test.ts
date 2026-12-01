import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// src/data/ must be an exact copy of docs/blackjack/**/*.json (run `npm run sync-data`).
const root = fileURLToPath(new URL("../..", import.meta.url));
const docs = join(root, "docs", "blackjack");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".json") ? [p] : [];
  });
}

describe("data sync", () => {
  const files = walk(docs).map((f) => relative(docs, f));
  it("finds Sully's JSON files", () => {
    expect(files.length).toBeGreaterThanOrEqual(3);
  });
  it.each(files)("src/data/%s matches docs/blackjack", (rel) => {
    expect(readFileSync(join(root, "src", "data", rel), "utf8")).toBe(readFileSync(join(docs, rel), "utf8"));
  });
});
