// Copies Sully's JSON (docs/blackjack/**) to src/data/ with the same relative paths.
// src/data/ is generated: do not hand-edit. src/data/data-sync.test.ts fails on drift.
import { cpSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(root, "docs", "blackjack");
const outDir = join(root, "src", "data");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".json") ? [p] : [];
  });
}

for (const file of walk(srcDir)) {
  const rel = relative(srcDir, file);
  const dest = join(outDir, rel);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(file, dest);
  console.log(`synced ${rel}`);
}
