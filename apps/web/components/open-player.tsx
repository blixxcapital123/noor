"use client";
import { useRef, useState } from "react"; import { Play } from "lucide-react";
/** Filme livre tocado direto da fonte: capa e play da NOOR; depois, os controles do navegador (teclado, legenda, tela cheia e transmissão). */
export function OpenPlayer({ src, type, poster, title }: { src: string; type: string; poster: string; title: string }) {
  const ref = useRef<HTMLVideoElement>(null), [on, setOn] = useState(false), [bad, setBad] = useState(false);
  const start = () => { setOn(true); setBad(false); const v = ref.current!; if (v.error) v.load(); v.play().then(() => v.focus()).catch(() => {}); };
  return (<div className="relative overflow-hidden rounded-2xl bg-black"><video ref={ref} controls={on} playsInline preload="none" poster={poster} aria-label={title} onError={() => { setBad(true); setOn(false); }} className="aspect-video w-full"><source src={src} type={type} onError={() => { setBad(true); setOn(false); }} /></video>
    {!on && <button type="button" onClick={start} aria-label={bad ? `Tentar de novo: ${title}` : `Assistir ${title}`} className="absolute inset-0 grid place-items-center bg-night/20"><span className="grid size-24 place-items-center rounded-full bg-sun text-ink shadow-xl transition hover:scale-105"><Play className="ml-1.5 size-11" fill="currentColor" /></span></button>}
    {bad && <p role="alert" className="absolute inset-x-0 bottom-0 bg-night/90 p-4 text-center text-lg font-bold">O vídeo não abriu agora. Toque no botão para tentar de novo.</p>}</div>);
}
