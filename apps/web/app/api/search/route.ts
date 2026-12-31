import { searchTitles } from "@/lib/catalog"; import { apiProfile } from "@/lib/api";
export async function GET(req: Request) { const p = await apiProfile(); if (p instanceof Response) return p; return Response.json({ items: await searchTitles(new URL(req.url).searchParams.get("q") ?? "") }, { headers: { "cache-control": "private, no-store" } }); }
