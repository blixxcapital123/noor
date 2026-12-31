import "server-only"; import { sys } from "./db"; import { videoProvider } from "./video"; import { localClock, timeBlock } from "./limits"; import { subscriptionGrantsAccess } from "./viewer"; import { allowedUrl } from "./importer/hosts";
export type PlayInput = { householdId: string; profileId: string; deviceId: string; titleId: string; episodeId: string | null; country: string; device: string; kind?: "main" | "trailer"; guest?: boolean };
const LIVE = "45 seconds";
async function timeRules(profileId: string) {
  const [r] = await sys()`select pc.daily_limit_min, pc.allowed_from, pc.allowed_to, pc.bedtime_mode, coalesce(pc.autoplay, true) autoplay, h.timezone from profiles p join households h on h.id = p.household_id left join parental_controls pc on pc.profile_id = p.id where p.id = ${profileId}`;
  const clock = localClock(r.timezone); const [s] = await sys()`select seconds from screen_time where profile_id = ${profileId} and day = ${clock.day}`;
  return { r, clock, block: timeBlock(r as never, s?.seconds ?? 0, clock.minutes) };
}
/** Única porta para obter um link de vídeo. Todas as travas (assinatura, licença, idade, horário, telas) ficam aqui, no servidor. */
export async function startPlayback(i: PlayInput) {
  const sql = sys(); const kind = i.kind ?? "main"; const deny = (reason: string) => ({ ok: false as const, reason });
  const [own] = await sql`select 1 from profiles p join devices d on d.household_id = p.household_id where p.id = ${i.profileId} and p.household_id = ${i.householdId} and d.id = ${i.deviceId} and d.revoked_at is null`; if (!own) return deny("device_revoked");
  const [sub] = await sql`select s.status, s.current_period_end, p.max_streams, p.max_height from subscriptions s join plans p on p.id = s.plan_id where s.household_id = ${i.householdId}`; if (!subscriptionGrantsAccess(sub as never)) return deny("subscription");
  const [a] = await sql`select v.*, t.slug, t.tags from video_assets v join titles t on t.id = v.title_id where v.title_id = ${i.titleId} and v.episode_id is not distinct from ${i.episodeId} and v.kind = ${kind}`;
  const drm = a ? videoProvider(a.provider).drm && a.drm : false;
  const [lic] = await sql`select title_block_reason(${i.titleId}, ${i.country}, ${i.device}, ${drm}) reason, active_contract(${i.titleId}, ${i.country}, ${i.device}, ${drm}) contract, title_allowed_for_profile(${i.titleId}, ${i.profileId}) allowed`;
  if (lic.reason) return deny(lic.reason); if (!lic.allowed) return deny("parental"); if (!a || a.status !== "ready") return deny("no_video");
  if (a.provider === "external") {   // cada episódio importado responde pela própria licença, não pela da série
    if (!allowedUrl(a.provider_asset_id)) return deny("no_video"); const [x] = await sql`select contract_block_reason(c, ${i.country}, ${i.device}, 'svod', false) reason from import_items m join licensing_contracts c on c.id = m.contract_id where m.title_id = ${i.titleId} and m.episode_id is not distinct from ${i.episodeId} and m.status = 'published'`; if (!x) return deny("no_license"); if (x.reason) return deny(x.reason);
  }
  const t = await timeRules(i.profileId); if (t.block) return deny(t.block); if (t.r.bedtime_mode && !a.tags.includes("hora de dormir")) return deny("bedtime");
  const session = await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${i.householdId}, 0))`;   // evita corrida no limite de telas
    await tx`update playback_sessions set ended_at = now(), end_reason = 'replaced' where device_id = ${i.deviceId} and ended_at is null`;
    const [{ n }] = await tx`select count(*)::int n from playback_sessions where household_id = ${i.householdId} and ended_at is null and last_beat_at > now() - ${LIVE}::interval`; if (n >= sub.max_streams) return null;
    const [s] = await tx`insert into playback_sessions (household_id, profile_id, device_id, title_id, episode_id, contract_id, country) values (${i.householdId}, ${i.profileId}, ${i.deviceId}, ${i.titleId}, ${i.episodeId}, ${kind === "main" ? lic.contract : null}, ${i.country}) returning id`; return s.id as string;
  });
  if (!session) return deny("too_many_streams");
  const [h] = await sql`select position_s, completed from watch_history where profile_id = ${i.profileId} and title_id = ${i.titleId} and episode_id is not distinct from ${i.episodeId}`;
  return { ok: true as const, sessionId: session, manifest: await videoProvider(a.provider).manifest(a.provider_asset_id, session, a.duration_s), format: a.format as "hls" | "mp4" | "webm", resumeAt: kind === "main" && !i.guest && h && !h.completed ? Number(h.position_s) : 0, maxHeight: Math.min(sub.max_height, a.max_height), intro: a.intro_end_s ? { start: a.intro_start_s ?? 0, end: a.intro_end_s } : null, autoplay: t.r.autoplay && !t.r.bedtime_mode, kind };
}
export async function beat(i: { householdId: string; profileId: string; sessionId: string; position: number; duration: number; playing: boolean; ended?: boolean; country: string; guest?: boolean }) {
  const sql = sys();
  const [s] = await sql`select s.*, d.revoked_at, extract(epoch from now() - s.last_beat_at)::float gap, sb.status, sb.current_period_end from playback_sessions s left join devices d on d.id = s.device_id join subscriptions sb on sb.household_id = s.household_id where s.id = ${i.sessionId} and s.household_id = ${i.householdId} and s.profile_id = ${i.profileId}`;
  if (!s) return { ok: false, reason: "remote_end" }; if (s.ended_at) return { ok: false, reason: s.end_reason === "replaced" ? "remote_end" : s.end_reason ?? "remote_end" };
  const delta = i.playing || i.ended ? Math.round(Math.min(s.gap, 25)) : 0, t = await timeRules(i.profileId);   // o tempo é medido pelo servidor, não informado pelo cliente
  if (delta) await sql`insert into screen_time (profile_id, day, seconds) values (${i.profileId}, ${t.clock.day}, ${delta}) on conflict (profile_id, day) do update set seconds = screen_time.seconds + excluded.seconds`;
  if (s.contract_id && !i.guest) { const done = !!i.ended || (i.duration > 0 && i.position / i.duration > 0.95); await sql`insert into watch_history (profile_id, title_id, episode_id, position_s, duration_s, completed) values (${i.profileId}, ${s.title_id}, ${s.episode_id}, ${i.position}, ${i.duration}, ${done}) on conflict (profile_id, title_id, episode_id) do update set position_s = excluded.position_s, duration_s = excluded.duration_s, completed = excluded.completed, updated_at = now()`; }
  const reason = s.revoked_at ? "device_revoked" : !subscriptionGrantsAccess(s as never) ? "subscription" : (await timeRules(i.profileId)).block;
  await sql`update playback_sessions set last_beat_at = now(), watched_s = watched_s + ${delta}, ended_at = case when ${!!i.ended || !!reason} then now() end, end_reason = ${reason ?? (i.ended ? "ended" : null)} where id = ${i.sessionId}`;
  return reason ? { ok: false, reason } : { ok: true };
}
