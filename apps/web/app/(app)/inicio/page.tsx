import { Hero } from "@/components/hero"; import { Shelf, Worlds } from "@/components/cards"; import { Empty } from "@/components/art"; import { homeData, visibleTitles } from "@/lib/catalog";
export const metadata = { title: "Início" };
export default async function Home() {
  const [{ shelves, universes, banners }, { titles, bedtime }] = await Promise.all([homeData(), visibleTitles()]);
  if (!titles.length) return <Empty title="Nenhuma aventura liberada agora" text="As regras deste perfil escondem todos os títulos. Um responsável pode ajustar isso na área dos pais." />;
  return (<>{!banners.length && <h1 className="sr-only">Início</h1>}<Hero items={banners.length ? banners : titles.slice(0, 3)} />{bedtime && <p className="wrap pb-5 text-lg font-bold text-lilac">Modo hora de dormir ligado: só histórias calminhas por aqui.</p>}
    {!bedtime && <Worlds items={universes} />}{shelves.map((s) => <Shelf key={s.id} s={s} />)}</>);
}
