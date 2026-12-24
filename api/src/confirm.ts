import { many, update, confirmOnce, byToken, type Booking } from "./db";
import { addToCalendly, CalendlyError } from "./calendly";
import { cardPaymentDone } from "./payments";
import { mailClinicConfirmed, mailCustomerConfirmed } from "./mail";
import { env } from "./env";

const sending = new Set<string>();

/** Sends whichever confirmation emails have not gone out yet. Safe to call again. */
async function sendConfirmations(ref: string, token: string) {
  if (sending.has(ref)) return;
  sending.add(ref);
  try {
    const b = byToken(token)!;
    update(ref, { mail_tries: b.mail_tries + 1 });
    if (!b.mail_customer) await mailCustomerConfirmed(b).then(() => update(ref, { mail_customer: 1 }), (e) => console.error(`[mail] customer ${ref}:`, e.message));
    if (!b.mail_clinic) await mailClinicConfirmed(b).then(() => update(ref, { mail_clinic: 1 }), (e) => console.error(`[mail] clinic ${ref}:`, e.message));
  } finally { sending.delete(ref); }
}

/** Puts a paid booking in Calendly. If that fails it is tried again later, and the clinic's email says so. */
async function sendToCalendly(token: string) {
  const b = byToken(token)!;
  if (!env.calendly || b.calendly_event || b.status !== "confirmed" || sending.has(`cal-${b.ref}`)) return;
  sending.add(`cal-${b.ref}`);
  try {
    update(b.ref, { calendly_event: await addToCalendly(b), calendly_next: 0 });
  } catch (e) {
    const tries = b.calendly_tries + 1, status = e instanceof CalendlyError ? e.status : 0;
    const final = status === 400 || status === 404 || tries >= 30 || Date.parse(b.slot!) < Date.now();
    update(b.ref, { calendly_tries: tries, calendly_next: final ? 0 : Date.now() + Math.min(60, 2 ** tries) * 60_000 });
    console.error(`[calendly] ${b.ref}:`, (e as Error).message, final ? "(add it by hand)" : "(will try again)");
  } finally { sending.delete(`cal-${b.ref}`); }
}

export async function confirmBooking(b: Booking) {
  if (!confirmOnce(b.ref)) return;
  // Marked first, so a restart right here still gets the booking into the calendar.
  if (env.calendly) update(b.ref, { calendly_next: Date.now() + 60_000 });
  await sendToCalendly(b.token);
  await sendConfirmations(b.ref, b.token);
}

/** Checks one card payment with Safepay and confirms the booking if it went through. */
export async function checkCard(b: Booking) {
  if (b.status !== "open" || b.payment_method !== "card" || !b.payment_ref) return;
  if (await cardPaymentDone(b.payment_ref)) await confirmBooking(b);
}

/** Catches patients who paid and closed the tab, and retries emails that failed. */
export async function sweep() {
  if (env.safepay) {
    for (const b of many("SELECT * FROM bookings WHERE status = 'open' AND payment_method = 'card' AND payment_started > ?", Date.now() - 24 * 3_600_000)) {
      await checkCard(b).catch((e) => console.error(`[safepay] ${b.ref}:`, e.message));
    }
  }
  if (env.calendly) {
    for (const b of many("SELECT * FROM bookings WHERE status = 'confirmed' AND calendly_event IS NULL AND calendly_next > 0 AND calendly_next < ?", Date.now())) await sendToCalendly(b.token);
  }
  for (const b of many("SELECT * FROM bookings WHERE status = 'confirmed' AND (mail_customer = 0 OR mail_clinic = 0) AND mail_tries < 10")) {
    await sendConfirmations(b.ref, b.token);
  }
}
