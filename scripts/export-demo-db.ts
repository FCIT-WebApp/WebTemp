/**
 * Writes a clean prototype database to data/db.json from the TypeScript seed.
 * Run: npm run data:export
 *
 * Uses Vitest so `@/` / extensionless imports resolve the same way as unit tests.
 * Reset before a presentation, or after editing src/lib/data/* / src/content/* seeds.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildFreshDemoStoreState } from "../src/lib/data/demo-store-seed";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, "data");
const outFile = resolve(outDir, "db.json");
const uploadsDir = resolve(outDir, "uploads");

describe("data:export", () => {
  it("writes data/db.json", () => {
    mkdirSync(uploadsDir, { recursive: true });
    const state = buildFreshDemoStoreState();
    expect(state.version).toBeGreaterThan(0);
    expect(Object.keys(state.data).length).toBeGreaterThan(10);
    writeFileSync(outFile, `${JSON.stringify(state, null, 2)}\n`);
    // eslint-disable-next-line no-console
    console.log(`wrote data/db.json (version ${state.version}, ${Object.keys(state.data).length} collections)`);
  });
});
