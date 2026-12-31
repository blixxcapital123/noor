import { SectionPage } from "@/components/section-page"; export const metadata = { title: "Filmes" };
export default function Page() { return <SectionPage title="Filmes" text="Histórias completas para ver de uma vez, sozinho ou em família." filter={(t) => t.kind === "movie"} external={(x) => x.kind === "movie"} />; }
