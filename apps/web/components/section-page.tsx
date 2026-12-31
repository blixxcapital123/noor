import Link from "next/link"; import { visibleTitles, type Card } from "@/lib/catalog"; import { Grid } from "./cards"; import { Empty } from "./art";
export async function SectionPage({ title, text, filter }: { title: string; text: string; filter: (t: Card) => boolean }) {
  const items = (await visibleTitles()).titles.filter(filter);
  return (<><div className="wrap pt-10 pb-6"><h1 className="text-4xl sm:text-5xl">{title}</h1><p className="mt-2 text-lg text-mist">{text}</p></div>{items.length ? <Grid items={items} /> : <Empty title="Nada por aqui ainda" text="Para este perfil, esta seção está vazia no momento."><Link href="/inicio" className="btn btn-sun">Ver outras histórias</Link></Empty>}</>);
}
