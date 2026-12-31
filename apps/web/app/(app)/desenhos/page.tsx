import { SectionPage } from "@/components/section-page"; export const metadata = { title: "Desenhos" };
export default function Page() { return <SectionPage title="Desenhos" text="Curtinhos, coloridos e cheios de personagens." filter={(t) => t.kind === "cartoon"} external={(x) => x.kind === "cartoon"} />; }
