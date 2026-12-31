import { readImage } from "@/lib/storage";
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) { const b = await readImage((await params).file); return b ? new Response(new Uint8Array(b), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable" } }) : new Response(null, { status: 404 }); }
