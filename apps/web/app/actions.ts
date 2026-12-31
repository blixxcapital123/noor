"use server";
import { redirect } from "next/navigation"; import { revalidatePath } from "next/cache"; import { z } from "zod"; import { auth } from "@/lib/auth"; import { sys } from "@/lib/db"; import { allow, clientIp } from "@/lib/rate"; import { clearCookie, setSigned } from "@/lib/session"; import { hashSecret, verifySecret } from "@/lib/crypto"; import { getViewer, guardianUnlocked, registerDevice, requireGuardian, requireViewer } from "@/lib/viewer"; import { gateway, subscribe } from "@/lib/payments";
/** `go`: para onde o navegador deve ir depois da ação (navegação completa, feita pelo formulário). */
export type State = { error?: string; ok?: string; go?: string } | null;
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim(); const uuid = (v: string) => z.string().uuid().parse(v);
const safeBack = (b: string) => (/^\/(?!\/)[\w\-/?=&.%]*$/.test(b) ? b : "/responsaveis");
const Cred = z.object({ email: z.string().trim().toLowerCase().email("Informe um e-mail válido.").max(200), password: z.string().min(8, "A senha precisa de pelo menos 8 caracteres.").max(200) });

export async function signUp(_: State, f: FormData): Promise<State> {
  const r = Cred.extend({ full_name: z.string().trim().min(2, "Informe seu nome.").max(120) }).safeParse({ email: f.get("email"), password: f.get("password"), full_name: f.get("full_name") }); if (!r.success) return { error: r.error.issues[0].message };
  if (f.get("terms") !== "on") return { error: "É preciso ser maior de 18 anos e aceitar os termos para criar a conta." }; if (!(await allow("up:" + (await clientIp()), 10, 3600))) return { error: "Muitas tentativas. Aguarde alguns minutos." };
  const x = await auth().signUp(r.data.email, r.data.password, { full_name: r.data.full_name, terms: "true" }); if (x.error !== undefined) return { error: x.error };
  // período de teste configurável no plano; não pede cartão
  await sys()`insert into subscriptions (household_id, plan_id, status, current_period_end) select u.household_id, p.id, 'trialing', now() + make_interval(days => p.trial_days) from users u, plans p where u.id = ${x.userId} and p.slug = 'familia' and p.trial_days > 0 on conflict (household_id) do nothing`;
  await registerDevice(x.userId); return { go: "/boas-vindas" };
}
export async function signIn(_: State, f: FormData): Promise<State> {
  const r = Cred.extend({ password: z.string().min(1, "Informe a senha.") }).safeParse(Object.fromEntries(f)); if (!r.success) return { error: r.error.issues[0].message };
  if (!(await allow("in:" + r.data.email, 8, 900)) || !(await allow("in-ip:" + (await clientIp()), 40, 900))) return { error: "Muitas tentativas. Aguarde 15 minutos." };
  const x = await auth().signIn(r.data.email, r.data.password); if (x.error !== undefined) return { error: x.error }; await clearCookie("noor_p", "noor_g"); await registerDevice(x.userId); return { go: "/perfis" };
}
export async function signOut(): Promise<State> { const v = await getViewer(); if (v) await sys()`update devices set revoked_at = now() where id = ${v.deviceId}`; await auth().signOut(); await clearCookie("noor_p", "noor_g", "noor_d"); return { go: "/" }; }

