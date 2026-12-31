import Link from "next/link"; import { Rail } from "./shelf"; import type { External } from "@/lib/external";
/** A miniatura vem direto do YouTube (sem passar pelo otimizador nem ser guardada na NOOR). */
export function ExternalCard({ x }: { x: External }) {
  return (<Link href={x.href ?? `/video/${x.id}`} aria-label={`${x.title}, ${x.label}`} className="card block rounded-2xl">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={x.img ?? `https://i.ytimg.com/vi/${x.id}/maxresdefault.jpg`} alt="" loading="lazy" decoding="async" width={1280} height={720} className="aspect-video w-full rounded-2xl bg-dusk object-cover" />
    <strong className="font-display mt-2.5 block truncate px-1 text-lg leading-tight font-semibold">{x.title}</strong><span className="block truncate px-1 pb-1 text-sm font-semibold text-mist">{x.label} · {x.channel}</span></Link>);
}
export function ExternalShelf({ name, items }: { name: string; items: External[] }) {
  return (<section className="mt-6 sm:mt-8"><h2 className="wrap text-2xl sm:text-[1.75rem]">{name}</h2><Rail label={name}>{items.map((x) => <li key={x.id} className="w-[78vw] max-w-[21rem] shrink-0 snap-start sm:w-[21rem]"><ExternalCard x={x} /></li>)}</Rail></section>);
}
export function ExternalGrid({ items }: { items: External[] }) { return (<ul className="wrap grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{items.map((x) => <li key={x.id}><ExternalCard x={x} /></li>)}</ul>); }
export const ExternalNote = () => <p className="wrap mt-4 text-sm font-semibold text-mist">Catálogo ilustrativo: os vídeos dos canais oficiais são exibidos pelo YouTube, e esses títulos ainda não estão licenciados para a NOOR. Os filmes livres trazem o crédito na página de cada um.</p>;

export const OpenNote = () => <p className="wrap mt-4 text-sm font-semibold text-mist">Filmes livres, com créditos na página de cada um. A classificação da NOOR ainda está em conferência, por isso eles não aparecem nos perfis das crianças.</p>;
