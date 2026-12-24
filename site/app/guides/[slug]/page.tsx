import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { guides } from "@clinic/shared";
import { CallBand } from "@/components/Chrome";
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => guides.map((g) => ({ slug: g.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params, g = guides.find((x) => x.slug === slug);
  return { title: g?.title, description: g?.summary };
}
export default async function Page({ params }: P) {
  const { slug } = await params, g = guides.find((x) => x.slug === slug);
  if (!g) notFound();
  return (<><section className="head"><div className="wrap"><Link href="/guides">All guides</Link><h1>{g.title}</h1><p>{g.summary}</p></div></section>
    <article className="sec"><div className="wrap prose">{g.parts.map((x) => <section key={x.h}><h2>{x.h}</h2><p>{x.p}</p></section>)}
      <p className="note">This is general information. It does not replace an exam by a dentist.</p></div></article>
    <CallBand title="Want to talk it through?" treatment={g.treatment} /></>);
}
