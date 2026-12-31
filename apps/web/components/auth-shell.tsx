import Image from "next/image"; import Link from "next/link"; import { Logo } from "./logo";
export function AuthShell({ title, text, children, art = "/art/livro_land.webp" }: { title: string; text?: string; children: React.ReactNode; art?: string }) {
  return (<div className="relative isolate grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(26rem,36rem)]"><div className="relative hidden lg:block"><Image src={art} alt="" fill priority sizes="65vw" className="object-cover object-[62%_50%]" /><div className="absolute inset-0 bg-gradient-to-r from-transparent from-60% to-night" /></div>
    <div className="flex flex-col px-6 py-8 sm:px-12"><Link href="/" aria-label="NOOR, página inicial" className="w-fit rounded-lg"><Logo className="h-11" /></Link><main id="conteudo" className="rise my-auto w-full py-10"><h1 className="text-4xl">{title}</h1>{text && <p className="mt-2 text-lg text-mist">{text}</p>}<div className="mt-7">{children}</div></main></div></div>);
}
