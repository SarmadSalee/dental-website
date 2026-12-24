import express, { type NextFunction, type Request, type Response } from "express";
import { createHash } from "node:crypto";
import { z } from "zod";
import { allTeeth, callRules, checkEmail, checkPhone, clinic, termsAsText, termsVersion, treatmentIds } from "@clinic/shared";
import { byClinicKey, byToken, createBooking, stepOf, takenSlots, update, view, type Booking } from "./db";
import { isFree, openDays } from "./slots";
import { startCardPayment } from "./payments";
import { checkCard, confirmBooking } from "./confirm";
import { agreementPdf } from "./agreement";
import { calendarFile, mailReleased, mailTransferStarted } from "./mail";
import { env } from "./env";

class Problem extends Error { constructor(public status: number, message: string, public field?: string) { super(message); } }

export const app = express();
app.disable("x-powered-by");
app.set("trust proxy", "loopback");
app.use(express.json({ limit: "400kb" }));
app.use((_q, res, next) => { res.set("Cache-Control", "no-store"); next(); });

/** Small per-address limit so one visitor cannot flood the clinic. */
const hits = new Map<string, number[]>();
const limit = (name: string, max: number, minutes: number) => (req: Request, _res: Response, next: NextFunction) => {
  const key = `${name}:${req.ip}`, now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => t > now - minutes * 60_000);
  if (recent.length >= max) throw new Problem(429, "Too many tries. Wait a few minutes, then try again.");
  hits.set(key, [...recent, now]);
  if (hits.size > 5000) hits.clear();
  next();
};

const read = <T extends z.ZodType>(schema: T, body: unknown): z.infer<T> => {
  const r = schema.safeParse(body);
  if (r.success) return r.data;
  const first = r.error.issues[0]!;
  throw new Problem(400, first.message, String(first.path[0] ?? ""));
};
const booking = (req: Request) => {
  const b = byToken(String(req.params.token));
  if (!b) throw new Problem(404, "We could not find this booking. Start again from the home page.");
  return b;
};
/** Steps can only be done in order, and nothing changes after payment. */
const needs = (b: Booking, ...steps: ReturnType<typeof stepOf>[]) => {
  if (!steps.includes(stepOf(b))) throw new Problem(409, "This step is not open. Refresh the page to see where you are.");
};
const fresh = (b: Booking) => view(byToken(b.token)!);
const hold = () => Date.now() + callRules.holdMinutes * 60_000;

const oneLine = (s: string) => s.replace(/[\r\n\t]+/g, " ").trim();
const checked = (check: typeof checkPhone, missing: string) => z.string(missing).max(200, missing).transform((s, ctx) => {
  const r = check(s);
  if (r.error !== undefined) { ctx.addIssue({ code: "custom", message: r.error }); return z.NEVER; }
  return r.value;
});
const newBooking = z.object({
  name: z.string("Enter your name.").transform(oneLine).pipe(z.string().min(2, "Enter your full name.").max(80, "Shorten your name to 80 characters.")),
  phone: checked(checkPhone, "Enter your mobile number."),
  email: checked(checkEmail, "Enter your email."),
  treatment: z.string("Choose what you need.").refine((t) => treatmentIds.includes(t), "Choose what you need."),
  location: z.string("Choose a clinic.").refine((l) => clinic.locations.some((c) => c.id === l), "Choose a clinic."),
  teeth: z.array(z.number().refine((t) => allTeeth.includes(t))).max(32).default([]).transform((t) => [...new Set(t)]),
  notes: z.string().trim().max(600, "Shorten your notes to 600 characters.").default(""),
});

app.get("/api/health", (_q, res) => { res.json({ ok: true }); });

app.post("/api/bookings", limit("create", 12, 60), (req, res) => {
  const b = createBooking(read(newBooking, req.body));
  res.status(201).json({ token: b.token });
});

app.get("/api/bookings/:token", (req, res) => { res.json(view(booking(req))); });

/** Calendly may be down for a moment. The patient then sees what to do, and the reason goes to the log. */
const calendar = <T>(p: Promise<T>) => p.catch((e) => {
  console.error("[calendly]", e.message);
  throw new Problem(502, `The calendar did not open. Try again in a minute, or call us on ${clinic.phone}.`);
});

app.get("/api/bookings/:token/slots", async (req, res) => { res.json(await calendar(openDays(booking(req).ref))); });

app.post("/api/bookings/:token/time", async (req, res) => {
  const b = booking(req);
  needs(b, "time", "terms", "payment");
  const d = read(z.object({ slot: z.string("Choose a time."), callMethod: z.enum(["phone", "whatsapp"], "Choose how we should call you.") }), req.body);
  const free = await calendar(isFree(d.slot, b.ref));
  needs(byToken(b.token)!, "time", "terms", "payment");
  // Checked again after the wait, because someone else may have taken it meanwhile.
  if (!free || takenSlots(b.ref).has(d.slot)) throw new Problem(409, "Someone just took that time. Choose another one.", "slot");
  update(b.ref, { slot: d.slot, call_method: d.callMethod, held_until: hold() });
  res.json(fresh(b));
});

