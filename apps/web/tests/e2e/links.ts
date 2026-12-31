import type { Page } from "@playwright/test";
export const sectionLinks = async (p: Page, prefix: string) => [...new Set(await p.locator(`a[href^="${prefix}"]`).evaluateAll((a) => a.map((x) => x.getAttribute("href")!.split(/[?#]/)[0])))].filter((u) => !/\/export\//.test(u));
