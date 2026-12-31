import { defineConfig } from "@playwright/test"; import fs from "node:fs"; import path from "node:path";
try { process.loadEnvFile(path.resolve(import.meta.dirname, "../../.env")); } catch { /* CI define as variáveis */ }
const chrome = "/opt/pw-browsers/chromium";   // só em ambientes que já trazem o Chromium; senão usa o do Playwright
/** Pré-requisitos: banco com seed, vídeos empacotados e `pnpm build`. */
export default defineConfig({ testDir: "tests/e2e", workers: 3, fullyParallel: false, timeout: 60000, reporter: "list", globalSetup: "./tests/e2e/login.ts",
  use: { actionTimeout: 8000, navigationTimeout: 15000, baseURL: process.env.APP_URL ?? "http://localhost:3000", locale: "pt-BR", contextOptions: { reducedMotion: "reduce" }, screenshot: "only-on-failure", launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"], ...(fs.existsSync(chrome) ? { executablePath: chrome } : {}) } },
  webServer: { command: "pnpm -w start", url: "http://localhost:3000/api/health", reuseExistingServer: true, timeout: 60000 } });
