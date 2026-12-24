import type { Metadata } from "next";
import { clinic, terms, termsVersion } from "@clinic/shared";

export const metadata: Metadata = { title: `Terms and conditions | ${clinic.name}` };

export default function Terms() {
  return (<div className="landing"><div className="wrap"><article className="legal">
    <h1>Terms and conditions</h1><p className="lead">For dental calls booked with {clinic.name}. Version {termsVersion}.</p>
    {terms.map((t) => <section key={t.title}><h3>{t.title}</h3><p>{t.body}</p></section>)}
  </article></div></div>);
}
