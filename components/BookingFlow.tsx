"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { callRules, clinic, formatSlot, formatTime, pkr, terms, termsVersion, toothName, type BookingView, type SlotDay } from "@clinic/shared";
import { api, ApiError } from "@/lib/api";
import { SignaturePad, type PadHandle } from "./SignaturePad";

const track = [["time", "Time"], ["terms", "Terms and signature"], ["payment", "Payment"], ["confirmed", "Confirmed"]] as const;
const tz = callRules.timeZone;

type StepProps = { b: BookingView; path: string; done: (b: BookingView) => void };

/** Runs one request at a time and keeps its error message. */
function useSend(done: (b: BookingView) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const send = async (path: string, body: unknown) => {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      const r = await api<BookingView & { redirect?: string }>(path, body);
      if (r.redirect) { window.location.href = r.redirect; return; }
      done(r);
    } catch (e) { setError(e as ApiError); }
    setBusy(false);
  };
  return { busy, error, send, clear: () => setError(null), fail: (m: string, field?: string) => setError(new ApiError(m, 400, field)) };
}
const Err = ({ e }: { e: ApiError | null }) => e && <p className="err" role="alert">{e.message}</p>;

export function BookingFlow({ token }: { token: string }) {
  const path = `/bookings/${encodeURIComponent(token)}`;
  const query = useSearchParams(), router = useRouter();
  const paid = query.get("paid");
  const [b, setB] = useState<BookingView | null>(null);
  const [error, setError] = useState("");
  const [changing, setChanging] = useState(false);
  const [checking, setChecking] = useState(paid === "check");
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  const load = useCallback(() => { setError(""); api<BookingView>(path).then(setB, (e) => setError(e.message)); }, [path]);
  useEffect(load, [load]);

  // Back from the card page: ask our server whether the payment really arrived.
  useEffect(() => {
    if (paid !== "check") return;
    let stop = false;
    (async () => {
      for (let i = 0; i < 10 && !stop; i++) {
        const r = await api<BookingView>(`${path}/check-payment`, {}).catch(() => null);
        if (stop) return;
        if (r) setB(r);
        if (r?.step === "confirmed") break;
        await new Promise((ok) => setTimeout(ok, 3000));
      }
      if (!stop) { setChecking(false); router.replace(`/book/${token}`); }
    })();
    return () => { stop = true; };
  }, [paid, path, router, token]);

  // While a bank transfer is being checked, look for the clinic's answer.
  const step = b?.step;
  useEffect(() => {
    if (step !== "waiting") return;
    const t = setInterval(() => { api<BookingView>(path).then(setB, () => {}); }, 20_000);
    return () => clearInterval(t);
  }, [step, path]);

  const shown = changing ? "time" : step;
  useEffect(() => {
    if (!shown) return;
    if (first.current) { first.current = false; return; }
    window.scrollTo({ top: 0 });
    top.current?.querySelector<HTMLElement>("h1")?.focus();
  }, [shown]);

  if (!b) return <div className="sheet" role="status">{error
    ? <><h1>This booking did not open</h1><p className="lead">{error}</p><div className="acts"><button className="btn" onClick={load}>Try again</button><Link className="btn plain" href="/">Go to the home page</Link></div></>
    : "Opening your booking"}</div>;

  const at = shown === "waiting" ? 2 : shown === "released" ? -1 : track.findIndex(([k]) => k === shown);
  const done = (n: BookingView) => { setChanging(false); setB(n); };
  const p = { b, path, done };
  return (<>
    {at >= 0 && <ol className="track" aria-label="Booking steps">{track.map(([k, label], i) =>
      <li key={k} className={`${i < at || shown === "confirmed" ? "done" : i === at ? "now" : ""}${i > 1 ? " late" : ""}`} aria-current={i === at ? "step" : undefined}><bdi>{label}</bdi></li>)}</ol>}
    <div className="booking">
      <div className="sheet" ref={top} key={shown}>
        {checking && b.step === "payment" ? <><h1 tabIndex={-1}>Checking your payment</h1><p className="lead" role="status">This can take up to half a minute. Please keep this page open.</p></>
          : shown === "time" ? <TimeStep {...p} />
          : shown === "terms" ? <TermsStep {...p} />
          : shown === "payment" ? <PayStep {...p} cancelled={paid === "cancelled"} reload={load} />
          : shown === "waiting" ? <Waiting b={b} />
          : shown === "released" ? <Released /> : <Confirmed b={b} path={path} />}
      </div>
      <aside className="sum" aria-label="Your booking">
        <h3>Your booking</h3>
        <dl>
          {b.slot && <><dt>Time</dt><dd>{formatSlot(b.slot, tz)}{["terms", "payment"].includes(b.step) && !changing && <><br /><button className="linkish" onClick={() => setChanging(true)}>Change the time</button></>}</dd></>}
          <dt>Name</dt><dd>{b.name}</dd><dt>Number</dt><dd>{b.phone}</dd><dt>Email</dt><dd>{b.email}</dd>
          <dt>About</dt><dd>{b.treatment}{b.teeth.length > 0 && <><br />{b.teeth.map(toothName).join(", ")}</>}</dd>
          <dt>Clinic</dt><dd>{b.location}</dd><dt>Fee</dt><dd>{pkr(b.feePkr)}</dd><dt>Booking number</dt><dd>{b.ref}</dd>
        </dl>
      </aside>
    </div>
  </>);
}

