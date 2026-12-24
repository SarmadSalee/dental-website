import type { Metadata } from "next";
import { bookingLink, clinic, dentists } from "@clinic/shared";
import { ToothMark } from "@/components/Chrome";
export const metadata: Metadata = { title: "Dentists" };
export default function Page() {
  return (<><section className="head"><div className="wrap"><h1>Our dentists</h1><p>Each treatment is done by someone who does it often.</p></div></section>
    {clinic.locations.map((l) => <section className="sec crew" key={l.id}><div className="wrap"><h2>{l.name}</h2>
      <div className="people">{dentists.filter((d) => d.clinic === l.id).map((d) => <article key={d.role}><div className="face"><ToothMark fill="#c9a55c" /></div><h3>{d.name}</h3><p><b>{d.role}</b></p><p>{d.focus}</p></article>)}</div>
      <a className="btn plain" href={bookingLink({ clinic: l.id })}>Book with this clinic</a></div></section>)}</>);
}
