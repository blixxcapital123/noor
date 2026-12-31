import { defineConfig } from "vitest/config"; import path from "node:path";
const here = import.meta.dirname;
export default defineConfig({ resolve: { alias: { "@": here, "server-only": path.join(here, "tests/empty.ts") } }, test: { include: ["tests/{unit,db}/**/*.test.ts"], globalSetup: "tests/global-setup.ts", fileParallelism: false, testTimeout: 20000, hookTimeout: 60000 } });
