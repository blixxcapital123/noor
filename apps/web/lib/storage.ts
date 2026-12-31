import "server-only"; import { mkdir, readFile, writeFile } from "node:fs/promises"; import path from "node:path"; import { randomUUID } from "node:crypto"; import sharp from "sharp"; import { env } from "./env";
const dir = () => path.resolve(env().UPLOAD_DIR);
/** Recodifica a imagem (descarta metadados e conteúdo malicioso) e guarda fora da pasta pública. Troque por Supabase Storage/S3 em produção. */
export async function saveImage(buf: Buffer) { const out = await sharp(buf, { limitInputPixels: 50e6 }).rotate().resize({ width: 2560, withoutEnlargement: true }).webp({ quality: 86 }).toBuffer(); const f = `${randomUUID()}.webp`; await mkdir(dir(), { recursive: true }); await writeFile(path.join(dir(), f), out); return `/api/media/${f}`; }
export async function readImage(f: string) { return /^[0-9a-f-]{36}\.webp$/.test(f) ? readFile(path.join(dir(), f)).catch(() => null) : null; }
