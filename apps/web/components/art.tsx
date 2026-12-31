import Image from "next/image"; import clsx from "clsx";
/** Capa com título desenhado: a arte tem o lado esquerdo livre para o lettering. */
export function TitleArt({ title, src, poster, sizes, priority }: { title: string; src: string; poster?: boolean; sizes: string; priority?: boolean }) {
  const style = "abcd"[[...title].reduce((n, c) => n + c.charCodeAt(0), 0) % 4];
  return (<div className={clsx("@container relative overflow-hidden rounded-2xl bg-dusk", poster ? "aspect-[2/3]" : "aspect-[2.6/1.03]")}>
    <Image src={src} alt="" fill sizes={sizes} priority={priority} className={clsx("object-cover", poster ? "object-center" : "object-[70%_62%]")} />
    <div aria-hidden className={clsx("absolute inset-0", poster ? "bg-gradient-to-t from-deep/85 via-transparent to-transparent" : "bg-gradient-to-r from-deep/45 to-transparent to-60%")} />
    <span className={clsx("lettering absolute", style, poster ? "inset-x-[7%] bottom-[6%] text-center text-[13.5cqw]" : "top-1/2 left-[5.5%] w-[47%] -translate-y-1/2", !poster && (title.length > 24 ? "text-[7.2cqw]" : "text-[8.6cqw]"))}>{title}</span>
  </div>);
}
export function Clouds({ className }: { className?: string }) {
  const c = (x: number, r: number) => <circle key={x} cx={x} cy={100} r={r} />;
  return (<svg aria-hidden viewBox="0 0 1600 100" preserveAspectRatio="xMidYMax slice" className={clsx("pointer-events-none block h-24 w-full", className)}><g className="drift" fill="#7d6cd9">{[[0, 78], [95, 60], [1130, 34], [1210, 52], [1300, 62], [1400, 50], [1490, 74], [1590, 92]].map(([x, r]) => c(x, r))}</g><g className="drift slow" fill="#a094ee">{[[20, 46], [130, 34], [1250, 28], [1350, 36], [1450, 40], [1560, 60]].map(([x, r]) => c(x, r))}</g></svg>);
}
export function RatingBadge({ r }: { r: number }) { const bg = r === 0 ? "#0ea64b" : r <= 10 ? "#1b87d8" : r <= 12 ? "#e8b90c" : "#ef7d16"; return <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-md text-sm font-black text-white" style={{ background: bg }}>{r || "L"}</span>; }
export function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (<div className="rise mx-auto flex max-w-md flex-col items-center px-6 py-14 text-center"><Image src="/art/mascote-duvida.webp" alt="" width={220} height={220} className="mb-3" /><h2 className="text-2xl">{title}</h2><p className="mt-2 text-lg text-mist">{text}</p>{children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}</div>);
}
