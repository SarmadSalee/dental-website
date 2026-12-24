import { byToken, claimWork, confirmOnce, many, update, type Booking } from "./db";
import { addToCalendly, CalendlyError } from "./calendly";
import { cardPaymentDone } from "./payments";
import { mailClinicConfirmed, mailCustomerConfirmed } from "./mail";
import { env } from "./env";

/** Puts a paid booking in Calendly. If that fails it is tried again later, and the clinic's email says so. */
async function sendToCalendly(b: Booking) {
  try {
    await update(b.ref, { calendly_event: await addToCalendly(b), calendly_next: 0 });
  } catch (e) {
    const tries = b.calendly_tries + 1, status = e instanceof CalendlyError ? e.status : 0;
    const final = status === 400 || status === 404 || tries >= 30 || Date.parse(b.slot!) < Date.now();
    await update(b.ref, { calendly_tries: tries, calendly_next: final ? 0 : Date.now() + Math.min(60, 2 ** tries) * 60_000 });
    console.error(`[calendly] ${b.ref}:`, (e as Error).message, final ? "(add it by hand)" : "(will try again)");
  }
}

/** Does whatever a confirmed booking still needs: the calendar entry, then the two emails. Safe to call again. */
async function finish({ ref, token }: Booking) {
  if (!(await claimWork(ref))) return;
  try {
    let b = (await byToken(token))!;
    if (env.calendly && !b.calendly_event && b.calendly_next > 0 && b.calendly_next <= Date.now()) {
      await sendToCalendly(b);
      b = (await byToken(token))!;
    }
    if (b.mail_tries >= 10 || (b.mail_customer && b.mail_clinic)) return;
    await update(ref, { mail_tries: b.mail_tries + 1 });
    if (!b.mail_customer) await mailCustomerConfirmed(b).then(() => update(ref, { mail_customer: 1 }), (e) => console.error(`[mail] customer ${ref}:`, e.message));
    if (!b.mail_clinic) await mailClinicConfirmed(b).then(() => update(ref, { mail_clinic: 1 }), (e) => console.error(`[mail] clinic ${ref}:`, e.message));
  } finally { await update(ref, { busy_until: 0 }); }
}

export async function confirmBooking(b: Booking) {
  // The calendar entry is marked as due in the same step, so a stop right here still gets it done later.
  if (await confirmOnce(b.ref, env.calendly ? Date.now() : 0)) await finish(b);
}

/** Checks one card payment with Safepay and confirms the booking if it went through. */
export async function checkCard(b: Booking) {
  if (b.status !== "open" || b.payment_method !== "card" || !b.payment_ref) return;
  if (await cardPaymentDone(b.payment_ref)) await confirmBooking(b);
}

/** Catches patients who paid and closed the tab, and retries emails and calendar entries that failed. */
export async function sweep() {
  if (env.missing.length) return;
  if (env.safepay) {
    for (const b of await many("SELECT * FROM bookings WHERE status = 'open' AND payment_method = 'card' AND payment_started > ?", Date.now() - 24 * 3_600_000)) {
      await checkCard(b).catch((e) => console.error(`[safepay] ${b.ref}:`, e.message));
    }
  }
  const due = await many(`SELECT * FROM bookings WHERE status = 'confirmed' AND busy_until < ?
    AND (((mail_customer = 0 OR mail_clinic = 0) AND mail_tries < 10) OR (calendly_event IS NULL AND calendly_next > 0 AND calendly_next <= ?))`, Date.now(), Date.now());
  for (const b of due) await finish(b);
}

let last = 0;
export async function sweepIfDue() {
  if (Date.now() - last < 55_000) return;
  last = Date.now();
  await sweep().catch((e) => console.error("[sweep]", e.message));
}
