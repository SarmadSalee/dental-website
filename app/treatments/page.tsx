import Link from "next/link";
import { bookingLink, pkr, treatments } from "@clinic/shared";
import { CallBand } from "@/components/Chrome";
import { JsonLd } from "@/components/JsonLd";
import { cities, crumbsLd, mainCity, seo } from "@/lib/seo";
export const metadata = seo({ title: `Dental treatments and prices in ${mainCity}`, path: "/treatments", description: `Starting prices for check-ups, fillings, root canals, crowns, implants, braces and whitening in ${cities}. You get your own price in writing first.` });
export default function Page() {
  return (<><JsonLd data={crumbsLd(["Treatments", "/treatments"])} /><section className="head"><div className="wrap"><h1>Dental treatments and prices</h1><p>These are starting prices. Yours depends on the exam, and you get it in writing before any work begins.</p></div></section>
    <section className="sec"><div className="wrap prices">{treatments.map((t) => <article key={t.id}>
      <h2><Link href={`/treatments/${t.id}`}>{t.name}</Link></h2><p>{t.detail}</p><p className="v">{t.visits}</p><p className="p">from {pkr(t.from)}</p><a href={bookingLink({ treatment: t.id })} aria-label={`Book a consultation about ${t.name}`}>Book a consultation</a></article>)}</div></section><CallBand /></>);
}
