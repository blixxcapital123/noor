import Link from "next/link"; import { notFound } from "next/navigation"; import { ArrowLeft } from "lucide-react"; import { ALL, externalAllowed } from "@/lib/external"; import { ExternalNote, ExternalShelf } from "@/components/external";
type P = { params: Promise<{ id: string }> };
const find = async (p: P["params"]) => { const { id } = await p; return ALL.find((x) => x.id === id); };
export async function generateMetadata({ params }: P) { return { title: (await find(params))?.title ?? "Vídeo" }; }
export default async function Page({ params }: P) {
  const x = await find(params); if (!x || !(await externalAllowed())) notFound();
  const more = ALL.filter((y) => y.id !== x.id && y.kind === x.kind).slice(0, 14);
  return (<><div className="mx-auto w-full max-w-[min(94vw,calc((100dvh-15rem)*16/9))] min-w-[min(94vw,20rem)] pt-5">
    <Link href="/inicio" className="mb-3 inline-flex min-h-11 items-center gap-2 text-lg font-bold hover:text-sun"><ArrowLeft className="size-6" />Voltar</Link>
    <iframe src={`https://www.youtube-nocookie.com/embed/${x.id}?autoplay=1&rel=0&playsinline=1&hl=pt-BR&cc_lang_pref=pt`} title={x.title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="block aspect-video w-full rounded-2xl bg-black" />
    <h1 className="mt-4 text-3xl sm:text-4xl">{x.title}</h1><p className="mt-1 text-lg text-mist">{x.label} · Canal oficial: {x.channel}</p></div>
    <ExternalNote /><ExternalShelf name="Veja também" items={more} /></>);
}
