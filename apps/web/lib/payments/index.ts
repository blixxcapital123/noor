import "server-only"; import { randomUUID, createHmac } from "node:crypto"; import { sys } from "../db"; import { env } from "../env"; import { safeEqual } from "../crypto";
export type Method = "card" | "pix" | "pix_auto"; export type PaymentEvent = { ref: string; status: "succeeded" | "failed" | "refunded" };
/** Contrato que todo gateway implementa. Para adicionar um novo: criar o adaptador e registrá-lo em `gateways`. */
export interface PaymentGateway { id: string; demo: boolean; methods: Method[]; charge(p: { invoiceId: string; amountCents: number; method: Method }): Promise<{ ref: string; status: "succeeded" | "pending" }>; parseWebhook(raw: string, signature: string | null): PaymentEvent | null }
const demo: PaymentGateway = { id: "demo", demo: true, methods: ["card", "pix"],
  async charge({ method }) { return { ref: `demo_${randomUUID()}`, status: method === "pix" ? "pending" : "succeeded" }; },
  parseWebhook(raw, sig) { const mac = createHmac("sha256", env().CRON_SECRET).update(raw).digest(); if (!sig || !safeEqual(mac, Buffer.from(sig, "hex"))) return null; const e = JSON.parse(raw); return ["succeeded", "failed", "refunded"].includes(e.status) && typeof e.ref === "string" ? e : null; } };
const gateways: Record<string, PaymentGateway> = { demo };
export const gateway = (id = env().PAYMENT_GATEWAY as string) => gateways[id];
export const priceFor = (p: { price_month_cents: number; price_year_cents: number }, interval: "month" | "year", pct = 0) => Math.round((interval === "year" ? p.price_year_cents : p.price_month_cents) * (1 - pct / 100));
/** Troca/contratação de plano: gera fatura, cobra e só ativa quando o pagamento é confirmado. */
export async function subscribe(householdId: string, planId: string, interval: "month" | "year", method: Method, code: string | null) {
  const sql = sys(), gw = gateway(); if (!gw.methods.includes(method)) return { error: "Forma de pagamento indisponível." };
  const [plan] = await sql`select * from plans where id = ${planId} and is_active`; if (!plan) return { error: "Plano indisponível." };
  const [{ n }] = await sql`select count(*)::int n from profiles where household_id = ${householdId}`; if (n > plan.max_profiles) return { error: `Este plano permite ${plan.max_profiles} perfis e sua família tem ${n}. Remova perfis antes de trocar.` };
  let coupon = null; if (code) { [coupon] = await sql`select * from coupons where code = upper(${code}) and is_active and (valid_until is null or valid_until >= current_date) and (max_redemptions is null or redeemed < max_redemptions)`; if (!coupon) return { error: "Cupom inválido ou expirado." }; }
  const amount = priceFor(plan as never, interval, coupon?.percent_off ?? 0);
  return sql.begin(async (tx) => {
    const [cur] = await tx`select id from subscriptions where household_id = ${householdId} for update`;
    const [inv] = await tx`insert into invoices (household_id, subscription_id, amount_cents) values (${householdId}, ${cur?.id ?? null}, ${amount}) returning id`; const c = await gw.charge({ invoiceId: inv.id, amountCents: amount, method });
    await tx`insert into payments (invoice_id, method, gateway, gateway_ref, status, amount_cents, is_demo) values (${inv.id}, ${method}, ${gw.id}, ${c.ref}, ${c.status}, ${amount}, ${gw.demo})`;
    if (coupon) await tx`update coupons set redeemed = redeemed + 1 where id = ${coupon.id}`;
    if (c.status === "succeeded") { await tx`update invoices set status = 'paid' where id = ${inv.id}`;
      await tx`insert into subscriptions (household_id, plan_id, status, interval, current_period_end, gateway, gateway_ref, coupon_id, is_demo) values (${householdId}, ${planId}, 'active', ${interval}, now() + ${interval === "year" ? "1 year" : "1 month"}::interval, ${gw.id}, ${c.ref}, ${coupon?.id ?? null}, ${gw.demo}) on conflict (household_id) do update set plan_id = excluded.plan_id, status = 'active', interval = excluded.interval, current_period_end = excluded.current_period_end, gateway = excluded.gateway, gateway_ref = excluded.gateway_ref, coupon_id = excluded.coupon_id, is_demo = excluded.is_demo, cancel_at_period_end = false, canceled_at = null`; }
    else await tx`insert into notifications (household_id, audience, kind, title, body, dedupe_key) values (${householdId}, 'household', 'pix_pending', 'Pix aguardando confirmação', ${JSON.stringify({ planId, interval })}, ${"pix:" + c.ref})`;
    return { status: c.status, ref: c.ref };
  });
}
/** Webhook idempotente: reentregas do mesmo evento não têm efeito. */
export async function applyEvent(gw: string, e: PaymentEvent) {
  return sys().begin(async (tx) => {
    const [p] = await tx`update payments set status = ${e.status} where gateway = ${gw} and gateway_ref = ${e.ref} and status is distinct from ${e.status} and not (status = 'succeeded' and ${e.status} = 'failed') returning invoice_id, is_demo`; if (!p) return false;
    const [inv] = await tx`update invoices set status = ${e.status === "succeeded" ? "paid" : e.status === "refunded" ? "void" : "open"} where id = ${p.invoice_id} returning household_id`;
    if (e.status !== "succeeded") { await tx`update subscriptions set status = ${e.status === "failed" ? "past_due" : "expired"} where household_id = ${inv.household_id} and gateway_ref = ${e.ref}`; return true; }
    const [n] = await tx`update notifications set read_at = now() where dedupe_key = ${"pix:" + e.ref} returning body`;
    if (n) { const { planId, interval } = JSON.parse(n.body); await tx`insert into subscriptions (household_id, plan_id, status, interval, current_period_end, gateway, gateway_ref, is_demo) values (${inv.household_id}, ${planId}, 'active', ${interval}, now() + ${interval === "year" ? "1 year" : "1 month"}::interval, ${gw}, ${e.ref}, ${p.is_demo}) on conflict (household_id) do update set plan_id = excluded.plan_id, status = 'active', interval = excluded.interval, current_period_end = excluded.current_period_end, gateway = excluded.gateway, gateway_ref = excluded.gateway_ref, is_demo = excluded.is_demo, cancel_at_period_end = false`; }
    return true;
  });
}
