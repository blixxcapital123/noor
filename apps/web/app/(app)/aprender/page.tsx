import { SectionPage } from "@/components/section-page"; export const metadata = { title: "Aprender" };
export default function Page() { return <SectionPage title="Aprender" text="Curiosidade, números, natureza e ciência em forma de brincadeira." filter={(t) => t.is_educational} />; }
