import { defineConfig } from "vitest/config";

// Unit and component tests next to the code: web/src/**/*.test.ts(x). Components render in jsdom
// with Testing Library. Tests read fixtures from src/fixtures/, never the network.
export default defineConfig({
  test: { include: ["src/**/*.test.{ts,tsx}"], environment: "jsdom" },
});
