"use client";
import { useState } from "react"; import { Check, Heart, Plus } from "lucide-react"; import clsx from "clsx";
async function toggle(kind: "watchlist" | "favorite", titleId: string, on: boolean) { const r = await fetch("/api/list", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, titleId, on }) }); if (!r.ok) throw new Error(); }
export function ListButton({ titleId, initial, kind = "watchlist" }: { titleId: string; initial: boolean; kind?: "watchlist" | "favorite" }) {
  const [on, set] = useState(initial), [busy, setBusy] = useState(false), [err, setErr] = useState(false); const fav = kind === "favorite";
  const click = async () => { setBusy(true); setErr(false); const v = !on; set(v); try { await toggle(kind, titleId, v); } catch { set(!v); setErr(true); } setBusy(false); };
  return (<span className="relative"><button type="button" onClick={click} disabled={busy} aria-pressed={on} aria-label={fav ? (on ? "Remover dos favoritos" : "Favoritar") : undefined} className={clsx("btn btn-line", fav && "aspect-square px-0")}>{fav ? <Heart className={clsx("size-6", on && "fill-rose text-rose")} /> : <>{on ? <Check className="size-6" /> : <Plus className="size-6" />}{on ? "Na minha lista" : "Minha lista"}</>}</button>{err && <span role="alert" className="absolute top-full left-0 mt-1 text-sm whitespace-nowrap text-rose">Não foi possível salvar. Tente de novo.</span>}</span>);
}
