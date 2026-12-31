import { notFound } from "next/navigation"; import { titleDetail } from "@/lib/catalog"; import { Player } from "@/components/player"; export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ ep?: string; inicio?: string; trailer?: string }> }) {
  const [{ slug }, q] = await Promise.all([params, searchParams]); const d = await titleDetail(slug); if (!d) notFound(); const seen = d.episodes.filter((e) => e.seen_at).sort((a, b) => +b.seen_at! - +a.seen_at!)[0];
  const ep = d.card.kind === "series" ? (q.ep ? d.episodes.find((e) => e.id === q.ep) : seen ?? d.episodes[0]) : undefined; if (d.card.kind === "series" && !ep) notFound(); const next = ep ? d.episodes[d.episodes.indexOf(ep) + 1] : undefined;
  return <Player key={ep?.id ?? slug} title={d.card.title} slug={slug} titleId={d.card.id} poster={d.card.backdrop_url} fromStart={q.inicio === "1"} trailer={q.trailer === "1"} episode={ep ? { id: ep.id, label: `T${ep.season} E${ep.number} · ${ep.title}` } : null} next={next ? { id: next.id, title: next.title } : null} />;
}
