import Link from "next/link";
import { bookingLink, callRules, clinic, guides, myths, pkr, reviews, standards, treatments, visitSteps } from "@clinic/shared";
import { ToothSection } from "@/components/ToothSection";
import { ClinicRoom } from "@/components/ClinicRoom";
import { CallBand } from "@/components/Chrome";
import { JsonLd } from "@/components/JsonLd";
import { cities, clinicLd, seo } from "@/lib/seo";
import { TreatmentIcon } from "@/components/TreatmentIcon";

export const metadata = seo({ title: `Dentist in ${cities}`, path: "/",
  description: `${clinic.name} explains the problem, your choices and the price before any treatment. See prices, then book a ${callRules.minutes}-minute dentist call for ${pkr(callRules.feePkr)}.` });

export default function Home() {
  return (<><JsonLd data={clinicLd} />
    <section className="hero">
      <div className="say"><p className="eyebrow">Dental clinic in {cities}</p>
        <h1>A dental clinic that <em>explains</em> before it treats.</h1>
        <p>See the problem, the choices and the price first. Then decide, without pressure.</p>
        <div className="acts"><a className="btn gold" href={bookingLink()}>Book a consultation</a><Link className="btn plain" href="/treatments">See treatments</Link></div></div>
      <ClinicRoom />
    </section>
    <section className="facts"><div className="wrap"><dl>
      <div><dt>Open</dt><dd>{clinic.hoursText}</dd></div><div><dt>Visit</dt><dd>{clinic.locations.map((l) => l.name).join(" and ")}</dd></div><div><dt>Online consultation</dt><dd>{pkr(callRules.feePkr)} for {callRules.minutes} minutes</dd></div>
    </dl></div></section>

    <section className="sec"><div className="wrap">
      <p className="eyebrow">Treatments and prices</p>
      <h2>What can we help with?</h2>
      <ul className="index">{treatments.map((t) => <li key={t.id}><Link href={`/treatments/${t.id}`}><i className="card-icon"><TreatmentIcon id={t.id} /></i><h3>{t.name}</h3><span>{t.detail}</span><em>from {pkr(t.from)}</em></Link></li>)}</ul>
    </div></section>

    <section className="sec tint"><div className="wrap"><p className="eyebrow">Know your tooth</p><h2>See where the trouble starts</h2><p className="lead">Choose a part of the tooth to see what can go wrong there and how we treat it.</p><ToothSection /></div></section>

    <section className="sec"><div className="wrap split"><div><p className="eyebrow">The Molar House standard</p><h2>What you can expect from us</h2><p className="lead">The same at every visit, in both clinics.</p><p style={{ marginTop: 22 }}><Link className="btn plain" href="/dentists">Meet the dentists</Link></p></div>
      <div className="care" style={{ marginTop: 0 }}>{standards.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}</div></div></section>

    <section className="family"><div className="wrap">
      <div><p className="eyebrow">Family dentistry</p><h2>Bring the children, and your parents too</h2><p>Book family check-ups on the same day. First visits for children are short, and a parent stays in the room.</p>
        <Link className="btn plain" href="/treatments/kids">See children&apos;s visits</Link></div>
      <svg viewBox="0 0 420 210" role="img" aria-label="Three toothbrushes, two large and one small">
        {([[60, 1, "#0f5a64"], [190, 1, "#0c363f"], [320, 0.72, "#c39a58"]] as const).map(([x, s, c]) => <g key={x} transform={`translate(${x} ${210 - 200 * s}) scale(${s})`}><g className="brush" style={{ "--i": x / 130 } as React.CSSProperties}>
          <rect x="0" y="0" width="22" height="64" rx="10" fill={c} /><rect x="22" y="8" width="26" height="48" rx="4" fill="#fbfdfd" />
          {[17, 27, 37, 47].map((y) => <path key={y} d={`M24 ${y}H46`} stroke="#c5d7d9" strokeWidth="2.500" />)}
          <path d="M5 60H17L19 110Q22 150 19 200H3Q0 150 3 110Z" fill={c} /></g>
          {[[58, 14, 5], [66, 30, 3.5], [60, 46, 4]].map(([fx, fy, r], i) => <circle key={i} className="foam" style={{ "--i": x / 130 + i } as React.CSSProperties} cx={fx} cy={fy} r={r} fill="#fff" stroke="#c5d7d9" opacity="0" />)}</g>)}
      </svg>
    </div></section>

    <section className="sec"><div className="wrap">
      <p className="eyebrow">Your first visit</p>
      <h2>How a first visit works</h2>
      <ol className="steps">{visitSteps.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
    </div></section>

    <section className="sec tint"><div className="wrap split">
      <div><p className="eyebrow">Common myths</p><h2>True or not?</h2><p className="lead">Things patients often tell us. Open one to see what a dentist would say.</p></div>
      <div>{myths.map((m) => <details key={m.claim}><summary>{m.claim}</summary><p>{m.truth}</p></details>)}</div>
    </div></section>

    {reviews.length > 0 && <section className="sec"><div className="wrap"><h2>What patients say</h2>
      <div className="quotes">{reviews.map((r) => <figure key={r.name + r.text}><blockquote>{r.text}</blockquote><figcaption>{r.name}, {r.treatment}</figcaption></figure>)}</div></div></section>}

    <section className="sec"><div className="wrap split">
      <div><p className="eyebrow">Guides</p><h2>Read before you book</h2><p className="lead">Short guides in plain words.</p></div>
      <ul className="list">{guides.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`}>{g.title}</Link><p>{g.summary}</p></li>)}</ul>
    </div></section>

    <section className="sec tint"><div className="wrap"><p className="eyebrow">Clinics</p><h2>Where to find us</h2>
      <div className="places">{clinic.locations.map((l) => <div key={l.id}><h3>{l.name}</h3><p>{l.address}</p><p>{clinic.hoursText}</p><a href={bookingLink({ clinic: l.id })}>Book with this clinic</a></div>)}</div>
    </div></section>
    <CallBand />
  </>);
}
