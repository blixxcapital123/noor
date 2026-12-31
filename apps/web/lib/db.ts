import "server-only";
import postgres from "postgres";
import { env } from "./env";
const g = globalThis as unknown as { __noorSql?: postgres.Sql };
/** Conexão de sistema (ignora RLS). Use só em regras de backend: autenticação, reprodução, faturamento. */
export const sys = (): postgres.Sql => (g.__noorSql ??= postgres(env().DATABASE_URL, { max: process.env.VERCEL ? 3 : 10, prepare: !env().DATABASE_URL.includes(":6543"), onnotice: () => {}, types: { date: { to: 1082, from: [1082], serialize: (v: string) => v, parse: (v: string) => v } } }));
export type Tx = postgres.TransactionSql;
/** Executa como o usuário autenticado: todas as consultas passam pelas políticas de RLS. */
export function asUser<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return sys().begin(async (tx) => {
    await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: userId, role: "authenticated" })}, true)`;
    await tx`set local role authenticated`;
    return fn(tx);
  }) as Promise<T>;
}
