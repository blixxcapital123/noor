import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
/** Só renova a sessão do Supabase. A autorização é feita no servidor, em cada página e rota. */
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  if (process.env.AUTH_PROVIDER !== "supabase") return res;
  const s = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: { getAll: () => req.cookies.getAll(),
    setAll(all) { all.forEach((c) => req.cookies.set(c.name, c.value)); res = NextResponse.next({ request: req }); all.forEach((c) => res.cookies.set(c.name, c.value, c.options)); } } });
  await s.auth.getUser(); return res;
}
export const config = { matcher: ["/((?!_next/|art/|icons/|.*\\.(?:webp|png|svg|ico|js|webmanifest)$).*)"] };
