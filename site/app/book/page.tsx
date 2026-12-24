import { callRules, clinic, faqs, pkr, treatments } from "@clinic/shared";
import { JsonLd } from "@/components/JsonLd";
import { crumbsLd, seo } from "@/lib/seo";
import { Hero } from "@/components/Hero";
import { AskLink } from "@/components/AskLink";

export const metadata = seo({ title: "Book a dentist consultation online", path: "/book",
  description: `Speak to a dentist by phone or WhatsApp for ${callRules.minutes} minutes. Pick a time, sign the terms and pay ${pkr(callRules.feePkr)} online. Your confirmation comes by email.` });

const steps = [
  ["Choose a time", "Pick any free slot in the next two weeks, by phone or WhatsApp."],
  ["Read and sign", "Agree to one short page of terms, then draw or type your signature."],
  ["Pay the fee", `${pkr(callRules.feePkr)}, by card or bank transfer.`],
  ["Get your email", "Your time, a calendar file and your signed copy. The clinic gets one too."],
];

export default function Home() {
  return (<div className="landing">
    <JsonLd data={crumbsLd(["Book a consultation", "/book"])} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) }} />
    <Hero />
    <section className="sec" id="how"><div className="wrap">
      <h2>How your consultation is booked</h2>
      <p className="lead">It takes a few minutes, and your time is held while you finish.</p>
      <ol className="steps">{steps.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
    </div></section>

    <section className="sec tint rates" id="care"><div className="wrap">
      <h2>What we treat, and what it starts at</h2>
      <p className="lead">Your own price depends on the exam. You get it in writing before any work begins.</p>
      <table>
        <thead><tr><th>Treatment</th><th>What it does</th><th>Time</th><th>From</th><th><span className="trap">Book</span></th></tr></thead>
        <tbody>{treatments.map((t) => <tr key={t.id}>
          <td className="n">{t.name}</td><td className="d">{t.detail}</td><td className="v">{t.visits}</td><td className="p">{pkr(t.from)}</td>
          <td className="a"><AskLink id={t.id} name={t.name} /></td></tr>)}</tbody>
      </table>
    </div></section>

    <section className="urgent"><div className="wrap">
      <div><h2>Some things cannot wait for a consultation</h2>
        <p>Call <a href={`tel:${clinic.emergencyNumber}`}>{clinic.emergencyNumber}</a> or go to the nearest hospital if you have any of these.</p></div>
      <ul><li>Swelling that makes it hard to breathe or swallow</li><li>Bleeding that will not stop</li><li>A serious injury to your face or jaw</li></ul>
    </div></section>

    <section className="sec" id="questions"><div className="wrap split">
      <div><h2>Questions people ask first</h2><p className="lead">Something else? <a href={`https://wa.me/${clinic.whatsapp}`}>Message us on WhatsApp</a>.</p></div>
      <div>{faqs.map((x) => <details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}</div>
    </div></section>
  </div>);
}
