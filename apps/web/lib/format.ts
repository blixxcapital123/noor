export const brl = (c: number | bigint | string | null | undefined) => (Number(c ?? 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dur = (s: number) => (s < 60 ? `${s}s` : s < 3600 ? `${Math.round(s / 60)}min` : `${Math.floor(s / 3600)}h ${Math.round((s % 3600) / 60)}min`);
export const date = (d: string | Date | null | undefined) => (d ? (typeof d === "string" && d.length === 10 ? d.split("-").reverse().join("/") : new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })) : "—");
export const dateTime = (d: string | Date) => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
export const ratingLabel = (r: number) => (r === 0 ? "L" : String(r));
export const ratingText = (r: number) => (r === 0 ? "Livre para todos os públicos" : `Não recomendado para menores de ${r} anos`);
export const LANG: Record<string, string> = { "pt-BR": "Português", en: "Inglês", es: "Espanhol", zxx: "Sem diálogos" };
