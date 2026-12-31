import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { env } from "./env"; import { sys } from "./db"; import { hashSecret, verifySecret } from "./crypto"; import { clearCookie, getSigned, setSigned } from "./session";
type Result = { userId: string; error?: undefined } | { userId?: undefined; error: string };
export interface AuthProvider {
  signUp(email: string, password: string, meta: { full_name: string; terms: string }): Promise<Result>;
  signIn(email: string, password: string): Promise<Result>; signOut(): Promise<void>; currentUserId(): Promise<string | null>;
  verifyPassword(email: string, password: string): Promise<boolean>;
}
const local: AuthProvider = {
  async signUp(email, password, meta) {
    const hash = await hashSecret(password);
    const [u] = await sys()`select app_private.local_sign_up(${email}, ${hash}, ${sys().json(meta)}) id`;
    if (!u.id) return { error: "Não foi possível criar a conta com esses dados. Se você já tem cadastro, entre." };
    await setSigned("noor_s", { sub: u.id }, 60 * 60 * 24 * 14); return { userId: u.id };
  },
  async signIn(email, password) {
    const [u] = await sys()`select * from app_private.local_credentials(${email})`;
    // compara sempre, para não revelar pelo tempo se o e-mail existe
    const ok = await verifySecret(password, u?.encrypted_password ?? "s1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
    if (!u || !ok) return { error: "E-mail ou senha incorretos." };
    await setSigned("noor_s", { sub: u.id }, 60 * 60 * 24 * 14); return { userId: u.id };
  },
  async verifyPassword(email, password) { const [u] = await sys()`select encrypted_password from app_private.local_credentials(${email})`; return !!u && verifySecret(password, u.encrypted_password); },
  signOut: () => clearCookie("noor_s"),
  async currentUserId() { return (await getSigned("noor_s"))?.sub ?? null; },
};
async function client(persist = true) {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: {
    getAll: () => (persist ? store.getAll() : []), setAll: (all) => { if (persist) try { all.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* Server Component: o middleware renova */ } } } });
}
/** Adaptador do Supabase Auth. Depende de projeto configurado (NEXT_PUBLIC_SUPABASE_*). */
const supabase: AuthProvider = {
  async signUp(email, password, meta) {
    const { data, error } = await (await client()).auth.signUp({ email, password, options: { data: meta } });
    if (error || !data.user) return { error: "Não foi possível criar a conta com esses dados." };
    if (!data.session) return { error: "Quase lá! Confirme o cadastro pelo link enviado ao seu e-mail." };
    return { userId: data.user.id };
  },
  async signIn(email, password) { const { data, error } = await (await client()).auth.signInWithPassword({ email, password }); return error ? { error: "E-mail ou senha incorretos." } : { userId: data.user.id }; },
  async verifyPassword(email, password) { return !(await (await client(false)).auth.signInWithPassword({ email, password })).error; },
  async signOut() { await (await client()).auth.signOut(); },
  async currentUserId() { return (await (await client()).auth.getUser()).data.user?.id ?? null; },
};
export const auth = (): AuthProvider => (env().AUTH_PROVIDER === "supabase" ? supabase : local);
