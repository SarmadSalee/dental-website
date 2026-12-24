import { eventType } from "./calendly";
import { sweepIfDue } from "./confirm";
import { env } from "./env";

export function start() {
  console.log(env.safepay ? `Card payments: Safepay (${env.safepay.env})` : env.testPayments ? "Card payments: TEST MODE, no money is taken" : "Card payments: off");
  console.log(env.bank ? "Bank transfer: on" : "Bank transfer: off");
  if (!env.calendly) console.log("Calendar: the clinic's own call times (no Calendly token)");
  else eventType().then(
    ({ type }) => console.log(`Calendar: Calendly, "${type.name}", ${type.duration} minutes (${type.scheduling_url})`),
    (e) => console.error(`Calendar: CALENDLY IS NOT WORKING, so nobody can pick a time: ${e.message}`));
  console.log(env.smtp ? `Email: ${env.smtp.host}` : "Email: saved in the outbox folder, not sent");
  if (env.missing.length) console.error(`Booking is CLOSED until .env has: ${env.missing.join("; ")}`);
  setInterval(() => { sweepIfDue().catch(console.error); }, 60_000).unref();
}