export async function setupFamily(_: State, f: FormData): Promise<State> {
  const v = await requireViewer(); const pin = s(f, "pin"); if (!/^\d{4,6}$/.test(pin)) return { error: "O PIN precisa ter de 4 a 6 números." };
  const [has] = await sys()`select 1 from household_pins where household_id = ${v.householdId}`; if (has) return { error: "O PIN já foi criado. Troque-o na área dos pais." };
  const p = await saveProfile(v.householdId, null, f, v.sub?.max_profiles ?? 2); if (p) return p;
  await sys()`insert into household_pins (household_id, pin_hash) values (${v.householdId}, ${await hashSecret(pin)})`; return { go: "/perfis" };
}
export async function unlock(_: State, f: FormData): Promise<State> {
  const v = await requireViewer(); if (!(await allow("pin:" + v.householdId, 6, 900))) return { error: "Muitas tentativas. Aguarde 15 minutos." };
  const [p] = await sys()`select pin_hash from household_pins where household_id = ${v.householdId}`; if (!p) return { go: "/boas-vindas" }; if (!(await verifySecret(s(f, "pin"), p.pin_hash))) return { error: "PIN incorreto." };
  await setSigned("noor_g", { hid: v.householdId }, 60 * 20); return { go: safeBack(s(f, "volta")) };
}
export async function resetPin(_: State, f: FormData): Promise<State> {
  const v = await requireViewer(); if (!(await allow("pwr:" + v.userId, 6, 900))) return { error: "Muitas tentativas. Aguarde 15 minutos." }; if (!(await auth().verifyPassword(v.email, s(f, "password")))) return { error: "Senha da conta incorreta." };
  if (!/^\d{4,6}$/.test(s(f, "pin"))) return { error: "O PIN precisa ter de 4 a 6 números." }; await sys()`insert into household_pins (household_id, pin_hash) values (${v.householdId}, ${await hashSecret(s(f, "pin"))}) on conflict (household_id) do update set pin_hash = excluded.pin_hash, updated_at = now()`; return { ok: "PIN atualizado." };
}
export async function lock(): Promise<State> { await clearCookie("noor_g"); return { go: "/perfis" }; }
export async function chooseProfile(f: FormData): Promise<State> {
  const v = await requireViewer(), p = v.profiles.find((x) => x.id === f.get("id")); if (!p) return { go: "/perfis" }; if (p.kind === "guardian" && !(await guardianUnlocked(v))) return { go: "/pin?volta=/perfis" }; await setSigned("noor_p", { pid: p.id }, 60 * 60 * 24 * 90); return { go: "/inicio" };
}
const ProfileIn = z.object({ name: z.string().trim().min(1, "Dê um nome ao perfil.").max(24, "Use até 24 letras."), avatar_id: z.string().max(30), kind: z.enum(["baby", "kid", "explorer", "preteen", "guardian"]) });
async function saveProfile(hid: string, id: string | null, f: FormData, max: number): Promise<State> {
  const r = ProfileIn.safeParse(Object.fromEntries(f)); if (!r.success) return { error: r.error.issues[0].message }; const d = r.data, sql = sys(); const [a] = await sql`select 1 from avatars where id = ${d.avatar_id}`; if (!a) return { error: "Escolha um avatar." };
  if (id) { await sql`update profiles set ${sql(d)} where id = ${uuid(id)} and household_id = ${hid}`; return null; }
  return sql.begin(async (tx) => { await tx`select 1 from households where id = ${hid} for update`; const [{ n }] = await tx`select count(*)::int n from profiles where household_id = ${hid}`; if (n >= max) return { error: `Seu plano permite até ${max} perfis.` }; const [p] = await tx`insert into profiles ${tx({ ...d, household_id: hid })} returning id`; await tx`insert into parental_controls (profile_id) values (${p.id})`; return null; });
}
export async function upsertProfile(_: State, f: FormData): Promise<State> { const v = await requireGuardian("/responsaveis/perfis"); const e = await saveProfile(v.householdId, s(f, "id") || null, f, v.sub?.max_profiles ?? 1); if (e) return e; revalidatePath("/responsaveis", "layout"); return { go: "/responsaveis/perfis" }; }
export async function deleteProfile(f: FormData): Promise<State> { const v = await requireGuardian("/responsaveis/perfis"); await sys()`delete from profiles where id = ${uuid(s(f, "id"))} and household_id = ${v.householdId}`; return { go: "/responsaveis/perfis" }; }

