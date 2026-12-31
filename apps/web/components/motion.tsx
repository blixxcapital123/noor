"use client";
import { useSyncExternalStore } from "react"; import { Pause, Play } from "lucide-react";
const KEY = "noor_still", mq = () => matchMedia("(prefers-reduced-motion: reduce)");
const read = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
const sub = (f: () => void) => { const m = mq(); m.addEventListener("change", f); addEventListener("noor-still", f); return () => { m.removeEventListener("change", f); removeEventListener("noor-still", f); }; };
/** Verdadeiro quando a pessoa pausou as animações ou o aparelho pede movimento reduzido. */
export const useStill = () => useSyncExternalStore(sub, () => { const s = read(); document.documentElement.classList.toggle("still", s); return s || mq().matches; }, () => true);
export function MotionToggle() {
  const still = useStill(); const flip = () => { try { localStorage.setItem(KEY, read() ? "0" : "1"); } catch { /* sem armazenamento: vale só o do aparelho */ } dispatchEvent(new Event("noor-still")); };
  return <button type="button" onClick={flip} aria-pressed={still} className="flex min-h-11 items-center gap-1.5 hover:text-white">{still ? <Play className="size-4" /> : <Pause className="size-4" />}{still ? "Ligar animações" : "Pausar animações"}</button>;
}