function TimeStep({ b, path, done }: StepProps) {
  const [days, setDays] = useState<SlotDay[] | null>(null);
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState("");
  const [how, setHow] = useState(b.callMethod ?? "phone");
  const [failed, setFailed] = useState("");
  const { busy, error, send, fail } = useSend(done);
  const load = useCallback(() => { setFailed(""); api<SlotDay[]>(`${path}/slots`).then((d) => {
    setDays(d);
    const mine = d.find((x) => x.slots.some((s) => s.iso === b.slot && s.free));
    setDay((v) => v || (mine ?? d.find((x) => x.slots.some((s) => s.free)))?.date || "");
    setSlot(mine ? b.slot! : "");
  }, (e) => setFailed(e.message)); }, [path, b.slot]);
  useEffect(load, [load]);
  useEffect(() => { if (error?.status === 409) load(); }, [error, load]);
  const today = days?.find((d) => d.date === day);
  const part = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...o, timeZone: tz }).format(new Date(`${d}T12:00:00${callRules.utcOffset}`));

  return (<><h1 tabIndex={-1}>Choose your consultation time</h1><p className="lead">Times are Pakistan time. We call you, and it lasts {callRules.minutes} minutes.</p>
    {failed ? <><p className="err" role="alert">{failed}</p><button className="btn plain" onClick={load}>Load the times again</button></>
      : !days ? <p role="status">Loading free times</p>
      : !day ? <p>No free times in the next two weeks. Please call us on {clinic.phone}.</p>
      : <form onSubmit={(e) => { e.preventDefault(); if (slot) send(`${path}/time`, { slot, callMethod: how }); else fail("Choose a time for your consultation."); }}>
        <fieldset><legend className="legend">Day</legend><div className="days">{days.map((d) =>
          <label className="pick" key={d.date}><input type="radio" name="day" checked={day === d.date} disabled={!d.slots.some((s) => s.free)} onChange={() => { setDay(d.date); setSlot(""); }} />
            <span>{part(d.date, { weekday: "short" })}<b>{part(d.date, { day: "numeric" })}</b>{part(d.date, { month: "short" })}</span></label>)}</div></fieldset>
        <fieldset><legend className="legend">Time</legend><div className="times">{today?.slots.map((s) =>
          <label className="pick" key={s.iso}><input type="radio" name="slot" checked={slot === s.iso} disabled={!s.free} onChange={() => setSlot(s.iso)} /><span>{formatTime(s.iso, tz)}</span></label>)}</div></fieldset>
        <fieldset><legend className="legend">How should we call you?</legend><div className="duo">{([["phone", "Phone"], ["whatsapp", "WhatsApp"]] as const).map(([v, l]) =>
          <label className="pick" key={v}><input type="radio" name="how" checked={how === v} onChange={() => setHow(v)} /><span>{l}</span></label>)}</div></fieldset>
        <Err e={error} />
        <div><button className="btn" disabled={busy}>{busy ? "Holding your time" : "Hold this time"}</button></div>
      </form>}
  </>);
}

function TermsStep({ b, path, done }: StepProps) {
  const [ok, setOk] = useState(false);
  const [name, setName] = useState(b.name);
  const pad = useRef<PadHandle>(null);
  const { busy, error, send, fail, clear } = useSend(done);
  const bad = (f: string) => error?.field === f;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) return fail("Tick the box to agree to the terms.", "accepted");
    if (name.trim().length < 2) return fail("Enter your full name.", "name");
    const image = await pad.current!.image();
    if (!image) return fail("Add your signature in the box.", "image");
    send(`${path}/sign`, { accepted: true, version: termsVersion, name, method: pad.current!.method, image });
  };
  return (<><h1 tabIndex={-1}>Read and sign the terms</h1><p className="lead">You will get a signed copy by email. If the patient is under 18, a parent or guardian signs.</p>
    <form onSubmit={submit} noValidate>
      <div className="scroll" tabIndex={0} role="region" aria-label="Terms and conditions">{terms.map((t) => <section key={t.title}><h2>{t.title}</h2><p>{t.body}</p></section>)}</div>
      <div><label className="tick"><input type="checkbox" checked={ok} aria-invalid={bad("accepted") || undefined} onChange={(e) => { setOk(e.target.checked); clear(); }} /><span>I have read these terms and I agree to them.</span></label>
        {bad("accepted") && <Err e={error} />}</div>
      <div className="field"><label htmlFor="signer">Full name of the person signing</label><input id="signer" value={name} maxLength={80} autoComplete="name" aria-invalid={bad("name") || undefined} onChange={(e) => { setName(e.target.value); clear(); }} />
        {bad("name") && <Err e={error} />}</div>
      <SignaturePad name={name} ref={pad} onChange={clear} />
      {!bad("accepted") && !bad("name") && <Err e={error} />}
      <div><button className="btn" disabled={busy}>{busy ? "Saving your signature" : "Agree and sign"}</button></div>
    </form></>);
}

