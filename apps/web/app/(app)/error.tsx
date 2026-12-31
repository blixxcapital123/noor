"use client"; import { Empty } from "@/components/art";
export default function Err({ reset }: { reset: () => void }) { return <Empty title="Ops, tropeçamos em um asteroide" text="Algo não saiu como o esperado. Vamos tentar mais uma vez?"><button onClick={reset} className="btn btn-sun">Tentar de novo</button></Empty>; }
