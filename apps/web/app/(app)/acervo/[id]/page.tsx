import Link from "next/link"; import { notFound } from "next/navigation"; import { ArrowLeft } from "lucide-react"; import { openFilms } from "@/lib/acervo"; import { externalAllowed } from "@/lib/external"; import { ExternalShelf, OpenNote } from "@/components/external"; import { OpenPlayer } from "@/components/open-player";
type P = { params: Promise<{ id: string }> };
export const metadata = { title: "Filme" };
export default async function Page({ params }: P) {
  const id = decodeURIComponent((await params).id); if (!(await externalAllowed())) notFound(); const all = await openFilms(), x = all.find((f) => f.id === id); if (!x) notFound();
  const more = [...all.filter((f) => f.id !== id && f.shelf === x.shelf), ...all.filter((f) => f.id !== id && f.shelf !== x.shelf)].slice(0, 14);
  return (<><div className="mx-auto w-full max-w-[min(94vw,calc((100dvh-15rem)*16/9))] min-w-[min(94vw,20rem)] pt-5">
    <Link href="/inicio" className="mb-3 inline-flex min-h-11 items-center gap-2 text-lg font-bold hover:text-sun"><ArrowLeft className="size-6" />Voltar</Link>
    <OpenPlayer key={x.id} src={x.video} type={x.type} poster={x.img!} title={x.title} />
    <h1 className="mt-4 text-3xl sm:text-4xl">{x.title}</h1><p className="mt-1 text-lg text-mist">{x.label}{x.original && ` · Título original: ${x.original}`}</p><p className="mt-3 max-w-3xl text-lg">{x.synopsis}</p>
    <h2 className="mt-6 text-xl">Créditos e licença</h2><p className="mt-1 text-mist">{x.credit} <a href={x.source} target="_blank" rel="noreferrer" className="font-bold text-lilac underline underline-offset-4">Fonte original</a>{x.licenceUrl && <> · <a href={x.licenceUrl} target="_blank" rel="noreferrer" className="font-bold text-lilac underline underline-offset-4">{x.licence}</a></>}</p></div>
    <OpenNote /><ExternalShelf name="Veja também" items={more} /></>);
}
