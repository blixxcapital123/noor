/** Lista fechada de endereços que o Importador pode ler e tocar. Vale para o servidor (evita acesso à rede interna) e para a política de segurança do navegador. */
export const HOSTS = ["archive.org", "*.archive.org", "commons.wikimedia.org", "upload.wikimedia.org", "thumb.wikimedia.org", "studio.blender.org", "download.blender.org", "video.blender.org",
  // arquivos de teste: github.com/hiromot0/itv-test-media e github.com/video-commander/public-test-streams
  "hiromot0.github.io", "raw.githubusercontent.com", "uploads.video-commander.com", "test-videos.co.uk", "interactive-examples.mdn.mozilla.net", "test-streams.mux.dev", "demo.unified-streaming.com", "devstreaming-cdn.apple.com", "commondatastorage.googleapis.com"] as const;
export function allowedUrl(u: string | null | undefined): URL | null {
  let x: URL; try { x = new URL(u ?? ""); } catch { return null; }
  if (x.protocol !== "https:" || x.username || x.password || x.port) return null; const h = x.hostname.toLowerCase();
  return HOSTS.some((p) => (p.startsWith("*.") ? h.endsWith(p.slice(1)) : h === p)) ? x : null;
}
export const cspHosts = HOSTS.map((h) => `https://${h}`).join(" ");
