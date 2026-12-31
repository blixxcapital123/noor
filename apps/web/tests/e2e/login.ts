import { chromium, type FullConfig } from "@playwright/test"; import fs from "node:fs";
export default async function (cfg: FullConfig) {
  const use = cfg.projects[0].use; fs.mkdirSync("test-results", { recursive: true }); const b = await chromium.launch(use.launchOptions);
  for (const [who, pw] of [["admin", process.env.SEED_ADMIN_PASSWORD], ["familia", process.env.SEED_FAMILY_PASSWORD]] as const) { const c = await b.newContext({ baseURL: use.baseURL, locale: "pt-BR" }), p = await c.newPage(); await p.goto("/entrar"); await p.fill("[name=email]", `${who}@noor.local`); await p.fill("[name=password]", pw!); await p.click("form button"); await p.waitForURL("**/perfis"); await c.storageState({ path: `test-results/${who}.json` }); await c.close(); } await b.close();
}
