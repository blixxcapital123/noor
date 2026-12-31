import "server-only"; import { cache } from "react"; import { asUser, sys } from "./db"; import { requestContext, requireProfile } from "./viewer";
export type Card = { id: string; slug: string; kind: "movie" | "series" | "cartoon"; title: string; tagline: string | null; synopsis: string; year: number | null; rating: number; min_age: number; duration_s: number; poster_url: string; landscape_url: string; backdrop_url: string; accent: string | null; is_classic: boolean; is_educational: boolean; is_original: boolean; tags: string[]; created_at: Date; genres: string[]; universes: string[]; in_list: boolean; progress: number | null; seen_at: Date | null; episodes: number };
/** Tudo o que ESTE perfil pode ver aqui e agora: publicado + licença válida (território, modalidade, dispositivo) + controle parental. */
export const visibleTitles = cache(async (): Promise<{ titles: Card[]; bedtime: boolean }> => {
  const { viewer, profile } = await requireProfile(); const { country, device } = await requestContext(); const sql = sys();
  const [pc] = await sql`select bedtime_mode from parental_controls where profile_id = ${profile.id}`; const bedtime = !!pc?.bedtime_mode;
  const titles = await sql<Card[]>`select t.id, t.slug, t.kind, t.title, t.tagline, t.synopsis, t.year, t.rating, t.min_age, t.duration_s, t.poster_url, t.landscape_url, t.backdrop_url, t.accent, t.is_classic, t.is_educational, t.is_original, t.tags, t.created_at,
      coalesce((select array_agg(g.name order by g.name) from title_genres x join genres g on g.id = x.genre_id where x.title_id = t.id), '{}') genres,
      coalesce((select array_agg(u.slug) from title_universes x join universes u on u.id = x.universe_id where x.title_id = t.id), '{}') universes,
      (select count(*)::int from episodes e join seasons s on s.id = e.season_id where s.title_id = t.id) episodes,
      exists (select 1 from watchlists w where w.title_id = t.id and w.profile_id = ${profile.id}) in_list, h.progress, h.updated_at seen_at
    from titles t left join lateral (select case when completed then 1 else (position_s / nullif(duration_s, 0))::float end progress, updated_at from watch_history w where w.title_id = t.id and w.profile_id = ${profile.id} order by updated_at desc limit 1) h on true
    where t.status = 'published' and title_block_reason(t.id, ${country}, ${device}) is null and title_allowed_for_profile(t.id, ${profile.id}) and (${!bedtime} or 'hora de dormir' = any(t.tags)) order by t.created_at desc limit 500`;
  void viewer; return { titles: [...titles], bedtime };
});
export type ShelfData = { id: string; slug: string; name: string; layout: "landscape" | "poster"; items: Card[] };
export const homeData = cache(async () => {
  const { titles } = await visibleTitles(); const { viewer } = await requireProfile(); const by = new Map(titles.map((t) => [t.id, t]));
  const [cats, links, banners, universes, top] = await asUser(viewer.userId, (tx) => Promise.all([
    tx`select id, slug, name, rule, layout from categories where is_active order by position`, tx`select category_id, title_id from title_categories order by position`,
    tx`select title_id, headline from banners where is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()) order by position`,
    tx<Universe[]>`select id, slug, name, description, image_url, color from universes where is_active order by position`, sys()`select title_id, count(*) n from playback_sessions where started_at > now() - interval '30 days' and watched_s > 0 group by 1 order by 2 desc limit 20`]));
  const shelves: ShelfData[] = cats.map((c) => {
    let items: Card[] = [];
    if (c.rule === "continue") items = titles.filter((t) => t.progress != null && t.progress > 0.01 && t.progress < 1).sort((a, b) => +b.seen_at! - +a.seen_at!);
    else if (c.rule === "new") items = titles.slice(0, 12); else if (c.rule === "originals") items = titles.filter((t) => t.is_original);
    else if (c.rule === "most_watched") items = top.flatMap((r) => by.get(r.title_id) ?? []);
    else items = links.filter((l) => l.category_id === c.id).flatMap((l) => by.get(l.title_id) ?? []);
    return { id: c.id, slug: c.slug, name: c.name, layout: c.layout, items };
  }).filter((s) => s.items.length > 0);   // prateleira vazia nunca aparece para a criança
  return { shelves, universes: [...universes], banners: banners.flatMap((b) => { const t = by.get(b.title_id); return t ? [{ ...t, tagline: b.headline ?? t.tagline }] : []; }) };
});
export type Universe = { id: string; slug: string; name: string; description: string; image_url: string; color: string };
export async function titleDetail(slug: string) {
  const { titles } = await visibleTitles(); const card = titles.find((t) => t.slug === slug); if (!card) return null; const { viewer, profile } = await requireProfile();
  return asUser(viewer.userId, async (tx) => {
    const [t] = await tx`select original_title, country, director, "cast", characters, audio_languages, subtitle_languages, video_source_note, is_demo from titles where id = ${card.id}`;
    const [pc] = await sys()`select p.name from titles t join production_companies p on p.id = t.production_company_id where t.id = ${card.id}`;
    const [fav] = await tx`select 1 from favorites where profile_id = ${profile.id} and title_id = ${card.id}`; const [trailer] = await sys()`select id from video_assets where title_id = ${card.id} and kind = 'trailer' and status = 'ready'`;
    const episodes = await tx<Episode[]>`select e.id, e.number, e.title, e.synopsis, e.duration_s, e.thumb_url, s.number season, case when h.completed then 1 else (h.position_s / nullif(h.duration_s, 0))::float end progress, h.updated_at seen_at from episodes e join seasons s on s.id = e.season_id left join watch_history h on h.episode_id = e.id and h.profile_id = ${profile.id} where s.title_id = ${card.id} order by s.number, e.number`;
    const similar = titles.filter((x) => x.id !== card.id).map((x) => ({ x, n: x.genres.filter((g) => card.genres.includes(g)).length * 2 + x.universes.filter((u) => card.universes.includes(u)).length * 3 + (Math.abs(x.min_age - card.min_age) <= 2 ? 1 : 0) })).sort((a, b) => b.n - a.n).slice(0, 8).map((r) => r.x);
    return { card, info: t, producer: pc?.name as string | undefined, favorite: !!fav, hasTrailer: !!trailer, episodes: [...episodes], similar };
  });
}
export type Episode = { id: string; number: number; season: number; title: string; synopsis: string; duration_s: number; thumb_url: string | null; progress: number | null; seen_at: Date | null };
/** Busca tolerante a erros (trigramas), restrita aos títulos visíveis para o perfil. */
export async function searchTitles(q: string): Promise<Card[]> {
  const { titles } = await visibleTitles(); const s = q.trim().slice(0, 80); if (!s) return []; const by = new Map(titles.map((t) => [t.id, t])); if (!by.size) return [];
  const age = s.match(/^(\d{1,2})\s*anos?$/i); if (age) return titles.filter((t) => t.min_age <= +age[1]);
  const rows = await sys()`with d as (select t.id, t.title, concat_ws(' ', t.search, norm(pc.name), (select string_agg(norm(g.name), ' ') from title_genres x join genres g on g.id = x.genre_id where x.title_id = t.id), (select string_agg(norm(u.name), ' ') from title_universes x join universes u on u.id = x.universe_id where x.title_id = t.id)) doc
      from titles t left join production_companies pc on pc.id = t.production_company_id where t.id in ${sys()([...by.keys()])}), q as (select norm(${s}) v)
    select id, (case when norm(title) like v || '%' then 3 when norm(title) like '%' || v || '%' then 2 when position(v in doc) > 0 then 1 else 0 end) + extensions.word_similarity(v, doc) score from d, q
    where position(v in doc) > 0 or extensions.word_similarity(v, doc) > 0.45 order by score desc limit 30`;
  return rows.flatMap((r) => by.get(r.id) ?? []);
}
