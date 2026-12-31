import "server-only"; import { currentProfile, getViewer, subscriptionGrantsAccess } from "./viewer"; import { sameOrigin } from "./rate";
export const fail = (status: number, reason: string) => Response.json({ ok: false, reason }, { status });
/** Autenticação das rotas REST: sessão + perfil + assinatura + origem. */
export async function apiProfile(req?: Request) {
  if (req && !(await sameOrigin(req))) return fail(403, "origin"); const viewer = await getViewer(); if (!viewer) return fail(401, "device_revoked"); const profile = await currentProfile(viewer); if (!profile) return fail(409, "no_profile"); if (!subscriptionGrantsAccess(viewer.sub)) return fail(402, "subscription"); return { viewer, profile };
}
