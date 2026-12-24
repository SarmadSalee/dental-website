import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { clinic, guides, treatmentPages } from "@clinic/shared";
import { CallBand } from "@/components/Chrome";
import { JsonLd } from "@/components/JsonLd";
import { cities, crumbsLd, publisherLd, seo, siteUrl } from "@/lib/seo";
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => guides.map((g) => ({ slug: g.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params, g = guides.find((x) => x.slug === slug);
  if (!g) return {};
  return seo({ title: g.title, path: `/guides/${slug}`, article: true, description: `${g.summary} A short guide in plain words from ${clinic.name}, a dental clinic in ${cities}.` });
}
export default async function Page({ params }: P) {
  const { slug } = await params, g = guides.find((x) => x.slug === slug);
  if (!g) notFound();
  return (<><JsonLd data={crumbsLd(["Guides", "/guides"], [g.title, `/guides/${slug}`])} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.summary, mainEntityOfPage: `${siteUrl}/guides/${slug}`, image: `${siteUrl}/guides/${slug}/opengraph-image`, author: publisherLd, publisher: publisherLd }} />
    <section className="head"><div className="wrap"><Link href="/guides">All guides</Link><h1>{g.title}</h1><p>{g.summary}</p></div></section>
    <article className="sec"><div className="wrap prose">{g.parts.map((x) => <section key={x.h}><h2>{x.h}</h2><p>{x.p}</p></section>)}
      <p><Link href={`/treatments/${g.treatment}`}>{treatmentPages[g.treatment]!.search}: what happens and what it costs</Link></p>
      <p className="note">This is general information. It does not replace an exam by a dentist.</p></div></article>
    <CallBand title="Want to talk it through?" treatment={g.treatment} /></>);
}
