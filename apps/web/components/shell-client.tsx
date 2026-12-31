"use client";
import { useEffect } from "react";
/** Navegação direcional (teclado e controle remoto), layout de TV e registro do PWA. */
export function ShellClient() {
  useEffect(() => {
    if (/SMART-TV|SmartTV|Tizen|Web0S|webOS|GoogleTV|Android TV|AFT[A-Z]|BRAVIA/i.test(navigator.userAgent) || new URLSearchParams(location.search).has("tv")) sessionStorage.setItem("tv", "1");
    document.documentElement.classList.toggle("tv", sessionStorage.getItem("tv") === "1");
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => {});
    const dirs: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const key = (e: KeyboardEvent) => {
      const d = dirs[e.key], a = document.activeElement as HTMLElement | null; if (!d || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || a?.matches("input,textarea,select,video") || document.querySelector("[data-player]") || a?.closest(".studio")) return;
      const all = [...document.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),summary,input")].filter((n) => n.tabIndex >= 0 && n.offsetParent); if (!a || a === document.body) { if (document.documentElement.classList.contains("tv")) { e.preventDefault(); (document.querySelector<HTMLElement>("main a, main button") ?? all[0])?.focus(); } return; }
      const r = a.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; let best: HTMLElement | null = null, score = Infinity;
      for (const n of all) { if (n === a) continue; const q = n.getBoundingClientRect(), dx = q.x + q.width / 2 - cx, dy = q.y + q.height / 2 - cy; const main = d[0] ? dx * d[0] : dy * d[1], off = d[0] ? Math.abs(dy) : Math.max(0, Math.abs(dx) - r.width / 2); if (main < 6 || (d[0] && off > r.height * 0.7)) continue; const s = main + off * (d[0] ? 4 : 0.6); if (s < score) { score = s; best = n; } }
      if (best) { e.preventDefault(); best.focus({ preventScroll: true }); best.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" }); }
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, []); return null;
}
