import { defineConfig } from "vitest/config";

// Tooling configs use the default export Vitest expects.
// Game code uses named exports only.
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
