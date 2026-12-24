import { clinic, terms, termsVersion } from "@clinic/shared";

import { seo } from "@/lib/seo";
export const metadata = seo({ title: "Terms and conditions", path: "/book/terms", description: `The terms for a dental consultation booked with ${clinic.name}: fees, refunds, moving a call, and how we use your information.` });

export default function Terms() {
  return (<div className="landing"><div className="wrap"><article className="legal">
    <h1>Terms and conditions</h1><p className="lead">For dental calls booked with {clinic.name}. Version {termsVersion}.</p>
    {terms.map((t) => <section key={t.title}><h3>{t.title}</h3><p>{t.body}</p></section>)}
  </article></div></div>);
}
