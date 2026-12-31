import "server-only"; import { sys } from "./db"; import { dur } from "./format"; import { creditLine, shortName, type Code } from "./importer/licence"; import { ACERVO, acervoCover } from "./importer/curated"; import type { External } from "./external";
/**
 * Filmes livres do Importador que ainda esperam a revisão da NOOR, mostrados na demonstração hospedada.
 * Só visitante e perfil de responsável veem (ver `externalAllowed`). Ao ser publicada no Studio, a obra sai daqui e entra no catálogo; recusada, some. Uma falha isolada da fonte não esconde o filme; duas seguidas, sim.
 */
export type Open = External & { itemId: string; original: string | null; synopsis: string; year: number | null; video: string; type: string; credit: string; source: string; licence: string; licenceUrl: string | null; note: string | null; language: string | null };
type Row = { id: string; source: string; external_id: string; title: string; original_title: string | null; synopsis: string; author: string | null; year: number | null; duration_s: number; language: string | null; video_url: string; format: string; licence_code: Code; licence_url: string | null; attribution: string | null; source_url: string };
const order = new Map(ACERVO.map((c, i) => [`${c.source}:${c.externalId}`, i]));
export async function openFilms(): Promise<Open[]> {
  const rows = await sys()<Row[]>`select id, source, external_id, title, original_title, synopsis, author, year, duration_s, language, video_url, format, licence_code, licence_url, attribution, source_url from import_items where status in ('draft', 'review') and link_failures < 2 and format in ('mp4', 'webm') and licence_code in ('cc0', 'pd', 'cc-by', 'cc-by-sa') and source in ('archive', 'blender')`;
  return rows.filter((r) => order.has(`${r.source}:${r.external_id}`)).sort((a, b) => order.get(`${a.source}:${a.external_id}`)! - order.get(`${b.source}:${b.external_id}`)!).map((r) => { const long = r.duration_s > 3000, old = r.licence_code === "pd", lang = r.language === "en" ? "em inglês" : null;
    return { id: r.external_id, itemId: r.id, title: r.title, label: [r.year, dur(r.duration_s), lang].filter(Boolean).join(" · "), channel: r.author ?? "", kind: long || !old ? "movie" : "cartoon", classic: old, href: `/acervo/${encodeURIComponent(r.external_id)}`, img: acervoCover(r.external_id)!, shelf: long ? "long" : !old ? "short" : r.author === "Ub Iwerks" ? "tale" : "old",
      original: r.original_title === r.title ? null : r.original_title, synopsis: r.synopsis, year: r.year, video: r.video_url, type: `video/${r.format}`, credit: creditLine(r), source: r.source_url, licence: shortName({ code: r.licence_code, url: r.licence_url }), licenceUrl: r.licence_url, note: old ? "Domínio público no Brasil" : null, language: r.language }; });
}
export const SHELVES = [["long", "Longas de animação para ver em família"], ["short", "Curtas de animação"], ["tale", "Contos de fadas em desenho"], ["old", "Desenhos de antigamente"]] as const;
