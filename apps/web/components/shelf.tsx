"use client";
import Link from "next/link"; import { useEffect, useRef, useState } from "react"; import { ChevronLeft, ChevronRight } from "lucide-react"; import clsx from "clsx";
/** Trilho horizontal: arrasto por toque, roda do mouse, setas do teclado/controle e botões. */
export function Rail({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLUListElement>(null); const [can, setCan] = useState({ l: false, r: false });
  useEffect(() => { const el = ref.current!; const f = () => setCan({ l: el.scrollLeft > 8, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 8 }); f(); el.addEventListener("scroll", f, { passive: true }); const o = new ResizeObserver(f); o.observe(el); return () => { el.removeEventListener("scroll", f); o.disconnect(); }; }, []);
  const go = (d: number) => ref.current!.scrollBy({ left: d * ref.current!.clientWidth * 0.85, behavior: "smooth" });
  return (<div className="group/rail relative"><ul ref={ref} aria-label={label} className={clsx("no-bar wrap flex snap-x snap-proximity scroll-px-[clamp(1.1rem,4vw,4rem)] gap-3 overflow-x-auto py-2.5 sm:gap-4", className)}>{children}</ul>
    {([["l", ChevronLeft, -1, "left-2", "Voltar"], ["r", ChevronRight, 1, "right-2", "Avançar"]] as const).map(([k, I, d, pos, t]) => can[k] && <button key={k} type="button" tabIndex={-1} onClick={() => go(d)} aria-label={`${t} em ${label}`} className={clsx("absolute top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-deep/85 shadow-lg transition hover:scale-110 hover:bg-violet sm:grid", pos)}><I className="size-7" /></button>)}</div>);
}
export function RailItem({ href, label, className, children, progress }: { href: string; label: string; className?: string; children: React.ReactNode; progress?: number | null }) {
  return (<li className={clsx("shrink-0 snap-start", className)}><Link href={href} aria-label={label} className="card block rounded-2xl">{children}{progress != null && progress > 0 && progress < 1 && <span className="mx-2 mt-2 block h-1.5 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-sun" style={{ width: `${progress * 100}%` }} /></span>}</Link></li>);
}
