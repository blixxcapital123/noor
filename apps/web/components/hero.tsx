"use client";
import Image from "next/image"; import Link from "next/link"; import { useState } from "react"; import { ChevronLeft, ChevronRight, Play } from "lucide-react"; import clsx from "clsx"; import { ListButton } from "./list-button"; import { RatingBadge } from "./art"; import { dur, ratingText } from "@/lib/format"; import type { Card } from "@/lib/catalog";
export function Hero({ items }: { items: Card[] }) {
  const [i, setI] = useState(0); const t = items[i]; if (!t) return null; const move = (d: number) => setI((n) => (n + d + items.length) % items.length);
  return (<section aria-roledescription="carrossel" aria-label="Destaques" className="relative isolate flex h-[max(29rem,min(57vh,46rem))] items-center overflow-hidden">
    {items.map((b, n) => (Math.abs(n - i) <= 1 || n === (i + 1) % items.length) && <Image key={b.id} src={b.backdrop_url} alt="" fill priority={n === 0} sizes="100vw" quality={85} className={clsx("-z-20 object-cover object-[72%_40%] transition-opacity duration-700", n === i ? "opacity-100" : "opacity-0")} />)}
    <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-night/80 via-night/25 to-transparent to-65%" /><div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-gradient-to-t from-night to-transparent" />
    <div key={t.id} className="rise wrap w-full pt-2 pb-8 sm:pl-[clamp(4.5rem,6.5vw,7rem)]" aria-live="polite">
      <div className="relative w-fit max-w-[19rem] sm:max-w-[30rem]"><h1 className="hero-title text-[clamp(2.6rem,4.9vw,4.9rem)]">{t.title}</h1>
        <svg aria-hidden viewBox="0 0 220 16" className="mt-2 ml-[12%] h-3.5 w-1/2 -rotate-3"><path d="M3 12C60 1 150 0 217 7 150 5 70 7 3 12Z" fill="#fff1c9" stroke="#fff1c9" strokeWidth="3" strokeLinejoin="round" /></svg></div>
      <p className="mt-4 max-w-[24rem] text-lg leading-snug font-semibold sm:text-xl">{t.tagline ?? t.synopsis}</p>
      <div className="mt-5 flex flex-wrap gap-3"><Link href={`/assistir/${t.slug}`} className="btn btn-sun"><Play className="size-6 fill-current" />Assistir agora</Link><ListButton titleId={t.id} initial={t.in_list} /></div>
      <p className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold"><RatingBadge r={t.rating} />{ratingText(t.rating)}<i className="text-mist/60 not-italic">|</i>{t.kind === "series" ? `${t.episodes} episódios` : dur(t.duration_s)}<i className="hidden text-mist/60 not-italic sm:inline">|</i><span className="hidden sm:inline">{t.genres.slice(0, 2).join(", ")}</span></p>
    </div>
    {items.length > 1 && <><button onClick={() => move(-1)} aria-label="Destaque anterior" className="absolute top-1/2 left-3 hidden size-13 place-items-center rounded-full bg-deep/70 transition hover:bg-violet sm:grid"><ChevronLeft className="size-8" /></button><button onClick={() => move(1)} aria-label="Próximo destaque" className="absolute top-1/2 right-3 hidden size-13 place-items-center rounded-full bg-deep/70 transition hover:bg-violet sm:grid"><ChevronRight className="size-8" /></button>
      <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2">{items.map((b, n) => <button key={b.id} onClick={() => setI(n)} aria-label={`Destaque ${n + 1}: ${b.title}`} aria-current={n === i} className="grid h-8 place-items-center px-1.5"><span className={clsx("block h-2.5 rounded-full transition-all", n === i ? "w-6 bg-sun" : "w-2.5 bg-white/55")} /></button>)}</div></>}
  </section>);
}
