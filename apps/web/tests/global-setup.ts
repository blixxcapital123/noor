// Os testes de banco rodam em TEST_DATABASE_URL, recriado do zero. Nunca no banco de desenvolvimento.
import { execFileSync } from "node:child_process"; import path from "node:path"; import postgres from "postgres";
export default async function () {
  const root = path.resolve(import.meta.dirname, "../../.."); try { process.loadEnvFile(path.join(root, ".env")); } catch { /* CI define as variáveis */ }
  const url = process.env.TEST_DATABASE_URL; if (!url) throw new Error("Defina TEST_DATABASE_URL (ex.: postgres://noor:noor@127.0.0.1:5432/noor_test)");
  if (!new URL(url).pathname.endsWith("_test")) throw new Error("O banco de teste precisa terminar em _test");
  const sql = postgres(url, { max: 1, onnotice: () => {} }); await sql.unsafe("drop schema if exists public, auth, extensions, app_private cascade; create schema public;"); await sql.end();
  execFileSync("node", [path.join(root, "scripts/db.mjs"), "setup"], { env: { ...process.env, DATABASE_URL: url, AUTH_PROVIDER: "local" }, stdio: "pipe" });
  Object.assign(process.env, { DATABASE_URL: url, SESSION_SECRET: "s".repeat(40), VIDEO_SIGNING_SECRET: "v".repeat(40), CRON_SECRET: "c".repeat(40), VIDEO_PROVIDER: "local", PAYMENT_GATEWAY: "demo" });
}
