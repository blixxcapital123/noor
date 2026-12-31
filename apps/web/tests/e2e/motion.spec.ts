import { test, expect } from "@playwright/test";
test.use({ contextOptions: { reducedMotion: "no-preference" }, storageState: { cookies: [], origins: [] } });
test("prateleira desliza sozinha, para com o mouse e com o botão de pausa", async ({ page }) => {
  await page.goto("/conheca"); const rail = page.locator("ul.rail").first(); await rail.scrollIntoViewIfNeeded(); const x = () => rail.evaluate((e) => e.scrollLeft);
  await expect.poll(x, { timeout: 8000 }).toBeGreaterThan(20); await rail.hover(); const a = await x(); await page.waitForTimeout(800); expect(Math.abs((await x()) - a)).toBeLessThan(2);
  await page.evaluate(() => { localStorage.setItem("noor_still", "1"); dispatchEvent(new Event("noor-still")); }); await page.mouse.move(2, 2); const b = await x(); await page.waitForTimeout(1600); expect(Math.abs((await x()) - b)).toBeLessThan(2);
});
