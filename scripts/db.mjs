// Aplica migrations em ordem, uma única vez. `setup` inclui o shim local do schema auth.
import fs from 'node:fs'; import path from 'node:path'; import postgres from 'postgres';
const url = process.env.DATABASE_URL; if (!url) { console.error('Defina DATABASE_URL no .env'); process.exit(1) }
const sql = postgres(url, { max: 1, onnotice: () => {} }), root = path.resolve(import.meta.dirname, '..');
try {
  if (process.argv[2] === 'setup') {
    if (process.env.AUTH_PROVIDER === 'supabase') throw new Error('setup é só para banco local; no Supabase use db:migrate');
    await sql.unsafe(fs.readFileSync(root + '/supabase/local/00_shim.sql', 'utf8'));
  }
  await sql`create schema if not exists app_private`; await sql`create table if not exists app_private.migrations (name text primary key, applied_at timestamptz default now())`;
  const done = new Set((await sql`select name from app_private.migrations`).map(r => r.name));
  for (const f of fs.readdirSync(root + '/supabase/migrations').filter(f => f.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    await sql.begin(async t => { await t.unsafe(fs.readFileSync(`${root}/supabase/migrations/${f}`, 'utf8')); await t`insert into app_private.migrations (name) values (${f})` }); console.log('aplicada', f);
  }
  console.log('banco em dia');
} catch (e) { console.error(e.message, e.where ?? ''); process.exitCode = 1 } finally { await sql.end() }
