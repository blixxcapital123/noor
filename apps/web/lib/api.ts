import "server-only"; import { currentProfile, getGuest, getViewer, subscriptionGrantsAccess } from "./viewer"; import { sameOrigin } from "./rate";
export const fail = (status: number, reason: string) => Response.json({ ok: false, reason }, { status });
/** Autenticação das rotas REST: sessão + perfil + assinatura + origem. */
export async function apiProfile(req?: Request, allowGuest = false) {
  if (req && !(await sameOrigin(req))) return fail(403, "origin"); const viewer = await getViewer(); if (!viewer && allowGuest) { const g = await getGuest(); if (g?.profiles[0]) return { viewer: g, profile: g.profiles[0] }; } if (!viewer) return fail(401, "device_revoked"); const profile = await currentProfile(viewer); if (!profile) return fail(409, "no_profile"); if (!subscriptionGrantsAccess(viewer.sub)) return fail(402, "subscription"); return { viewer, profile };
}