function PayStep({ b, path, done, cancelled, reload }: StepProps & { cancelled: boolean; reload: () => void }) {
  const ways = useMemo(() => [
    b.payment.card && { id: "card", title: "Card", text: "Pay on Safepay's secure page. We never see your card number." },
    b.payment.test && { id: "test", title: "Test payment", text: "Skips the card page so you can try the whole booking." },
    b.payment.transfer && { id: "transfer", title: "Bank transfer", text: "Send it from your bank app. We confirm once it arrives." },
  ].filter(Boolean) as { id: string; title: string; text: string }[], [b.payment]);
  const [way, setWay] = useState(ways[0]?.id ?? "");
  const [reference, setReference] = useState("");
  const { busy, error, send } = useSend(done);
  const lost = error?.field === "slot";
  const bank = b.payment.transfer;
  return (<><h1 tabIndex={-1}>Pay to confirm your consultation</h1><p className="lead">Your terms are signed. Your consultation is booked when the fee is paid.</p>
    {b.payment.test && <p className="testbar">This site is in test mode. No money is taken.</p>}
    {cancelled && !error && <p className="testbar" role="status">You left the card page before paying. No booking was made yet, so choose how to pay below.</p>}
    <form onSubmit={(e) => { e.preventDefault(); send(`${path}/pay`, { method: way, reference }); }}>
      <fieldset><legend className="legend" style={{ marginBottom: 10 }}>How do you want to pay?</legend><div className="ways">{ways.map((w) =>
        <div className="way" key={w.id}><label><input type="radio" name="way" checked={way === w.id} onChange={() => setWay(w.id)} /><span><b>{w.title}</b>{w.text}</span></label>
          {w.id === "transfer" && way === "transfer" && bank && <div className="more">
            <dl><dt>Bank</dt><dd>{bank.bank}</dd><dt>Account name</dt><dd>{bank.title}</dd><dt>IBAN</dt><dd>{bank.iban}</dd><dt>Amount</dt><dd>{pkr(b.feePkr)}</dd><dt>Message</dt><dd>{b.ref}</dd></dl>
            <div className="field"><label htmlFor="reference">Transaction ID from your bank app</label><input id="reference" maxLength={60} value={reference} aria-invalid={error?.field === "reference" || undefined} onChange={(e) => setReference(e.target.value)} /></div></div>}
        </div>)}</div></fieldset>
      <p className="total"><span>Total</span><span>{pkr(b.feePkr)}</span></p>
      <Err e={error} />
      <div>{lost ? <button type="button" className="btn" onClick={reload}>Choose another time</button>
        : <button className="btn" disabled={busy || !way}>{busy ? "One moment" : way === "transfer" ? "I have sent the transfer" : `Pay ${pkr(b.feePkr)}`}</button>}</div>
    </form></>);
}

const Waiting = ({ b }: { b: BookingView }) => (<><h1 tabIndex={-1}>We are checking your transfer</h1>
  <p className="lead">Your time is held: {formatSlot(b.slot!, tz)}. We will email {b.email} when the transfer arrives.</p>
  <p>Your transfer reference is <b>{b.transferRef}</b>. You can close this page.</p></>);

const Released = () => (<><h1 tabIndex={-1}>This consultation is not booked</h1><p className="lead">We could not find your transfer, so the time was released. If you sent it, call {clinic.phone} with your bank receipt.</p>
  <Link className="btn" href="/book#form">Book a new consultation</Link></>);

const Confirmed = ({ b, path }: { b: BookingView; path: string }) => (<><svg className="done-mark" viewBox="0 0 64 64" aria-hidden="true"><circle pathLength={1} cx="32" cy="32" r="29" /><path pathLength={1} d="m20 33 8.500 8.500L45 24" /></svg>
  <h1 tabIndex={-1}>Your consultation is booked</h1>
  <p className="lead">A dentist will {b.callMethod === "whatsapp" ? "call you on WhatsApp" : "phone you"} on {b.phone}, {formatSlot(b.slot!, tz)}.</p>
  {b.payment.test ? <p className="testbar">This was a test. No money was taken, and no dentist will call.</p> : <p>We are emailing the details to {b.email} and to the clinic.</p>}
  <div className="acts"><a className="btn" href={`/api${path}/calendar.ics`}>Add to calendar</a><a className="btn plain" href={`/api${path}/signed-terms.pdf`}>Download signed terms</a></div>
  <ul className="next"><li>Keep your phone near you. We try twice, ten minutes apart.</li><li>Have a list of your medicines and allergies ready.</li><li>To move it, tell us at least 24 hours before on {clinic.phone}.</li></ul></>);
