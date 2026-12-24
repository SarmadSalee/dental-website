import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bookingLink, guides, pkr, treatmentPages, treatments } from "@clinic/shared";
type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => treatments.map((t) => ({ id: t.id }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params, t = treatments.find((x) => x.id === id);
  return { title: t?.name, description: t?.detail };
}
export default async function Page({ params }: P) {
  const { id } = await params;
  const t = treatments.find((x) => x.id === id), d = treatmentPages[id];
  if (!t || !d) notFound();
  const read = guides.filter((g) => g.treatment === id);
  return (<><section className="head"><div className="wrap"><Link href="/treatments">All treatments</Link><h1>{t.name}</h1><p>{d.intro}</p></div></section>
    <section className="sec"><div className="wrap cols2">
      <div className="prose"><h2>It may suit you if</h2><ul>{d.suits.map((s) => <li key={s}>{s}</li>)}</ul>
        <h2>What happens</h2><ol className="down">{d.steps.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</ol>
        <h2>Afterwards</h2><p>{d.after}</p>
        {read.length > 0 && <><h2>Read more</h2>{read.map((g) => <p key={g.slug}><Link href={`/guides/${g.slug}`}>{g.title}</Link></p>)}</>}</div>
      <aside className="offer"><p>From</p><p className="big">{pkr(t.from)}</p><p>{t.visits}. Your own price comes in writing after an exam.</p><a className="btn" href={bookingLink({ treatment: id })}>Book a consultation</a></aside>
    </div></section></>);
}
