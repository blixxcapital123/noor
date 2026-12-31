import { createHmac } from "node:crypto"; import { readFile } from "node:fs/promises"; import path from "node:path"; import { env } from "@/lib/env"; import { safeEqual } from "@/lib/crypto";
const types: Record<string, string> = { ".m3u8": "application/vnd.apple.mpegurl", ".m4s": "video/iso.segment", ".mp4": "video/mp4", ".vtt": "text/vtt; charset=utf-8" };
/** Origem de vídeo embutida, SÓ para a demonstração hospedada (VIDEO_ORIGIN_URL=self). Em produção use services/video-origin com CDN, ou Mux. */
export async function GET(_: Request, { params }: { params: Promise<{ token: string; path: string[] }> }) {
  if (env().VIDEO_ORIGIN_URL !== "self") return new Response(null, { status: 404 }); const { token, path: parts } = await params, [p, sig] = token.split("."), no = () => new Response("link expirado ou inválido", { status: 403 }); if (!p || !sig) return no();
  if (!safeEqual(createHmac("sha256", env().VIDEO_SIGNING_SECRET).update(p).digest(), Buffer.from(sig, "base64url"))) return no(); const [asset, exp] = Buffer.from(p, "base64url").toString().split("|"); if (!(+exp > Date.now() / 1000) || !/^[\w-]+$/.test(asset)) return no();
  const f = parts.join("/"), type = types[path.extname(f)]; if (parts.length !== 1 || !/^[\w.-]+$/.test(f) || !type) return new Response(null, { status: 404 });
  const body = await readFile(path.join(process.cwd(), "../../services/video-origin/media", asset, f)).catch(() => null); return body ? new Response(new Uint8Array(body), { headers: { "content-type": type, "cache-control": "private, max-age=300" } }) : new Response(null, { status: 404 });
}
