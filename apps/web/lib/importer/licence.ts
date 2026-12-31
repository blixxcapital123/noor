/** Leitura de licenças. O resultado é uma PROPOSTA: quem decide é o jurídico, na tela de revisão. */
export type Code = "cc0" | "pd" | "cc-by" | "cc-by-sa" | "cc-by-nd" | "cc-by-nc" | "cc-by-nc-sa" | "cc-by-nc-nd" | "authorized" | "restricted" | "unknown";
export type Licence = { code: Code; url: string | null; text: string | null };
export const LICENCE: Record<Code, { label: string; use: "ok" | "check" | "blocked"; why: string }> = {
  cc0: { label: "CC0 (domínio público por renúncia)", use: "ok", why: "Uso comercial permitido. O crédito não é obrigatório, mas mantemos." },
  "cc-by": { label: "Creative Commons Atribuição (CC BY)", use: "ok", why: "Uso comercial permitido, com crédito ao autor e link para a licença." },
  "cc-by-sa": { label: "Creative Commons Atribuição-CompartilhaIgual (CC BY-SA)", use: "ok", why: "Uso comercial permitido, com crédito. Versões modificadas precisam manter a mesma licença." },
  "cc-by-nd": { label: "Creative Commons Atribuição-SemDerivações (CC BY-ND)", use: "check", why: "Só pode ser exibida sem alterações: nada de cortes, dublagem ou capa recortada da obra." },
  pd: { label: "Domínio público (declarado pela fonte)", use: "check", why: "Quem enviou declarou domínio público. Ser antiga não basta: confirme no Brasil e no país de origem, incluindo música e personagens." },
  authorized: { label: "Autorização por escrito do titular", use: "check", why: "Descreva o documento de autorização no campo de comprovação." },
  "cc-by-nc": { label: "CC BY-NC (não comercial)", use: "blocked", why: "Proíbe uso comercial, e a NOOR é um serviço por assinatura." },
  "cc-by-nc-sa": { label: "CC BY-NC-SA (não comercial)", use: "blocked", why: "Proíbe uso comercial, e a NOOR é um serviço por assinatura." },
  "cc-by-nc-nd": { label: "CC BY-NC-ND (não comercial)", use: "blocked", why: "Proíbe uso comercial, e a NOOR é um serviço por assinatura." },
  restricted: { label: "Todos os direitos reservados", use: "blocked", why: "Obra protegida. Só entra com autorização do titular." },
  unknown: { label: "Licença não identificada", use: "blocked", why: "A fonte não informa uma licença reconhecida. Não publica até alguém comprovar o direito de uso." },
};
const CODES = new Set(Object.keys(LICENCE));
export function readLicence(url?: string | null, text?: string | null): Licence {
  const u = (url ?? "").trim(), t = (text ?? "").trim(), out = (code: Code): Licence => ({ code, url: /^https?:\/\//.test(u) ? u : null, text: t || null });
  const m = u.match(/creativecommons\.org\/licenses\/([a-z-]+)(?:\/|$)/i);
  if (m) { const k = m[1].toLowerCase(); if (k === "publicdomain") return out("pd"); return out(CODES.has("cc-" + k) ? (("cc-" + k) as Code) : k === "by-nd-nc" ? "cc-by-nc-nd" : "unknown"); }
  if (/creativecommons\.org\/publicdomain\/zero/i.test(u)) return out("cc0"); if (/creativecommons\.org\/publicdomain\/mark/i.test(u)) return out("pd");
  const s = t.toLowerCase().replace(/[\s_]+/g, "-"); if (/all-rights-reserved|todos-os-direitos-reservados/.test(s)) return out("restricted");
  if (/\bcc-?0\b|cc-zero/.test(s)) return out("cc0"); const c = s.match(/\bcc-by((?:-(?:nc|nd|sa))*)(?![a-z])/); if (c) return out(CODES.has("cc-by" + c[1]) ? (("cc-by" + c[1]) as Code) : "unknown");
  if (/^(pd|public-domain|dom[ií]nio-p[uú]blico)\b/.test(s)) return out("pd"); return out("unknown");
}
/** "CC BY 3.0" a partir do endereço da licença; sem endereço, usa o nome. */
export function shortName(l: { code: Code; url: string | null }) { const v = l.url?.match(/\/(\d\.\d)(?:\/|$)/)?.[1]; return l.code.startsWith("cc-by") ? `CC ${l.code.slice(3).toUpperCase()}${v ? " " + v : ""}` : l.code === "cc0" ? "CC0" : l.code === "pd" ? "Domínio público" : LICENCE[l.code].label; }
/** Crédito no padrão título, autor, fonte e licença. Se a fonte exige um texto próprio, ele prevalece. */
export function creditLine(i: { title: string; author: string | null; attribution?: string | null; licence_code: Code; licence_url: string | null }) { return i.attribution?.trim() || `“${i.title}”${i.author ? `, de ${i.author}` : ""} (${shortName({ code: i.licence_code, url: i.licence_url })})`; }
