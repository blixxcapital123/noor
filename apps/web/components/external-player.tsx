"use client";
import { useCallback, useEffect, useRef, useState } from "react"; import { Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react"; import clsx from "clsx";
const HOST = "https://www.youtube-nocookie.com";
const clock = (s: number) => { const t = Math.max(0, Math.floor(s)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = String(t % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
/** Capa e play da NOOR até a pessoa iniciar; depois, player do YouTube com controles da NOOR, comandado por postMessage (sem script externo). A marca que o YouTube mostra dentro do player fica visível: as regras da plataforma não permitem cobri-la. Se o player não responder, volta ao embed padrão. */
export function ExternalPlayer({ id, title }: { id: string; title: string }) {
  const box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null), ready = useRef(false);
  const [src, setSrc] = useState(""), [state, setState] = useState(-1), [plain, setPlain] = useState(false), [t, setT] = useState(0), [dur, setDur] = useState(0), [muted, setMuted] = useState(false), [full, setFull] = useState(false), [canFull, setCanFull] = useState(false);
  const post = useCallback((m: object) => frame.current?.contentWindow?.postMessage(JSON.stringify({ ...m, id: "noor", channel: "widget" }), HOST), []);
  const cmd = useCallback((func: string, ...args: unknown[]) => post({ event: "command", func, args }), [post]);
  useEffect(() => setCanFull(!!document.fullscreenEnabled), []);
  const start = () => setSrc(`${HOST}/embed/${id}?enablejsapi=1&origin=${encodeURIComponent(location.origin)}&autoplay=1&controls=0&disablekb=1&fs=0&rel=0&iv_load_policy=3&playsinline=1&hl=pt-BR`);
  useEffect(() => {
    if (!src || plain) return;
    const on = (e: MessageEvent) => {
      if (e.origin !== HOST || e.source !== frame.current?.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; } ready.current = true;
      if (d.event === "onError") return setPlain(true);
      const i = d.event === "onStateChange" ? { playerState: d.info } : d.info; if (!i || typeof i !== "object") return;
      if (typeof i.playerState === "number") setState(i.playerState);
      if (typeof i.currentTime === "number") setT(i.currentTime); if (i.duration > 0) setDur(i.duration); if (typeof i.muted === "boolean") setMuted(i.muted);
    };
    addEventListener("message", on); const hello = setInterval(() => ready.current ? clearInterval(hello) : post({ event: "listening" }), 300); const fallback = setTimeout(() => !ready.current && setPlain(true), 10000);
    return () => { removeEventListener("message", on); clearInterval(hello); clearTimeout(fallback); };
  }, [src, plain, post]);
  useEffect(() => { const f = () => setFull(document.fullscreenElement === box.current); document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
  const playing = state === 1 || state === 3;
  const toggle = () => !src ? start() : cmd(playing ? "pauseVideo" : "playVideo");
  const seek = (s: number) => { const n = Math.min(Math.max(0, s), dur || s); setT(n); cmd("seekTo", n, true); };
  const screen = () => full ? document.exitFullscreen() : box.current?.requestFullscreen().catch(() => {});
  const key = (e: React.KeyboardEvent) => { if (e.target instanceof HTMLInputElement) return; if (e.key === "ArrowLeft") seek(t - 10); else if (e.key === "ArrowRight") seek(t + 10); else if (e.key === "f" && canFull) screen(); else return; e.preventDefault(); e.stopPropagation(); };
  if (plain) return <iframe src={`${HOST}/embed/${id}?autoplay=1&rel=0&playsinline=1&hl=pt-BR`} title={title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="block aspect-video w-full rounded-2xl bg-black" />;
  const btn = "grid size-12 shrink-0 place-items-center rounded-full hover:bg-white/15";
  return (<div ref={box} onKeyDown={key} className={clsx("flex flex-col overflow-hidden bg-black", full ? "h-dvh w-screen" : "rounded-2xl")}>
    <div className={clsx("relative overflow-hidden", full ? "min-h-0 flex-1" : "aspect-video w-full")}>
      {src ? <iframe ref={frame} src={src} title={title} tabIndex={-1} allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 size-full" />
      : <button type="button" autoFocus onClick={start} aria-label={`Assistir ${title}`} className="group absolute inset-0 grid place-items-center bg-deep">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`} alt="" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />
        <span className="beat relative grid size-20 place-items-center rounded-full bg-sun text-ink shadow-xl sm:size-24"><Play className="ml-1 size-10 fill-current" /></span></button>}
    </div>
    <div className={clsx("flex items-center gap-1 bg-deep px-2 py-2 sm:gap-2 sm:px-4", !src && "hidden")}>
      <button type="button" onClick={toggle} aria-label={playing ? "Pausar" : "Assistir"} className="grid size-12 shrink-0 place-items-center rounded-full bg-sun text-ink">{playing ? <Pause className="size-6 fill-current" /> : <Play className="ml-0.5 size-6 fill-current" />}</button>
      <button type="button" onClick={() => seek(t - 10)} aria-label="Voltar 10 segundos" className={clsx(btn, "max-sm:hidden")}><RotateCcw className="size-6" /></button><button type="button" onClick={() => seek(t + 10)} aria-label="Avançar 10 segundos" className={clsx(btn, "max-sm:hidden")}><RotateCw className="size-6" /></button>
      <input type="range" min={0} max={dur || 1} step={1} value={Math.min(t, dur || 1)} disabled={!dur} onChange={(e) => seek(+e.target.value)} aria-label="Posição do vídeo" aria-valuetext={`${clock(t)} de ${clock(dur)}`} className="mx-2 h-11 min-w-0 flex-1 cursor-pointer accent-sun" />
      <span className="shrink-0 text-sm font-bold tabular-nums">{clock(t)}<span className="text-mist max-sm:hidden"> / {clock(dur)}</span></span>
      <button type="button" onClick={() => { cmd(muted ? "unMute" : "mute"); setMuted(!muted); }} aria-label={muted ? "Ligar som" : "Desligar som"} className={btn}>{muted ? <VolumeX className="size-6" /> : <Volume2 className="size-6" />}</button>
      {canFull && <button type="button" onClick={screen} aria-label={full ? "Sair da tela cheia" : "Tela cheia"} className={btn}>{full ? <Minimize className="size-6" /> : <Maximize className="size-6" />}</button>}
    </div></div>);
}
