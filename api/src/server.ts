import { app } from "./app";
import { env } from "./env";
import { eventType } from "./calendly";
import { sweep } from "./confirm";

app.listen(env.port, "127.0.0.1", () => {
  console.log(`API ready on port ${env.port}`);
  console.log(env.safepay ? `Card payments: Safepay (${env.safepay.env})` : env.testPayments ? "Card payments: TEST MODE, no money is taken" : "Card payments: off");
  console.log(env.bank ? "Bank transfer: on" : "Bank transfer: off");
  if (!env.calendly) console.log("Calendar: the clinic's own call times (no Calendly token)");
  else eventType().then(
    ({ type }) => console.log(`Calendar: Calendly, "${type.name}", ${type.duration} minutes (${type.scheduling_url})`),
    (e) => console.error(`Calendar: CALENDLY IS NOT WORKING, so nobody can pick a time: ${e.message}`));
  console.log(env.smtp ? `Email: ${env.smtp.host}` : `Email: saved to ${env.outboxDir}, not sent`);
});
let busy = false;
setInterval(async () => {
  if (busy) return;
  busy = true;
  await sweep().catch(console.error);
  busy = false;
}, 60_000);
