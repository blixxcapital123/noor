import "server-only"; import { importPKCS8, SignJWT } from "jose"; import { createPrivateKey } from "node:crypto"; import { env } from "./env"; import { signVideoToken } from "./crypto";
export interface VideoProvider { drm: boolean; manifest(assetId: string, sessionId: string, durationS: number): Promise<string> }
/** Validade curta: duração + 30 min. */
const ttl = (d: number) => Math.floor(Date.now() / 1000) + Math.min(6 * 3600, d + 1800);
const providers: Record<"local" | "mux", VideoProvider> = {
  local: { drm: false, async manifest(a, s, d) { return `${env().VIDEO_ORIGIN_URL === "self" ? "" : env().VIDEO_ORIGIN_URL}/v/${signVideoToken(a, s, ttl(d), env().VIDEO_SIGNING_SECRET)}/master.m3u8`; } },
  /** Mux com "signed playback policy". DEPENDE de conta Mux e chaves; não exercitado neste repositório. */
  mux: { drm: false, async manifest(a, _s, d) {
    const e = env(); if (!e.MUX_SIGNING_KEY_ID || !e.MUX_SIGNING_PRIVATE_KEY) throw new Error("Mux não configurado");
    const pem = createPrivateKey(Buffer.from(e.MUX_SIGNING_PRIVATE_KEY, "base64")).export({ type: "pkcs8", format: "pem" }) as string;
    return `https://stream.mux.com/${a}.m3u8?token=${await new SignJWT({}).setProtectedHeader({ alg: "RS256", kid: e.MUX_SIGNING_KEY_ID }).setSubject(a).setAudience("v").setExpirationTime(ttl(d)).sign(await importPKCS8(pem, "RS256"))}`; } },
};
export const videoProvider = (p: string): VideoProvider => { const v = providers[p as "local"]; if (!v) throw new Error("Provedor de vídeo desconhecido"); return v; };
