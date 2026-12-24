import type { Metadata } from "next";
import Link from "next/link";
import { guides } from "@clinic/shared";
import { CallBand } from "@/components/Chrome";
export const metadata: Metadata = { title: "Guides" };
export default function Page() {
  return (<><section className="head"><div className="wrap"><h1>Guides</h1><p>Short answers to things people ask us most. They are general information and do not replace an exam.</p></div></section>
    <section className="sec"><div className="wrap"><ul className="list wide">{guides.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`}>{g.title}</Link><p>{g.summary}</p></li>)}</ul></div></section><CallBand /></>);
}
