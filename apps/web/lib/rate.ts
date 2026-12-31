import "server-only"; import { createHash } from "node:crypto"; import { headers } from "next/headers"; import { sys } from "./db";
/** Limite por janela fixa, no Postgres (compartilhado entre instâncias). true = pode seguir. */
export async function allow(key: string, max: number, windowS: number) {
  const k = createHash("sha256").update(key).digest("base64url"), b = Math.floor(Date.now() / 1000 / windowS);
  const [r] = await sys()`insert into rate_limits (key, bucket) values (${k}, ${b}) on conflict (key, bucket) do update set hits = rate_limits.hits + 1 returning hits`; return r.hits <= max;
}
export async function clientIp() { const h = await headers(); return h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local"; }
export async function sameOrigin(req: Request) { const o = req.headers.get("origin"); return !o || new URL(o).host === req.headers.get("host"); }
