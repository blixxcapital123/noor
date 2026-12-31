import { SectionPage } from "@/components/section-page"; export const metadata = { title: "Clássicos" };
export default function Page() { return <SectionPage title="Clássicos" text="Fábulas e histórias que atravessaram gerações." filter={(t) => t.is_classic} external={(x) => !!x.classic} />; }
