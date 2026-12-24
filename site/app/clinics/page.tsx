import { bookingLink, clinic } from "@clinic/shared";
import { JsonLd } from "@/components/JsonLd";
import { cities, clinicLd, crumbsLd, seo } from "@/lib/seo";
export const metadata = seo({ title: `Dental clinics in ${cities}`, path: "/clinics", description: `Find a ${clinic.name} dental clinic in ${cities}. Open ${clinic.hoursText}. See addresses, get directions and book a visit online.` });
export default function Page() {
  return (<><JsonLd data={clinicLd} /><JsonLd data={crumbsLd(["Clinics", "/clinics"])} /><section className="head"><div className="wrap"><h1>Find a clinic</h1><p>{clinic.hoursText}. Please book before you come.</p></div></section>
    <section className="sec"><div className="wrap places big">{clinic.locations.map((l) => <div key={l.id} id={l.id}><h2>{l.name}</h2><p>{l.address}</p><p><a href={`tel:${clinic.phone.replace(/\s/g, "")}`}>{clinic.phone}</a></p>
      <div className="acts"><a className="btn" href={bookingLink({ clinic: l.id })}>Book with this clinic</a><a className="btn plain" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${clinic.name}, ${l.address}`)}`}>Get directions</a></div></div>)}</div></section></>);
}
