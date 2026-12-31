"use client";
import Link from "next/link"; import { useEffect, useRef, useState } from "react"; import { ChevronLeft, ChevronRight } from "lucide-react"; import clsx from "clsx"; import { useStill } from "./motion";
/** Trilho horizontal que desliza sozinho (vai e volta) enquanto está visível; para com mouse, toque, foco, "Pausar animações" ou movimento reduzido. Também aceita arrasto por toque, roda do mouse, setas do teclado/controle e botões. */
export function Rail({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLUListElement>(null); const [can, setCan] = useState({ l: false, r: false }), still = useStill(), hold = useRef(0);
  useEffect(() => { const el = ref.current!; const f = () => { const l = el.scrollLeft > 8, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 8; setCan((c) => c.l === l && c.r === r ? c : { l, r }); }; f(); el.addEventListener("scroll", f, { passive: true }); const o = new ResizeObserver(f); o.observe(el); return () => { el.removeEventListener("scroll", f); o.disconnect(); }; }, []);
  useEffect(() => {
    const el = ref.current!, root = el.parentElement!; let raf = 0, last = 0, pos = 0, over = false, inside = false, seen = false;
    let dir = 1; const speed = 26 + ([...label].reduce((n, c) => n + c.charCodeAt(0), 0) % 4) * 5, wait = (ms: number) => { hold.current = performance.now() + ms; };   // px/s, um ritmo por prateleira
    const step = (now: number) => {
      raf = requestAnimationFrame(step); const dt = Math.min(now - last, 60); last = now; if (Math.abs(pos - el.scrollLeft) > 2) pos = el.scrollLeft;
      const max = el.scrollWidth - el.clientWidth; if (over || inside || now < hold.current || max < 40) return;
      pos += dir * speed * dt / 1000; if (pos >= max) { pos = max; dir = -1; wait(1800); } else if (pos <= 0) { pos = 0; dir = 1; wait(1800); } el.scrollLeft = pos;
    };
    const below = el.getBoundingClientRect().top > innerHeight; if (below && !still) el.dataset.seen = "0";
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (!e.isIntersecting) return; if (!seen) { seen = true; if (el.dataset.seen === "0") el.dataset.seen = "1"; wait(1600); } if (!still) { last = performance.now(); pos = el.scrollLeft; raf = requestAnimationFrame(step); } }, { threshold: 0.15 }); io.observe(el);
    const c = new AbortController(), o = { signal: c.signal, passive: true };
    root.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") over = true; }, o); root.addEventListener("pointerleave", () => { if (over) wait(900); over = false; }, o);
    root.addEventListener("focusin", () => { inside = true; }, o); root.addEventListener("focusout", () => { inside = false; wait(3000); }, o); for (const ev of ["pointerdown", "touchmove", "wheel"]) root.addEventListener(ev, () => wait(5000), o);
    return () => { cancelAnimationFrame(raf); io.disconnect(); c.abort(); };
  }, [label, still]);
  const go = (d: number) => { hold.current = performance.now() + 5000; ref.current!.scrollBy({ left: d * ref.current!.clientWidth * 0.85, behavior: "smooth" }); };
  return (<div className="group/rail relative"><ul ref={ref} aria-label={label} className={clsx("no-bar wrap rail flex scroll-px-[clamp(1.1rem,4vw,4rem)] gap-3 overflow-x-auto py-2.5 sm:gap-4", className)}>{children}</ul>
    {([["l", ChevronLeft, -1, "left-2", "Voltar"], ["r", ChevronRight, 1, "right-2", "Avançar"]] as const).map(([k, I, d, pos, t]) => can[k] && <button key={k} type="button" tabIndex={-1} onClick={() => go(d)} aria-label={`${t} em ${label}`} className={clsx("absolute top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-deep/85 shadow-lg transition hover:scale-110 hover:bg-violet sm:grid", pos)}><I className="size-7" /></button>)}</div>);
}
export function RailItem({ href, label, className, children, progress }: { href: string; label: string; className?: string; children: React.ReactNode; progress?: number | null }) {
  return (<li className={clsx("shrink-0 snap-start", className)}><Link href={href} aria-label={label} className="card block rounded-2xl">{children}{progress != null && progress > 0 && progress < 1 && <span className="mx-2 mt-2 block h-1.5 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-sun" style={{ width: `${progress * 100}%` }} /></span>}</Link></li>);
}
