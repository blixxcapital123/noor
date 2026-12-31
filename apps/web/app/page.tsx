import { redirect } from "next/navigation"; import Landing from "./conheca/page"; import { guestMode } from "@/lib/viewer"; export const dynamic = "force-dynamic";
/** Na demonstração hospedada o link abre direto na grade; a página comercial fica em /conheca. */
export default async function Page(p: { searchParams: Promise<{ conta?: string }> }) { if (guestMode() && !(await p.searchParams).conta) redirect("/inicio"); return <Landing {...p} />; }
