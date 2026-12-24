"use client";
import { useEffect, useState } from "react";
import { callRules, formatSlot, pkr, type BookingView } from "@clinic/shared";
import { api } from "@/lib/api";

export function TransferCheck({ id }: { id: string }) {
  const path = `/clinic/${encodeURIComponent(id || "none")}`;
  const [b, setB] = useState<BookingView | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<BookingView>(path).then(setB, (e) => setError(e.message)); }, [path]);
  const act = async (a: "confirm" | "release") => {
    if (a === "release" && !window.confirm("Release this time? The patient will be told the consultation is not booked.")) return;
    setBusy(true); setError("");
    try { setB(await api<BookingView>(`${path}/${a}`, {})); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  if (!b) return <div className="sheet" role="status">{error || "Opening the booking"}</div>;
  const title = b.step === "confirmed" ? "Consultation confirmed" : b.step === "released" ? "Time released" : "Has this transfer arrived?";
  return (
    <div className="sheet"><h1>{title}</h1>
      <p className="lead">{b.step === "confirmed" ? "The patient and the clinic have been emailed." : b.step === "released" ? "The patient has been told by email." : "Look for it in your bank account before you confirm."}</p>
      <div className="sum"><dl>
        <dt>Amount</dt><dd>{pkr(b.feePkr)}</dd><dt>Transfer reference</dt><dd>{b.transferRef}</dd>
        <dt>Patient</dt><dd>{b.name}, {b.phone}</dd>{b.slot && <><dt>Time</dt><dd>{formatSlot(b.slot, callRules.timeZone)}</dd></>}<dt>Booking</dt><dd>{b.ref}</dd>
      </dl></div>
      {error && <p className="err" role="alert">{error}</p>}
      {b.step === "waiting" && <div className="acts"><button className="btn" disabled={busy} onClick={() => act("confirm")}>Confirm the consultation</button>
        <button className="btn plain" disabled={busy} onClick={() => act("release")}>Release the time</button></div>}
    </div>);
}
