import "server-only"; import { allowedUrl } from "./hosts";
export class NetError extends Error {}
/** Só fala com a lista fechada, inclusive a cada redirecionamento. */
export async function safeFetch(url: string, init: RequestInit = {}, ms = 12000): Promise<Response> {
  let u = allowedUrl(url); const signal = AbortSignal.timeout(ms);
  for (let hop = 0; hop < 5; hop++) {
    if (!u) throw new NetError("Endereço fora da lista de fontes permitidas."); let r: Response;
    try { r = await fetch(u, { ...init, redirect: "manual", signal, cache: "no-store", headers: { "user-agent": process.env.IMPORTER_USER_AGENT || "content-importer/1.0", ...init.headers } }); } catch (e) { throw new NetError((e as Error).name === "TimeoutError" ? "A fonte demorou demais para responder." : "Não foi possível conectar à fonte."); }
    const to = r.status >= 300 && r.status < 400 ? r.headers.get("location") : null; if (!to) return r; await r.body?.cancel().catch(() => {}); u = allowedUrl(new URL(to, u).href);
  } throw new NetError("Redirecionamentos demais.");
}
export async function readCapped(r: Response, max: number, cut = false): Promise<Buffer> {
  const out: Uint8Array[] = []; let n = 0; const rd = r.body?.getReader(); if (!rd) return Buffer.alloc(0);
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; out.push(value); if (n > max) { await rd.cancel().catch(() => {}); if (cut) break; throw new NetError("Resposta grande demais."); } } return Buffer.concat(out);
}
/** Quando a fonte pede para esperar pouco, espera e tenta de novo; se pede muito, avisa. */
export async function getJson(url: string): Promise<unknown> { const ask = () => safeFetch(url, { headers: { accept: "application/json" } }); let r = await ask(); for (let i = 1; i <= 2 && [429, 503].includes(r.status); i++) { const w = Number(r.headers.get("retry-after") ?? 2); if (!(w <= 5)) break; await r.body?.cancel().catch(() => {}); await new Promise((k) => setTimeout(k, Math.max(w, 1) * 1000 * i)); r = await ask(); } if (!r.ok) throw new NetError(r.status === 429 ? "A fonte pediu para esperar. Tente em alguns minutos." : `A fonte respondeu com erro ${r.status}.`); try { return JSON.parse((await readCapped(r, 8e6)).toString("utf8")); } catch (e) { if (e instanceof NetError) throw e; throw new NetError("A fonte devolveu uma resposta inesperada."); } }
export type Link = { ok: boolean; note: string };
/** Abre o começo do arquivo e confirma que é mesmo vídeo. Listas HLS são lidas até a primeira qualidade, para recusar transmissão ao vivo e conteúdo cifrado. */
export async function checkVideo(url: string, format: "mp4" | "webm" | "hls"): Promise<Link> {
  try {
    const r = await safeFetch(url, format === "hls" ? {} : { headers: { range: "bytes=0-1023" } }); if (!r.ok) { await r.body?.cancel().catch(() => {}); return { ok: false, note: `O vídeo respondeu com erro ${r.status}.` }; }
    if (format !== "hls") { const b = await readCapped(r, 1024, true); return (format === "webm" ? b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) : b.subarray(4, 8).toString("latin1") === "ftyp") ? { ok: true, note: "Vídeo acessível." } : { ok: false, note: `O arquivo não é um ${format === "webm" ? "WebM" : "MP4"} válido.` }; }
    let text = (await readCapped(r, 1e6)).toString("utf8"), base = r.url || url; if (!text.trimStart().startsWith("#EXTM3U")) return { ok: false, note: "O endereço não é uma lista HLS." };
    if (text.includes("#EXT-X-STREAM-INF")) { const lines = text.split(/\r?\n/), v = lines.slice(lines.findIndex((l) => l.startsWith("#EXT-X-STREAM-INF")) + 1).find((l) => l.trim() && !l.startsWith("#")); if (!v) return { ok: false, note: "A lista HLS não tem nenhuma qualidade." }; base = new URL(v.trim(), base).href; const s = await safeFetch(base); if (!s.ok) return { ok: false, note: `A lista de qualidade respondeu com erro ${s.status}.` }; text = (await readCapped(s, 4e6)).toString("utf8"); }
    if (!text.includes("#EXT-X-ENDLIST")) return { ok: false, note: "É uma transmissão ao vivo, não um vídeo gravado." }; if (/#EXT-X-KEY:(?!METHOD=NONE)/.test(text)) return { ok: false, note: "O vídeo é cifrado e exige chave do titular." }; return { ok: true, note: "Vídeo acessível." };
  } catch (e) { return { ok: false, note: e instanceof NetError ? e.message : "Não foi possível verificar o vídeo." }; }
}
