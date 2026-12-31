import { SectionPage } from "@/components/section-page"; export const metadata = { title: "Séries" };
export default function Page() { return <SectionPage title="Séries" text="Amigos para reencontrar a cada episódio." filter={(t) => t.kind === "series"} external={(x) => x.kind === "series"} />; }