const time = z.string().regex(/^\d\d:\d\d$/).nullable();
export async function saveControls(_: State, f: FormData): Promise<State> {
  const v = await requireGuardian(), id = uuid(s(f, "id")); if (!v.profiles.some((p) => p.id === id)) return { error: "Perfil não encontrado." }; const n = (k: string) => (s(f, k) ? Number(s(f, k)) : null);
  const r = z.object({ daily_limit_min: z.number().int().min(5).max(1440).nullable(), allowed_from: time, allowed_to: time, max_rating: z.number().int().refine((x) => [0, 6, 10, 12, 14].includes(x)).nullable() }).safeParse({ daily_limit_min: n("daily_limit_min"), allowed_from: s(f, "allowed_from") || null, allowed_to: s(f, "allowed_to") || null, max_rating: n("max_rating") });
  if (!r.success) return { error: "Confira os valores: o limite diário vai de 5 a 1440 minutos." }; if (!r.data.allowed_from !== !r.data.allowed_to) return { error: "Preencha o início e o fim do horário permitido." };
  const d = { ...r.data, autoplay: f.get("autoplay") === "on", bedtime_mode: f.get("bedtime_mode") === "on" }, genres = f.getAll("genres").map(String).map(uuid), titles = f.getAll("titles").map(String).map(uuid);
  await sys().begin(async (tx) => { await tx`insert into parental_controls ${tx({ profile_id: id, ...d })} on conflict (profile_id) do update set ${tx({ ...d, updated_at: new Date() })}`; await tx`delete from parental_blocks where profile_id = ${id}`; const rows = [...genres.map((g) => ({ profile_id: id, genre_id: g, title_id: null })), ...titles.map((t) => ({ profile_id: id, genre_id: null, title_id: t }))]; if (rows.length) await tx`insert into parental_blocks ${tx(rows)}`; });
  revalidatePath("/", "layout"); return { ok: "Regras salvas. Já estão valendo." };
}
export async function revokeDevice(f: FormData) { const v = await requireGuardian("/responsaveis/dispositivos"), id = uuid(s(f, "id")); await sys().begin(async (tx) => { await tx`update devices set revoked_at = now() where id = ${id} and household_id = ${v.householdId}`; await tx`update playback_sessions set ended_at = now(), end_reason = 'device_revoked' where device_id = ${id} and household_id = ${v.householdId} and ended_at is null`; }); revalidatePath("/responsaveis/dispositivos"); }
export async function endSession(f: FormData) { const v = await requireGuardian("/responsaveis/dispositivos"); await sys()`update playback_sessions set ended_at = now(), end_reason = 'remote_end' where id = ${uuid(s(f, "id"))} and household_id = ${v.householdId} and ended_at is null`; revalidatePath("/responsaveis/dispositivos"); }
export async function changePlan(_: State, f: FormData): Promise<State> {
  const v = await requireGuardian("/responsaveis/assinatura"); if (!(await allow("pay:" + v.householdId, 10, 3600))) return { error: "Muitas tentativas. Aguarde um pouco." };
  const r = z.object({ plan: z.string().uuid(), interval: z.enum(["month", "year"]), method: z.enum(["card", "pix", "pix_auto"]) }).safeParse(Object.fromEntries(f)); if (!r.success) return { error: "Escolha um plano e a forma de pagamento." };
  const x = await subscribe(v.householdId, r.data.plan, r.data.interval, r.data.method, s(f, "coupon") || null); if ("error" in x) return { error: x.error }; revalidatePath("/", "layout"); return { ok: x.status === "succeeded" ? "Plano ativado (simulação: nenhuma cobrança foi feita)." : "Pix simulado criado. O plano ativa quando o pagamento for confirmado." };
}
export async function confirmDemoPix(f: FormData) { const v = await requireGuardian("/responsaveis/assinatura"); if (!gateway().demo) return; const [p] = await sys()`select p.gateway_ref from payments p join invoices i on i.id = p.invoice_id where p.id = ${uuid(s(f, "id"))} and i.household_id = ${v.householdId} and p.status = 'pending' and p.is_demo`; if (p) await (await import("@/lib/payments")).applyEvent("demo", { ref: p.gateway_ref, status: "succeeded" }); revalidatePath("/", "layout"); }
export async function toggleCancel(f: FormData) { const v = await requireGuardian("/responsaveis/assinatura"), c = f.get("cancel") === "1"; await sys()`update subscriptions set cancel_at_period_end = ${c}, canceled_at = ${c ? new Date() : null} where household_id = ${v.householdId}`; revalidatePath("/responsaveis/assinatura"); }
export async function toggleReport(f: FormData) { const v = await requireGuardian("/responsaveis/conta"); await sys()`update households set weekly_report = ${f.get("on") === "1"} where id = ${v.householdId}`; revalidatePath("/responsaveis/conta"); }
export async function deleteAccount(_: State, f: FormData): Promise<State> {
  const v = await requireGuardian("/responsaveis/conta"); if (v.role !== "customer") return { error: "Contas da equipe são removidas por um administrador." }; if (!(await allow("pwr:" + v.userId, 6, 900)) || !(await auth().verifyPassword(v.email, s(f, "password")))) return { error: "Senha incorreta." };
  await sys().begin(async (tx) => { await tx`select app_private.delete_user(${v.userId})`; await tx`delete from households where id = ${v.householdId}`; }); await auth().signOut(); await clearCookie("noor_p", "noor_g", "noor_d"); return { go: "/?conta=excluida" };
}
export async function sendTicket(_: State, f: FormData): Promise<State> {
  const v = await getViewer(); if (!(await allow("tk:" + (v?.householdId ?? (await clientIp())), 5, 3600))) return { error: "Recebemos várias mensagens suas. Tente mais tarde." };
  const r = z.object({ kind: z.enum(["help", "content_report", "takedown", "privacy"]), message: z.string().trim().min(5, "Conte um pouco mais (mínimo de 5 letras).").max(4000), contact_email: z.string().trim().email("Informe um e-mail válido para resposta.") }).safeParse({ kind: f.get("kind"), message: f.get("message"), contact_email: f.get("contact_email") || v?.email }); if (!r.success) return { error: r.error.issues[0].message };
  const slug = s(f, "titulo"); await sys()`insert into support_tickets ${sys()({ ...r.data, household_id: v?.householdId ?? null })}`; if (slug) await sys()`update support_tickets set title_id = (select id from titles where slug = ${slug}) where id = (select id from support_tickets where contact_email = ${r.data.contact_email} order by created_at desc limit 1)`; return { ok: "Mensagem recebida. Nossa equipe vai responder por e-mail." };
}
