import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/** Narrow Vitest config so `npm run data:export` only runs the DB writer. */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("../src", import.meta.url)),
      "server-only": fileURLToPath(new URL("../tests/stubs/empty.ts", import.meta.url)),
    },
  },
  test: {
    include: ["scripts/export-demo-db.ts"],
    environment: "node",
  },
});
