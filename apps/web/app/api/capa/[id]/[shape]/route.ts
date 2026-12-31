import { readFile } from "node:fs/promises"; import path from "node:path"; import sharp from "sharp"; import { acervoCover } from "@/lib/importer/curated"; import { sys } from "@/lib/db"; import { getViewer } from "@/lib/viewer"; import { readCapped, safeFetch } from "@/lib/importer/net";
const SIZE = { poster: [800, 1200], wide: [1600, 900] } as const;
/** Sem capa na fonte: fundo da própria NOOR (o título entra por cima, na tela). */
const plain = (w: number, h: number) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#241f5c"/><circle cx="${w * 0.72}" cy="${h * 0.36}" r="${Math.min(w, h) * 0.24}" fill="#7954E8"/><circle cx="${w * 0.8}" cy="${h * 0.3}" r="${Math.min(w, h) * 0.2}" fill="#241f5c"/>${[[0.18, 0.2, 9], [0.34, 0.12, 6], [0.24, 0.44, 7], [0.9, 0.62, 8], [0.5, 0.26, 5]].map(([x, y, r]) => `<circle cx="${w * x}" cy="${h * y}" r="${r}" fill="#FFD34E"/>`).join("")}</svg>`);
export async function GET(_: Request, { params }: { params: Promise<{ id: string; shape: string }> }) {
  const { id, shape } = await params; if (!/^[0-9a-f-]{36}$/.test(id) || !Object.hasOwn(SIZE, shape)) return new Response(null, { status: 404 }); const [i] = await sys()`select cover_url, status, source, external_id from import_items where id = ${id}`; if (!i) return new Response(null, { status: 404 });
  const pub = i.status === "published"; if (!pub) { const v = await getViewer(); if (!v || v.role === "customer") return new Response(null, { status: 404 }); } const [w, h] = SIZE[shape as keyof typeof SIZE]; let src: Buffer = plain(w, h), real = false;
  const own = i.source !== "manual" ? acervoCover(i.external_id) : null;
  if (own) try { src = await readFile(path.join(process.cwd(), "public", own)); real = true; } catch { /* segue para a capa da fonte */ }
  if (!real && i.cover_url) try { const r = await safeFetch(i.cover_url); if (r.ok) { src = await readCapped(r, 15e6); real = true; } } catch { /* usa o fundo da NOOR */ }
  const make = (b: Buffer) => sharp(b, { limitInputPixels: 50e6 }).rotate().resize(w, h, { fit: "cover", position: "attention" }).webp({ quality: 84 }).toBuffer(); let out: Buffer; try { out = await make(src); } catch { out = await make(plain(w, h)); real = false; }
  return new Response(new Uint8Array(out), { headers: { "content-type": "image/webp", "cache-control": pub ? (real || !i.cover_url ? "public, max-age=86400, s-maxage=2592000" : "public, max-age=300") : "private, max-age=600" } });
}
