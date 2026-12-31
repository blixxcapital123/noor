import "server-only";
import { z } from "zod";
const schema = z.object({
  DATABASE_URL: z.string().min(1), SESSION_SECRET: z.string().min(32), VIDEO_SIGNING_SECRET: z.string().min(32), CRON_SECRET: z.string().min(32),
  APP_URL: z.string().url().default("http://localhost:3000"), AUTH_PROVIDER: z.enum(["local", "supabase"]).default("local"),
  VIDEO_PROVIDER: z.enum(["local", "mux"]).default("local"), VIDEO_ORIGIN_URL: z.union([z.literal("self"), z.string().url()]).default("http://localhost:4000"),
  MUX_SIGNING_KEY_ID: z.string().optional(), MUX_SIGNING_PRIVATE_KEY: z.string().optional(),
  DEMO_HOSTED: z.enum(["0", "1"]).default("0"),
  GEO_HEADER: z.string().optional(), DEFAULT_COUNTRY: z.string().length(2).default("BR"), PAYMENT_GATEWAY: z.enum(["demo"]).default("demo"), UPLOAD_DIR: z.string().default("./uploads"),
});
let cached: z.infer<typeof schema> | undefined;
export function env() {
  if (cached) return cached;
  const r = schema.safeParse(process.env);
  if (!r.success) throw new Error("Configuração inválida: " + r.error.issues.map((i) => i.path.join(".")).join(", ") + ". Veja .env.example.");
  return (cached = r.data);
}
