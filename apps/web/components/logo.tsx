import clsx from "clsx";
const SPARK = "M0-11C1.4-3.6 3.6-1.4 11 0 3.6 1.4 1.4 3.6 0 11-1.4 3.6-3.6 1.4-11 0-3.6-1.4-1.4-3.6 0-11Z";
/** Logotipo NOOR: letras geométricas de traço único + estrela que nasce do "r". `mono` = versão de uma cor. */
export function Logo({ className, mono = false, title = "NOOR" }: { className?: string; mono?: boolean; title?: string }) {
  return (
    <svg viewBox="0 0 178 68" className={clsx("h-10 w-auto", className)} role="img" aria-label={title}>
      <g fill="none" stroke="currentColor" strokeWidth="11.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 24v34M8 40a15 15 0 0 1 30 0v18" /><circle cx="67" cy="42" r="16" /><circle cx="110" cy="42" r="16" /><path d="M140 24v34M140 42c0-10 6-16 15-16" /></g>
      <path d={SPARK} transform="translate(165 13)" fill={mono ? "currentColor" : "#FFD34E"} />
    </svg>);
}
export function LogoMark({ className }: { className?: string }) {
  return (<svg viewBox="0 0 64 64" className={className} role="img" aria-label="NOOR"><rect width="64" height="64" rx="16" fill="#7954E8" /><path d="M19 27v22M19 37a12.5 12.5 0 0 1 25 0v12" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" /><path d={SPARK} transform="translate(49 15) scale(.85)" fill="#FFD34E" /></svg>);
}
