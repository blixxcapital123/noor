import { Hero } from "@/components/hero"; import { Shelf, Worlds } from "@/components/cards"; import { Empty } from "@/components/art"; import { homeData, visibleTitles } from "@/lib/catalog"; import { CLASSICS, FILMS, FULL, KIDS, externalAllowed } from "@/lib/external"; import { SHELVES, openFilms } from "@/lib/acervo"; import { ExternalNote, ExternalShelf, OpenNote } from "@/components/external";
export const metadata = { title: "Início" };
export default async function Home() {
  const [{ shelves, universes, banners }, { titles, bedtime }, open] = await Promise.all([homeData(), visibleTitles(), externalAllowed()]); const ext = open && !bedtime, free = ext ? await openFilms() : [];
  if (!titles.length) return <Empty title="Nenhuma aventura liberada agora" text="As regras deste perfil escondem todos os títulos. Um responsável pode ajustar isso na área dos pais." />;
  return (<>{!banners.length && <h1 className="sr-only">Início</h1>}<Hero items={banners.length ? banners : titles.slice(0, 3)} />{bedtime && <p className="wrap pb-5 text-lg font-bold text-lilac">Modo hora de dormir ligado: só histórias calminhas por aqui.</p>}
    {!bedtime && <Worlds items={universes} />}{free.length > 0 && <>{SHELVES.map(([k, name]) => { const l = free.filter((x) => x.shelf === k); return l.length > 0 && <ExternalShelf key={k} name={name} items={l} />; })}<OpenNote /></>}{ext && <><ExternalShelf name="Filmes que a família ama" items={FILMS} /><ExternalShelf name="A infância do papai e da mamãe" items={CLASSICS} /><ExternalShelf name="Para os pequenos" items={KIDS} /><ExternalShelf name="Filmes completos" items={FULL} /><ExternalNote /></>}
    {shelves.map((s) => <Shelf key={s.id} s={ext && s.slug === "infancia" ? { ...s, name: "Clássicos da NOOR" } : s} />)}</>);
}
