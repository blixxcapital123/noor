"use client";
import { useEffect, useState } from "react"; import clsx from "clsx"; import type { State } from "@/app/actions";
/** Chama a ação e navega com carregamento completo quando ela devolve `go`: o redirect() de Server Action deste Next às vezes não conclui a navegação. */
function useSend(action: (f: FormData) => Promise<State>) {
  const [st, setSt] = useState<State | undefined>(null), [busy, setBusy] = useState(true);   // começa travado até a página ficar interativa
  useEffect(() => setBusy(false), []);
  const send = async (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); if (busy) return; const f = new FormData(e.currentTarget); setBusy(true); setSt(undefined); try { const r = await action(f); if (r?.go) { location.assign(r.go); return; } setSt(r); } catch { setSt({ error: "A conexão falhou. Tente de novo." }); } setBusy(false); };
  return { st, busy, sending: busy && st === undefined, send };
}
/** Formulário com estados de envio, erro e sucesso. Os campos preenchidos são mantidos quando a validação falha. */
export function ActionForm({ action, submit, children, className, button = "btn btn-sun w-full" }: { action: (s: State, f: FormData) => Promise<State>; submit: string; children: React.ReactNode; className?: string; button?: string }) {
  const { st, busy, sending, send } = useSend((f) => action(null, f));
  return (<form method="post" onSubmit={send} className={clsx("space-y-4", className)}>{children}{st?.error && <p role="alert" className="rounded-xl bg-rose/20 px-4 py-3 font-semibold">{st.error}</p>}{st?.ok && <p role="status" className="rounded-xl bg-teal/20 px-4 py-3 font-semibold">{st.ok}</p>}<button disabled={busy} className={button}>{sending ? "Um instante…" : submit}</button></form>);
}
/** Formulário de um botão só, que termina em outra página. */
export function GoForm({ action, children, className }: { action: (f: FormData) => Promise<State>; children: React.ReactNode; className?: string }) {
  const { st, busy, send } = useSend(action); return (<form method="post" onSubmit={send} className={className}><fieldset disabled={busy} className="contents">{children}</fieldset>{st?.error && <p role="alert" className="mt-2 font-semibold">{st.error}</p>}</form>);
}
export function ConfirmButton({ children, message, className }: { children: React.ReactNode; message: string; className?: string }) { return <button className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>; }
