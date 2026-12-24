import SafepayModule from "@sfpy/node-core";
import { env } from "./env";
import type { Booking } from "./db";

/** The package is CommonJS, so the class can sit on either level of the import. */
const Safepay: any = (SafepayModule as any).Safepay ?? (SafepayModule as any).default ?? SafepayModule;

const client = () => {
  if (!env.safepay) throw new Error("Safepay is not set up");
  return new Safepay(env.safepay.secretKey, {
    authType: "secret",
    host: env.safepay.env === "production" ? "https://api.getsafepay.com" : "https://sandbox.api.getsafepay.com",
  });
};

/** Opens a Safepay checkout. Returns the tracker to store and the page to send the patient to. */
export async function startCardPayment(b: Booking) {
  const safepay = client();
  const session = await safepay.payments.session.setup({
    merchant_api_key: env.safepay!.publicKey,
    intent: "CYBERSOURCE",
    mode: "payment",
    currency: "PKR",
    amount: b.fee * 100, // lowest denomination (paisa)
    metadata: { order_id: b.ref, source: "hosted" },
  });
  const tracker: string = session.data.tracker.token;
  const passport = await safepay.client.passport.create();
  const back = `${env.publicUrl}/book/${b.token}`;
  const url: string = safepay.checkout.createCheckoutUrl({
    env: env.safepay!.env, tbt: passport.data, tracker, source: "hosted",
    redirect_url: `${back}?paid=check`, cancel_url: `${back}?paid=cancelled`,
  });
  return { tracker, url };
}

/** Asks Safepay itself, so nobody can fake a payment by opening the return link. */
export async function cardPaymentDone(tracker: string) {
  const res = await client().reporter.payments.fetch(tracker);
  const state = res?.data?.tracker?.state ?? res?.data?.state ?? res?.tracker?.state;
  return state === "TRACKER_ENDED";
}
