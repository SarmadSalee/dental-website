import { callRules, clinic, pkr } from "./clinic";

/**
 * SAMPLE TERMS. Have a lawyer review them before you take real bookings.
 * Change termsVersion whenever the wording changes: each signed copy keeps
 * the exact text and version the patient agreed to.
 */
export const termsVersion = "2026-12-24c";

export const terms: { title: string; body: string }[] = [
  { title: "What you are booking", body: `A ${callRules.minutes}-minute phone or WhatsApp consultation with a dentist from ${clinic.name}. We call you at the time you choose.` },
  { title: "What the consultation can and cannot do", body: "The dentist will talk through your concern and suggest a next step. The consultation is not a diagnosis, and no treatment is promised or started by phone. A diagnosis needs an exam at the clinic." },
  { title: "Emergencies", body: `Do not wait for a consultation if you have swelling that affects your breathing or swallowing, bleeding that will not stop, or a serious injury. Call ${clinic.emergencyNumber} or go to the nearest hospital.` },
  { title: "Fee", body: `The consultation costs ${pkr(callRules.feePkr)}, paid when you book. Any treatment is quoted and paid for separately.` },
  { title: "Moving or cancelling", body: "Tell us at least 24 hours before your call and we will move it or refund the full fee. With less notice, or if you do not answer, the fee is not refunded. If we miss the call, you choose a new time or a full refund." },
  { title: "Being reachable", body: "Please give a number that works and keep your phone near you. We try twice, ten minutes apart, before we mark the call as missed." },
  { title: "Your information", body: `We use the details, tooth markings and notes you give us to prepare for your call, contact you and keep your record. We do not sell them. Our calendar provider, Calendly, may receive your name, number, email and call time, but not your health notes. Card payments are handled by our payment provider and we never see your card number. To see, correct or delete your information, write to ${clinic.email}.` },
  { title: "Booking for someone else", body: "If the patient is under 18, a parent or legal guardian must book, sign and be on the call." },
  { title: "Signing electronically", body: "You agree that your electronic signature has the same meaning as a handwritten one for this booking. We save the signature with the date, time and internet address it came from, and send you a copy." },
];

export const termsAsText = () =>
  terms.map((t, i) => `${i + 1}. ${t.title}\n${t.body}`).join("\n\n");
