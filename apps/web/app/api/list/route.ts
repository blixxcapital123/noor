import { z } from "zod"; import { asUser } from "@/lib/db"; import { apiProfile, fail } from "@/lib/api";
const In = z.object({ kind: z.enum(["watchlist", "favorite"]), titleId: z.string().uuid(), on: z.boolean() });
export async function POST(req: Request) {
  const p = await apiProfile(req); if (p instanceof Response) return p; const r = In.safeParse(await req.json().catch(() => null)); if (!r.success) return fail(400, "invalid"); const { kind, titleId, on } = r.data;
  await asUser(p.viewer.userId, async (tx) => { const t = tx(kind === "favorite" ? "favorites" : "watchlists"); if (on) await tx`insert into ${t} (profile_id, title_id) select ${p.profile.id}, id from titles where id = ${titleId} on conflict do nothing`; else await tx`delete from ${t} where profile_id = ${p.profile.id} and title_id = ${titleId}`; }); return Response.json({ ok: true });
}
