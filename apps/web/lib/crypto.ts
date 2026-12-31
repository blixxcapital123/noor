import { scrypt, randomBytes, timingSafeEqual, createHmac } from "node:crypto";
const derive = (s: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(s, salt, 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashSecret(s: string) { const salt = randomBytes(16); return `s1$${salt.toString("base64url")}$${(await derive(s, salt)).toString("base64url")}`; }
export async function verifySecret(s: string, stored: string) {
  const [v, salt, key] = stored.split("$"); if (v !== "s1" || !salt || !key) return false;
  return safeEqual(await derive(s, Buffer.from(salt, "base64url")), Buffer.from(key, "base64url"));
}
export const safeEqual = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
/** Token de vídeo: `<payload>.<hmac>`; payload = asset|expiração|sessão. Mesmo formato em services/video-origin. */
export function signVideoToken(asset: string, sessionId: string, expiresAt: number, secret: string) {
  const p = Buffer.from(`${asset}|${expiresAt}|${sessionId}`).toString("base64url");
  return `${p}.${createHmac("sha256", secret).update(p).digest("base64url")}`;
}
