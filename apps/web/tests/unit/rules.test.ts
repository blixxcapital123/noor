import { describe, expect, it } from "vitest"; import { localClock, timeBlock } from "@/lib/limits"; import { hashSecret, signVideoToken, verifySecret } from "@/lib/crypto"; import { deviceType, subscriptionGrantsAccess } from "@/lib/viewer"; import { gateway, priceFor } from "@/lib/payments"; import { createHmac } from "node:crypto";
const c = (x = {}) => ({ daily_limit_min: null, allowed_from: null, allowed_to: null, ...x });
describe("limites de tela", () => {
  it("sem regra, libera", () => { expect(timeBlock(null, 99999, 0)).toBeNull(); expect(timeBlock(c(), 99999, 0)).toBeNull(); });
  it("bloqueia ao atingir o limite exato", () => { expect(timeBlock(c({ daily_limit_min: 60 }), 3599, 600)).toBeNull(); expect(timeBlock(c({ daily_limit_min: 60 }), 3600, 600)).toBe("daily_limit"); });
  it("respeita a janela de horário", () => { const w = c({ allowed_from: "09:00", allowed_to: "19:00" }); expect(timeBlock(w, 0, 539)).toBe("outside_hours"); expect(timeBlock(w, 0, 540)).toBeNull(); expect(timeBlock(w, 0, 1140)).toBe("outside_hours"); });
  it("janela que atravessa a meia-noite", () => { const w = c({ allowed_from: "20:00:00", allowed_to: "01:00:00" }); expect(timeBlock(w, 0, 1410)).toBeNull(); expect(timeBlock(w, 0, 30)).toBeNull(); expect(timeBlock(w, 0, 720)).toBe("outside_hours"); });
  it("usa o dia do fuso da família", () => expect(localClock("America/Sao_Paulo", new Date("2026-01-02T01:30:00Z"))).toEqual({ day: "2026-01-01", minutes: 1350 }));
});
describe("assinatura", () => {
  const now = new Date("2026-06-10"), end = (d: string) => new Date(d);
  it.each([["active", "2026-06-11", true], ["active", "2026-06-09", false], ["trialing", "2026-06-11", true], ["canceled", "2026-06-11", true], ["past_due", "2026-06-06", true], ["past_due", "2026-06-04", false], ["expired", "2026-07-01", false]])("%s até %s → %s", (status, e, ok) => expect(subscriptionGrantsAccess({ status, current_period_end: end(e) }, now)).toBe(ok));
  it("calcula preço com cupom", () => { const p = { price_month_cents: 2490, price_year_cents: 24900 }; expect(priceFor(p, "month", 50)).toBe(1245); expect(priceFor(p, "year")).toBe(24900); });
});
describe("segredos e tokens", () => {
  it("PIN e senha", async () => { const h = await hashSecret("2468"); expect(await verifySecret("2468", h)).toBe(true); expect(await verifySecret("2469", h)).toBe(false); expect(h).not.toContain("2468"); });
  it("token de vídeo muda com o conteúdo", () => { const a = signVideoToken("a", "s", 1, "k"), b = signVideoToken("b", "s", 1, "k"); expect(a.split(".")[1]).not.toBe(b.split(".")[1]); });
  it("webhook com assinatura errada é recusado", () => { const raw = JSON.stringify({ ref: "x", status: "succeeded" }), good = createHmac("sha256", "c".repeat(40)).update(raw).digest("hex"); expect(gateway("demo").parseWebhook(raw, "00")).toBeNull(); expect(gateway("demo").parseWebhook(raw, null)).toBeNull(); expect(gateway("demo").parseWebhook(raw, good)).toMatchObject({ ref: "x" }); });
});
it.each([["Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0)", "tv"], ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile", "mobile"], ["Mozilla/5.0 (Linux; Android 14; SM-X710)", "tablet"], ["Mozilla/5.0 (Windows NT 10.0)", "web"]])("dispositivo %s → %s", (ua, t) => expect(deviceType(ua)).toBe(t));
