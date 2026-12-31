import "server-only";
import { cache } from "react"; import { headers } from "next/headers"; import { redirect } from "next/navigation";
import { auth } from "./auth"; import { asUser, sys } from "./db"; import { env } from "./env"; import { getSigned, setSigned } from "./session";
export type ProfileKind = "baby" | "kid" | "explorer" | "preteen" | "guardian";
export type Profile = { id: string; name: string; kind: ProfileKind; avatar_id: string; image_url: string };
export type Sub = { id: string; status: string; current_period_end: Date; interval: string; cancel_at_period_end: boolean; is_demo: boolean; plan_id: string; plan_slug: string; plan_name: string; max_streams: number; max_profiles: number; max_height: number; price_month_cents: number; price_year_cents: number };
export type Role = "customer" | "admin" | "editor" | "legal" | "commercial" | "finance" | "support";
export const KIND_LABEL: Record<ProfileKind, string> = { baby: "Bebê · 0 a 3 anos", kid: "Infantil · 4 a 6 anos", explorer: "Explorador · 7 a 9 anos", preteen: "Pré-adolescente · 10 a 12 anos", guardian: "Responsável" };
/** Regra única de acesso por assinatura (inadimplência tem 5 dias de carência). */
export function subscriptionGrantsAccess(s: { status: string; current_period_end: Date } | null | undefined, now = new Date()) {
  if (!s) return false; const end = +new Date(s.current_period_end);
  if (s.status === "trialing" || s.status === "active" || s.status === "canceled") return end > +now;
  return s.status === "past_due" && end + 5 * 864e5 > +now;
}
export function deviceType(ua: string): "web" | "mobile" | "tablet" | "tv" {
  if (/SMART-TV|SmartTV|Tizen|Web0S|webOS|GoogleTV|Android TV|AFT[A-Z]|BRAVIA|AppleTV/i.test(ua)) return "tv";
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return "tablet"; return /Mobi|iPhone/i.test(ua) ? "mobile" : "web";
}
const deviceName = (ua: string) => `${/Edg/.test(ua) ? "Edge" : /Firefox/.test(ua) ? "Firefox" : /Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Navegador"} · ${/Windows/.test(ua) ? "Windows" : /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Tizen/.test(ua) ? "Samsung TV" : /web0s/i.test(ua) ? "LG TV" : "Linux"}`;
export async function requestContext() {
  const h = await headers(), g = env().GEO_HEADER; const c = g ? h.get(g)?.toUpperCase() : env().DEFAULT_COUNTRY;
  return { country: c && /^[A-Z]{2}$/.test(c) ? c : "ZZ", device: deviceType(h.get("user-agent") ?? "") };   // ZZ = desconhecido → não casa com contrato territorial
}
export async function registerDevice(userId: string) {
  const ua = (await headers()).get("user-agent") ?? "";
  const [d] = await sys()`insert into devices (household_id, name, type) select household_id, ${deviceName(ua)}, ${deviceType(ua)} from users where id = ${userId} returning id`;
  await setSigned("noor_d", { did: d.id, uid: userId }, 60 * 60 * 24 * 180); return d.id as string;
}
export const getViewer = cache(async () => {
  const uid = await auth().currentUserId(); if (!uid) return null;
  const d = await getSigned("noor_d");
  const row = await asUser(uid, async (tx) => {
    const [u] = await tx`select id, email, full_name, role, household_id, is_demo from users where id = ${uid}`; if (!u) return null;
    const [dev] = d?.uid === uid ? await tx`select id, revoked_at from devices where id = ${d.did}` : [];
    const [sub] = await tx<Sub[]>`select s.id, s.status, s.current_period_end, s.interval, s.cancel_at_period_end, s.is_demo, s.plan_id, p.slug plan_slug, p.name plan_name, p.max_streams, p.max_profiles, p.max_height, p.price_month_cents, p.price_year_cents from subscriptions s join plans p on p.id = s.plan_id where s.household_id = ${u.household_id}`;
    const profiles = await tx<Profile[]>`select p.id, p.name, p.kind, p.avatar_id, a.image_url from profiles p join avatars a on a.id = p.avatar_id where p.household_id = ${u.household_id} order by p.kind = 'guardian', p.created_at`;
    return { userId: uid, email: u.email as string, name: u.full_name as string | null, role: u.role as Role, householdId: u.household_id as string, deviceId: dev && !dev.revoked_at ? (dev.id as string) : null, sub: sub ?? null, profiles: [...profiles] };
  });
  return row?.deviceId ? { ...row, deviceId: row.deviceId, guest: false } : null;   // dispositivo revogado = desconectado
});
export type Viewer = NonNullable<Awaited<ReturnType<typeof getViewer>>>;
/** Visitante da demonstração hospedada (DEMO_HOSTED=1): navega e assiste sem conta. Só `requireProfile` e as rotas de reprodução o aceitam; área dos pais, listas, contas e Studio continuam exigindo login. */
export const guestMode = () => env().DEMO_HOSTED === "1";
export const getGuest = cache(async (): Promise<Viewer | null> => {
  if (!guestMode()) return null; const sql = sys();
  const [u] = await sql`select id, email, full_name, role, household_id from users where email = 'visitante@noor.local' and is_demo and role = 'customer'`; if (!u) return null;
  const [sub] = await sql<Sub[]>`select s.id, s.status, s.current_period_end, s.interval, s.cancel_at_period_end, s.is_demo, s.plan_id, p.slug plan_slug, p.name plan_name, p.max_streams, p.max_profiles, p.max_height, p.price_month_cents, p.price_year_cents from subscriptions s join plans p on p.id = s.plan_id where s.household_id = ${u.household_id}`;
  const profiles = await sql<Profile[]>`select p.id, p.name, p.kind, p.avatar_id, a.image_url from profiles p join avatars a on a.id = p.avatar_id where p.household_id = ${u.household_id}`; const d = await getSigned("noor_d");
  return { userId: u.id, email: u.email, name: u.full_name, role: u.role, householdId: u.household_id, deviceId: d?.uid === u.id ? d!.did : "", sub: sub ?? null, profiles: [...profiles], guest: true };
});
export async function requireViewer(): Promise<Viewer> { return (await getViewer()) ?? redirect("/entrar"); }
export const guardianUnlocked = async (v: Viewer) => (await getSigned("noor_g"))?.hid === v.householdId;
export async function currentProfile(v: Viewer) { const p = await getSigned("noor_p"); return v.profiles.find((x) => x.id === p?.pid) ?? null; }
/** Assinante com perfil escolhido e acesso ativo */
export async function requireProfile() {
  const real = await getViewer(), guest = real ? null : await getGuest(); if (guest?.profiles[0]) return { viewer: guest, profile: guest.profiles[0] };
  const viewer = real ?? redirect("/entrar"); if (!subscriptionGrantsAccess(viewer.sub)) redirect("/responsaveis/assinatura?motivo=acesso");
  return { viewer, profile: (await currentProfile(viewer)) ?? redirect("/perfis") };
}
export async function requireGuardian(back = "/responsaveis") { const v = await requireViewer(); if (!(await guardianUnlocked(v))) redirect(`/pin?volta=${encodeURIComponent(back)}`); return v; }
export async function requireStaff() { const v = await requireViewer(); if (v.role === "customer") redirect("/perfis"); return v; }