/** Agreeing and signing happen together, so a signature always belongs to the exact terms on screen. */
app.post("/api/bookings/:token/sign", (req, res) => {
  const b = booking(req);
  needs(b, "terms");
  const d = read(z.object({
    accepted: z.literal(true, "Tick the box to agree to the terms."),
    version: z.string(),
    name: z.string("Enter your full name.").transform(oneLine).pipe(z.string().min(2, "Enter your full name.").max(80)),
    method: z.enum(["drawn", "typed"]),
    image: z.string("Add your signature.").regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/, "Add your signature.").max(300_000, "That signature is too large. Clear it and sign again."),
  }), req.body);
  if (d.version !== termsVersion) throw new Problem(409, "The terms have changed. Refresh the page and read them again.");
  const png = Buffer.from(d.image.slice(22), "base64");
  if (png.length < 100 || png.readUInt32BE(0) !== 0x89504e47) throw new Problem(400, "Add your signature.", "image");
  const at = new Date().toISOString(), text = termsAsText();
  const hash = createHash("sha256").update([b.ref, termsVersion, text, d.name, at].join("\n")).update(png).digest("hex");
  update(b.ref, {
    terms_version: termsVersion, terms_text: text, terms_at: at,
    signature: png, signed_name: d.name, signed_method: d.method, signed_at: at, signed_ip: req.ip ?? "",
    signed_agent: String(req.headers["user-agent"] ?? "").slice(0, 300), signed_hash: hash, held_until: hold(),
  });
  res.json(fresh(b));
});

app.post("/api/bookings/:token/pay", limit("pay", 20, 60), async (req, res) => {
  let b = booking(req);
  needs(b, "payment");
  const d = read(z.object({ method: z.enum(["test", "card", "transfer"], "Choose how to pay."), reference: z.string().transform(oneLine).pipe(z.string().max(60)).default("") }), req.body);
  // Someone may have booked this time on Calendly itself, so look before taking money.
  const open = !env.calendly || await calendar(isFree(b.slot!, b.ref));
  b = byToken(b.token)!;
  needs(b, "payment");
  if (!open || takenSlots(b.ref).has(b.slot!) || Date.parse(b.slot!) < Date.now()) {
    update(b.ref, { slot: null, held_until: null });
    throw new Problem(409, "Your time was held for a while but has now gone. Choose another one. Your signature is saved.", "slot");
  }
  update(b.ref, { held_until: hold() });

  if (d.method === "test") {
    if (!env.testPayments) throw new Problem(403, "Test payments are off.");
    update(b.ref, { payment_method: "test", payment_ref: "TEST" });
    await confirmBooking(b);
    res.json(fresh(b));
  } else if (d.method === "transfer") {
    if (!env.bank) throw new Problem(400, "Bank transfer is not available. Choose another way to pay.");
    if (d.reference.length < 4) throw new Problem(400, "Enter the transaction ID from your bank app.", "reference");
    update(b.ref, { payment_method: "transfer", payment_ref: d.reference, status: "waiting" });
    mailTransferStarted(byToken(b.token)!).catch((e) => console.error(`[mail] transfer ${b.ref}:`, e.message));
    res.json(fresh(b));
  } else {
    if (!env.safepay) throw new Problem(400, "Card payment is not available. Choose another way to pay.");
    // Someone may have paid on an earlier checkout page: never charge twice.
    await checkCard(b);
    if (byToken(b.token)!.status === "confirmed") { res.json(fresh(b)); return; }
    const { tracker, url } = await startCardPayment(b).catch((e) => {
      console.error(`[safepay] ${b.ref}:`, e.message);
      throw new Problem(502, "The card page did not open. No money was taken. Try again in a minute.");
    });
    // The card page works for an hour, so keep the time a little longer than that.
    update(b.ref, { payment_method: "card", payment_ref: tracker, payment_started: Date.now(), held_until: Date.now() + 75 * 60_000 });
    res.json({ ...fresh(b), redirect: url });
  }
});

app.post("/api/bookings/:token/check-payment", async (req, res) => {
  const b = booking(req);
  await checkCard(b).catch((e) => console.error(`[safepay] ${b.ref}:`, e.message));
  res.json(fresh(b));
});

app.get("/api/bookings/:token/calendar.ics", (req, res) => {
  const b = booking(req);
  needs(b, "confirmed");
  res.type("text/calendar").attachment(`call-${b.ref}.ics`).send(calendarFile(b));
});
app.get("/api/bookings/:token/signed-terms.pdf", async (req, res) => {
  const b = booking(req);
  if (!b.signed_at) throw new Problem(404, "These terms are not signed yet.");
  res.type("application/pdf").attachment(`signed-terms-${b.ref}.pdf`).send(await agreementPdf(b));
});

/* The clinic's private link for checking a bank transfer. */
const clinicBooking = (req: Request) => {
  const b = byClinicKey(String(req.params.key));
  if (!b) throw new Problem(404, "This link does not match a booking.");
  return b;
};
app.get("/api/clinic/:key", (req, res) => { res.json(view(clinicBooking(req))); });
app.post("/api/clinic/:key/:action", async (req, res) => {
  const b = clinicBooking(req);
  if (b.status !== "waiting") throw new Problem(409, "This booking has already been dealt with.");
  if (req.params.action === "confirm") await confirmBooking(b);
  else if (req.params.action === "release") {
    update(b.ref, { status: "released" });
    await mailReleased(b).catch((e) => console.error(`[mail] release ${b.ref}:`, e.message));
  } else throw new Problem(404, "Unknown action.");
  res.json(view(byClinicKey(b.clinic_key)!));
});

app.use("/api", () => { throw new Problem(404, "Not found."); });
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof Problem) { res.status(err.status).json({ error: err.message, field: err.field }); return; }
  if (err?.type === "entity.too.large") { res.status(413).json({ error: "That is too large to send." }); return; }
  if (err?.type === "entity.parse.failed") { res.status(400).json({ error: "The request could not be read." }); return; }
  console.error(err);
  res.status(500).json({ error: "Something broke on our side. Try again, or call the clinic." });
});
