import Image from "next/image"; import Link from "next/link"; import { Rail, RailItem } from "./shelf"; import { TitleArt } from "./art"; import type { Card, ShelfData, Universe } from "@/lib/catalog";
export function Shelf({ s }: { s: ShelfData }) {
  const poster = s.layout === "poster";
  return (<section className="mt-6 sm:mt-8"><h2 className="wrap text-2xl sm:text-[1.75rem]">{s.name}</h2><Rail label={s.name}>{s.items.map((t) => <RailItem key={t.id} href={s.slug === "continue" ? `/assistir/${t.slug}` : `/t/${t.slug}`} label={`${t.title}${s.slug === "continue" ? ", continuar" : ""}`} progress={s.slug === "continue" ? t.progress : null} className={poster ? "w-[42vw] max-w-52 sm:w-52" : "w-[78vw] max-w-[23.5rem] sm:w-[23.5rem]"}><TitleArt title={t.title} src={poster ? t.poster_url : t.landscape_url} poster={poster} sizes={poster ? "210px" : "380px"} /></RailItem>)}</Rail></section>);
}
/** Cartão de mundo em tom pastel, com o personagem saindo da névoa colorida. */
export function World({ u, big }: { u: Universe; big?: boolean }) {
  return (<Link href={`/universos/${u.slug}`} className="card relative block aspect-[1.5/1] overflow-hidden rounded-2xl text-ink" style={{ background: u.color }}>
    <span className="absolute inset-x-0 top-0 h-[76%] [mask-image:linear-gradient(#000_62%,transparent_98%)]"><Image src={u.image_url} alt="" fill sizes={big ? "(min-width:1024px) 25vw, 50vw" : "320px"} className="bob object-cover object-[50%_72%]" /></span>
    <span className="absolute inset-x-0 bottom-0 px-2 pb-2.5 text-center"><strong className={`font-display block leading-tight font-semibold ${big ? "text-xl sm:text-2xl" : "text-[1.2rem]"}`}>{u.name}</strong><span className="block text-sm leading-tight font-bold">{u.description}</span></span></Link>);
}
export function Worlds({ items }: { items: Universe[] }) { return (<section className="relative z-10 -mt-3"><h2 className="wrap text-2xl sm:text-[1.75rem]"><Link href="/universos">Explore novos mundos</Link></h2><Rail label="Explore novos mundos">{items.map((u) => <li key={u.id} className="w-56 shrink-0 snap-start"><World u={u} /></li>)}</Rail></section>); }
export function Grid({ items }: { items: Card[] }) { return (<ul className="wrap grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{items.map((t) => <li key={t.id}><Link href={`/t/${t.slug}`} aria-label={t.title} className="card block rounded-2xl"><TitleArt title={t.title} src={t.landscape_url} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" /></Link></li>)}</ul>); }
