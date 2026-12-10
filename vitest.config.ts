import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
// Unit tests use the raw server handlers with mocked middleware and services.
// Production TanStack RPC transformation is tested separately by the build.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.ts", "src/**/*.test.tsx"], environment: "node" },
});
