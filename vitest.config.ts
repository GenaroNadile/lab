import { defineConfig } from "vitest/config";

// Separate from vite.config.ts: the tests only run plain TypeScript (the
// parser), so they need neither React nor Tailwind
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
  },
});
