"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { callRules, checkEmail, checkPhone, clinic, countries, otherTreatment, phoneChars, phoneExample, pkr, splitPhone, toothName, treatments } from "@clinic/shared";
import { api, ApiError } from "@/lib/api";
import { ToothChart } from "./ToothChart";

type Errors = Record<string, string>;
/** The same rules the API applies, so mistakes show before anything is sent. */
const rules: Record<string, (v: string, code: string) => string | undefined> = {
  name: (v) => (v.trim().length < 2 ? "Enter your full name." : undefined),
  phone: (v, code) => checkPhone(v, code).error,
  email: (v) => checkEmail(v).error,
};

/** Fields with a place for their own message. Any other problem is shown above the button. */
const shown = ["name", "phone", "email", "treatment", "location", "notes"];

export function Hero() {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [teeth, setTeeth] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [country, setCountry] = useState("PK");
  const code = countries.find((c) => c.id === country)!.code;
  const toggle = (n: number) => setTeeth((v) => (v.includes(n) ? v.filter((x) => x !== n) : [...v, n]));

  // Links from the main website arrive as /?treatment=implant&clinic=city
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    for (const [key, field] of [["treatment", "treatment"], ["clinic", "location"]] as const) {
      const el = form.current?.elements.namedItem(field) as HTMLSelectElement | null, v = q.get(key);
      if (el && v && [...el.options].some((o) => o.value === v)) el.value = v;
    }
  }, []);

  // "Ask about this" links in the treatment list fill in the form.
  useEffect(() => {
    const pick = (e: Event) => {
      const el = form.current?.elements.namedItem("treatment") as HTMLSelectElement | null;
      if (el) el.value = (e as CustomEvent<string>).detail;
      (form.current?.elements.namedItem("name") as HTMLInputElement | null)?.focus({ preventScroll: true });
    };
    window.addEventListener("pick-treatment", pick);
    return () => window.removeEventListener("pick-treatment", pick);
  }, []);

  const setField = (name: string, text?: string) => setErrors(({ [name]: _old, ...rest }) => (text ? { ...rest, [name]: text } : rest));
  const focus = (name: string) => (form.current?.elements.namedItem(name) as HTMLElement | null)?.focus();

  function typing(e: React.FormEvent<HTMLFormElement>) {
    const el = e.target as HTMLInputElement;
    if (el.name === "phone" && phoneChars(el.value) !== el.value) el.value = phoneChars(el.value);
    if (errors[el.name]) setField(el.name);
    if (error) setError("");
  }
  /** Checks a field when the visitor leaves it, but not one they only passed through. */
  function leaving(e: React.FocusEvent<HTMLFormElement>) {
    const el = e.target as unknown as HTMLInputElement;
    if (!rules[el.name] || !el.value.trim()) return;
    let its = code;
    // A pasted or autofilled number may bring its own country code, so move that into the list.
    const own = el.name === "phone" ? splitPhone(el.value) : null;
    if (own) {
      its = own.code; el.value = own.rest;
      if (own.code !== code) setCountry(own.code === "1" ? "US" : own.code === "7" ? "RU" : countries.find((c) => c.code === own.code)!.id);
    }
    setField(el.name, rules[el.name]!(el.value, its));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget), found: Errors = {};
    for (const [name, rule] of Object.entries(rules)) { const text = rule(String(data.get(name) ?? ""), code); if (text) found[name] = text; }
    setErrors(found); setError("");
    const first = Object.keys(found)[0];
    if (first) { focus(first); return; }
    data.set("phone", checkPhone(String(data.get("phone")), code).value!);
    setBusy(true);
    try {
      const { token } = await api<{ token: string }>("/bookings", { ...Object.fromEntries(data), teeth });
      router.push(`/book/${token}`);
    } catch (err) {
      const x = err as ApiError;
      setBusy(false);
      if (x.field && shown.includes(x.field)) { setErrors({ [x.field]: x.message }); focus(x.field); }
      else setError(x.message);
    }
  }
  const must = <span className="must" aria-hidden="true"> *</span>;
  const bad = (name: string) => Boolean(errors[name]);
  const props = (name: string) => ({ id: name, name, "aria-invalid": bad(name) || undefined, "aria-describedby": bad(name) ? `${name}-err` : undefined });
  const msg = (name: string) => bad(name) && <p className="err" id={`${name}-err`} role="alert">{errors[name]}</p>;

  return (
    <section className="start"><div className="wrap">
      <div className="say">
        <h1>Speak to a dentist before you sit in the chair.</h1>
        <p>A {callRules.minutes}-minute consultation by phone or WhatsApp. Mark the tooth, choose a time, and we call you.</p>
      </div>

      <div className="panel" id="form">
        <h2>Book your consultation</h2>
        <p>{pkr(callRules.feePkr)} for {callRules.minutes} minutes with a dentist</p>
        <form ref={form} onSubmit={submit} onInput={typing} onBlur={leaving} noValidate>
          <p className="must-note"><span className="must">*</span> Required</p>
          <div className="field"><label htmlFor="name">Full name{must}</label><input {...props("name")} required maxLength={80} autoComplete="name" />{msg("name")}</div>
          <div className="field"><label htmlFor="phone">Mobile or WhatsApp number{must}</label>
            <div className="tel-row">
              <div className="dial"><span aria-hidden="true">+{code}</span>
                <select aria-label="Country code" autoComplete="off" value={country} onChange={(e) => { setCountry(e.target.value); setField("phone"); }}>
                  {countries.map((c) => <option key={c.id} value={c.id}>{c.name} (+{c.code})</option>)}
                </select></div>
              <input {...props("phone")} required maxLength={24} type="tel" inputMode="tel" autoComplete="tel" placeholder={phoneExample(code)} />
            </div>{msg("phone")}</div>
          <div className="field"><label htmlFor="email">Email{must}</label><input {...props("email")} required maxLength={120} type="email" autoComplete="email" placeholder="name@example.com" />{msg("email")}</div>
          <div className="two">
            <div className="field"><label htmlFor="treatment">What do you need?</label>
              <select {...props("treatment")} defaultValue={otherTreatment.id}>
                <option value={otherTreatment.id}>{otherTreatment.name}</option>
                {treatments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>{msg("treatment")}</div>
            <div className="field"><label htmlFor="location">Nearest clinic</label>
              <select {...props("location")}>{clinic.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>{msg("location")}</div>
          </div>
          {teeth.length > 0 && <div className="field"><p className="legend">Teeth you marked</p>
            <div className="marks">{teeth.map((n) => <button type="button" className="mark" key={n} onClick={() => toggle(n)} aria-label={`Remove ${toothName(n)}`}>{toothName(n)} ×</button>)}</div></div>}
          {teeth.length === 0 && <a className="tochart" href="#teeth">Mark the tooth on the chart</a>}
          <div className="field"><label htmlFor="notes">Anything the dentist should know? (optional)</label><textarea {...props("notes")} rows={2} maxLength={600} />{msg("notes")}</div>
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? "Opening the calendar" : "Choose a time"}</button>
        </form>
      </div>

      <ToothChart value={teeth} onToggle={toggle} />
    </div></section>
  );
}
