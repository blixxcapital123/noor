// Demonstração hospedada (Vercel + Supabase), executada no build.
// 1ª vez: guarda as migrations em app_private.pending_sql, para o dono do banco revisar e aplicar. Depois de aplicadas: roda o seed.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import postgres from 'postgres';
if (!process.env.DEMO_HOSTED) process.exit(0); const dir = path.resolve(import.meta.dirname, '../supabase/migrations'), sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, onnotice() {} });
const done = new Set((await sql`select name from app_private.migrations`).map((r) => r.name)), todo = fs.readdirSync(dir).filter((f) => f.endsWith('.sql') && !done.has(f)).sort();
for (const f of todo) await sql`insert into app_private.pending_sql (name, body) values (${f}, ${fs.readFileSync(path.join(dir, f), 'utf8')}) on conflict (name) do update set body = excluded.body`;
await sql.end(); if (todo.length) console.log('migrations aguardando aplicação:', todo.join(', ')); else execFileSync('node', [path.join(import.meta.dirname, 'seed.mjs')], { stdio: 'inherit' });
