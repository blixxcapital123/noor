import Link from "next/link"; import { Empty } from "@/components/art";
export default function NotFound() { return <main id="conteudo" className="grid min-h-dvh place-items-center"><Empty title="Não encontramos esse lugar" text="A Nori procurou em todas as páginas e não achou esta."><Link href="/inicio" className="btn btn-sun">Voltar ao início</Link></Empty></main>; }
