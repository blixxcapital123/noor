// Origem de vídeo HLS, separada da aplicação. Só entrega arquivos com token assinado e dentro da validade.
// Em produção, coloque uma CDN na frente ou troque por Mux/Cloudflare Stream (VIDEO_PROVIDER).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createHmac, timingSafeEqual } from 'node:crypto';
try { process.loadEnvFile(path.resolve(import.meta.dirname, '../../.env')) } catch {}
const secret = process.env.VIDEO_SIGNING_SECRET; if (!secret || secret.length < 32) { console.error('VIDEO_SIGNING_SECRET ausente'); process.exit(1) }
const root = path.resolve(process.env.VIDEO_DIR ?? path.join(import.meta.dirname, 'media')), port = +(process.env.VIDEO_PORT ?? 4000), allowed = process.env.APP_URL ?? 'http://localhost:3000';
const types = { '.m3u8': 'application/vnd.apple.mpegurl', '.ts': 'video/mp2t', '.m4s': 'video/iso.segment', '.mp4': 'video/mp4', '.vtt': 'text/vtt; charset=utf-8', '.aac': 'audio/aac' };
export function verify(token, now = Date.now() / 1000) {
  const [p, sig] = token.split('.'); if (!p || !sig) return null; const mac = createHmac('sha256', secret).update(p).digest(), got = Buffer.from(sig, 'base64url');
  if (mac.length !== got.length || !timingSafeEqual(mac, got)) return null; const [asset, exp] = Buffer.from(p, 'base64url').toString().split('|'); return +exp > now && /^[\w-]+$/.test(asset) ? asset : null;
}
http.createServer((req, res) => {
  const end = (c, t = '') => { res.writeHead(c, { 'content-type': 'text/plain' }); res.end(t) };
  res.setHeader('access-control-allow-origin', allowed); res.setHeader('vary', 'origin'); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('cross-origin-resource-policy', 'cross-origin');
  if (req.method === 'OPTIONS') { res.setHeader('access-control-allow-headers', 'range'); return end(204) } if (!['GET', 'HEAD'].includes(req.method)) return end(405); if (req.url === '/health') return end(200, 'ok');
  const m = req.url.split('?')[0].match(/^\/v\/([\w.-]+)\/([\w./-]+)$/); if (!m) return end(404); const asset = verify(m[1]); if (!asset) return end(403, 'link expirado ou inválido');
  const dir = path.join(root, asset), file = path.normalize(path.join(dir, m[2])); if (!file.startsWith(dir + path.sep)) return end(404); const type = types[path.extname(file)]; if (!type) return end(404);
  fs.stat(file, (e, s) => { if (e || !s.isFile()) return end(404); res.writeHead(200, { 'content-type': type, 'content-length': s.size, 'cache-control': 'private, max-age=300' }); req.method === 'HEAD' ? res.end() : fs.createReadStream(file).pipe(res) });
}).listen(port, () => console.log(`vídeo em http://localhost:${port}`));
