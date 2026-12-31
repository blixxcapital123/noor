import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { env } from "./env";
const key = () => new TextEncoder().encode(env().SESSION_SECRET);
export type CookieName = "noor_s" | "noor_d" | "noor_p" | "noor_g";
/** Cookies assinados (HS256), httpOnly. `aud` impede reaproveitar um cookie no lugar de outro. */
export async function setSigned(name: CookieName, data: Record<string, string>, seconds: number) {
  const v = await new SignJWT(data).setProtectedHeader({ alg: "HS256" }).setAudience(name).setIssuedAt().setExpirationTime(Math.floor(Date.now() / 1000) + seconds).sign(key());
  (await cookies()).set(name, v, { httpOnly: true, sameSite: "lax", secure: env().APP_URL.startsWith("https"), path: "/", maxAge: seconds });
}
export async function getSigned(name: CookieName): Promise<Record<string, string> | null> {
  const v = (await cookies()).get(name)?.value; if (!v) return null;
  try { return (await jwtVerify(v, key(), { audience: name, algorithms: ["HS256"] })).payload as Record<string, string>; } catch { return null; }
}
export const clearCookie = async (...n: CookieName[]) => { const c = await cookies(); n.forEach((x) => c.delete(x)); };
