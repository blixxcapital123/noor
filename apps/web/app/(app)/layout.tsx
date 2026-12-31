import { Header } from "@/components/header"; import { Clouds } from "@/components/art"; import { requireProfile } from "@/lib/viewer"; import { MotionToggle } from "@/components/motion"; import Image from "next/image"; import Link from "next/link"; import { Info } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, viewer } = await requireProfile();
  return (<div className="flex min-h-dvh flex-col bg-night"><Header profile={profile} guest={viewer.guest} /><main id="conteudo" className="flex-1">{children}</main>
    <footer className="relative mt-10 pb-28"><div className="wrap relative z-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold text-mist"><p className="flex items-center gap-2"><Info className="size-5" />Catálogo de demonstração, com obras originais da NOOR. Novos títulos entram conforme licenciamento.</p><Link href="/ajuda" className="hover:text-white">Ajuda</Link><Link href="/privacidade" className="hover:text-white">Privacidade</Link><MotionToggle /></div><Image src="/art/mascote.webp" alt="" width={150} height={150} className="peek absolute right-[7%] bottom-6" /><Clouds className="absolute inset-x-0 bottom-0" /></footer></div>);
}
