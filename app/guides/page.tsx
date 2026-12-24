import Link from "next/link";
import { guides } from "@clinic/shared";
import { CallBand } from "@/components/Chrome";
import { JsonLd } from "@/components/JsonLd";
import { crumbsLd, seo } from "@/lib/seo";
export const metadata = seo({ title: "Dental guides in plain words", path: "/guides", description: "Short, clear guides on toothache at night, wisdom teeth, brushing well and your child's first dental visit. Read before you book." });
export default function Page() {
  return (<><JsonLd data={crumbsLd(["Guides", "/guides"])} /><section className="head"><div className="wrap"><h1>Dental guides in plain words</h1><p>Short answers to things people ask us most. They are general information and do not replace an exam.</p></div></section>
    <section className="sec"><div className="wrap"><ul className="list wide">{guides.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`}>{g.title}</Link><p>{g.summary}</p></li>)}</ul></div></section><CallBand /></>);
}
