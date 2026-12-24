import { bookingLink, clinic, dentists } from "@clinic/shared";
import { ToothMark } from "@/components/Chrome";
import { JsonLd } from "@/components/JsonLd";
import { cities, crumbsLd, dentistsReady, seo } from "@/lib/seo";
export const metadata = { ...seo({ title: `Dentists in ${cities}`, path: "/dentists", description: `Meet the ${clinic.name} dentists in ${cities}: general and children's dentistry, braces, implants, root canals and crowns. See who does what, then book.` }), ...(dentistsReady ? {} : { robots: { index: false } }) };
export default function Page() {
  return (<><JsonLd data={crumbsLd(["Dentists", "/dentists"])} /><section className="head"><div className="wrap"><h1>Our dentists</h1><p>Each treatment is done by someone who does it often.</p></div></section>
    {clinic.locations.map((l) => <section className="sec crew" key={l.id}><div className="wrap"><h2>{l.name}</h2>
      <div className="people">{dentists.filter((d) => d.clinic === l.id).map((d) => <article key={d.role}><div className="face"><ToothMark fill="#c9a55c" /></div><h3>{d.name}</h3><p><b>{d.role}</b></p><p>{d.focus}</p></article>)}</div>
      <a className="btn plain" href={bookingLink({ clinic: l.id })}>Book with this clinic</a></div></section>)}</>);
}
