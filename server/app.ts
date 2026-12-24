import { createHash } from "node:crypto";
import { z } from "zod";
import { allTeeth, callRules, checkEmail, checkPhone, clinic, termsAsText, termsVersion, treatmentIds } from "@clinic/shared";
import { byClinicKey, byToken, createBooking, holdSlot, stepOf, tooMany, update, view, type Booking } from "./db";
import { isFree, openDays } from "./slots";
import { startCardPayment } from "./payments";
import { checkCard, confirmBooking, sweepIfDue } from "./confirm";
import { agreementPdf } from "./agreement";
import { calendarFile, mailReleased, mailTransferStarted } from "./mail";
import { env } from "./env";

class Problem extends Error { constructor(public status: number, message: string, public field?: string) { super(message); } }

interface Call { params: Record<string, string>; body: unknown; ip: string; agent: string }
type Route = (c: Call) => Promise<Response | object>;
const routes: { method: string; parts: string[]; run: Route }[] = [];
const on = (method: "GET" | "POST", path: string, run: Route) => { routes.push({ method, parts: path.split("/"), run }); };
const file = (data: string | Buffer, type: string, name: string) =>
  new Response(data as BodyInit, { headers: { "Content-Type": type, "Content-Disposition": `attachment; filename="${name}"` } });

/** Small per-address limit so one visitor cannot flood the clinic. */
const limit = async (name: string, c: Call, max: number, minutes: number) => {
  if (await tooMany(`${name}:${c.ip}`, max, minutes)) throw new Problem(429, "Too many tries. Wait a few minutes, then try again.");
};

const read = <T extends z.ZodType>(schema: T, body: unknown): z.infer<T> => {
  const r = schema.safeParse(body);
  if (r.success) return r.data;
  const first = r.error.issues[0]!;
  throw new Problem(400, first.message, String(first.path[0] ?? ""));
};
const booking = async (c: Call) => {
  const b = await byToken(c.params.token!);
  if (!b) throw new Problem(404, "We could not find this booking. Start again from the home page.");
  return b;
};
/** Steps can only be done in order, and nothing changes after payment. */
const needs = (b: Booking, ...steps: ReturnType<typeof stepOf>[]) => {
  if (!steps.includes(stepOf(b))) throw new Problem(409, "This step is not open. Refresh the page to see where you are.");
};
const again = async (b: Booking) => (await byToken(b.token))!;
const fresh = async (b: Booking) => view(await again(b));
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

on("GET", "health", async () => ({ ok: true }));
/** Vercel calls this once a day, see vercel.json. It only finishes work that is already due. */
on("GET", "cron", async () => { await sweepIfDue(); return { ok: true }; });

on("POST", "bookings", async (c) => {
  await limit("create", c, 12, 60);
  return Response.json({ token: await createBooking(read(newBooking, c.body)) }, { status: 201 });
});

on("GET", "bookings/:token", async (c) => view(await booking(c)));

/** Calendly may be down for a moment. The patient then sees what to do, and the reason goes to the log. */
const calendar = <T>(p: Promise<T>) => p.catch((e) => {
  console.error("[calendly]", e.message);
  throw new Problem(502, `The calendar did not open. Try again in a minute, or call us on ${clinic.phone}.`);
});

on("GET", "bookings/:token/slots", async (c) => calendar(openDays((await booking(c)).ref)));

on("POST", "bookings/:token/time", async (c) => {
  const b = await booking(c);
  needs(b, "time", "terms", "payment");
  const d = read(z.object({ slot: z.string("Choose a time."), callMethod: z.enum(["phone", "whatsapp"], "Choose how we should call you.") }), c.body);
  const free = await calendar(isFree(d.slot, b.ref));
  needs(await again(b), "time", "terms", "payment");
  if (!free || !(await holdSlot(b.ref, d.slot, d.callMethod, hold()))) throw new Problem(409, "Someone just took that time. Choose another one.", "slot");
  return fresh(b);
});

/** Agreeing and signing happen together, so a signature always belongs to the exact terms on screen. */
on("POST", "bookings/:token/sign", async (c) => {
  const b = await booking(c);
  needs(b, "terms");
  const d = read(z.object({
    accepted: z.literal(true, "Tick the box to agree to the terms."),
    version: z.string(),
    name: z.string("Enter your full name.").transform(oneLine).pipe(z.string().min(2, "Enter your full name.").max(80)),
    method: z.enum(["drawn", "typed"]),
    image: z.string("Add your signature.").regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/, "Add your signature.").max(300_000, "That signature is too large. Clear it and sign again."),
  }), c.body);
  if (d.version !== termsVersion) throw new Problem(409, "The terms have changed. Refresh the page and read them again.");
  const png = Buffer.from(d.image.slice(22), "base64");
  if (png.length < 100 || png.readUInt32BE(0) !== 0x89504e47) throw new Problem(400, "Add your signature.", "image");
  const at = new Date().toISOString(), text = termsAsText();
  const hash = createHash("sha256").update([b.ref, termsVersion, text, d.name, at].join("\n")).update(png).digest("hex");
  await update(b.ref, {
    terms_version: termsVersion, terms_text: text, terms_at: at,
    signature: png, signed_name: d.name, signed_method: d.method, signed_at: at, signed_ip: c.ip,
    signed_agent: c.agent.slice(0, 300), signed_hash: hash, held_until: hold(),
  });
  return fresh(b);
});

on("POST", "bookings/:token/pay", async (c) => {
  await limit("pay", c, 20, 60);
  let b = await booking(c);
  needs(b, "payment");
  const d = read(z.object({ method: z.enum(["test", "card", "transfer"], "Choose how to pay."), reference: z.string().transform(oneLine).pipe(z.string().max(60)).default("") }), c.body);
  // Someone may have booked this time on Calendly itself, so look before taking money.
  const open = !env.calendly || await calendar(isFree(b.slot!, b.ref));
  b = await again(b);
  needs(b, "payment");
  if (!open || Date.parse(b.slot!) < Date.now() || !(await holdSlot(b.ref, b.slot!, b.call_method!, hold()))) {
    needs(await again(b), "payment");
    await update(b.ref, { slot: null, held_until: null });
    throw new Problem(409, "Your time was held for a while but has now gone. Choose another one. Your signature is saved.", "slot");
  }

  if (d.method === "test") {
    if (!env.testPayments) throw new Problem(403, "Test payments are off.");
    await update(b.ref, { payment_method: "test", payment_ref: "TEST" });
    await confirmBooking(b);
    return fresh(b);
  }
  if (d.method === "transfer") {
    if (!env.bank) throw new Problem(400, "Bank transfer is not available. Choose another way to pay.");
    if (d.reference.length < 4) throw new Problem(400, "Enter the transaction ID from your bank app.", "reference");
    await update(b.ref, { payment_method: "transfer", payment_ref: d.reference, status: "waiting" });
    await mailTransferStarted(await again(b)).catch((e) => console.error(`[mail] transfer ${b.ref}:`, e.message));
    return fresh(b);
  }
    if (!env.safepay) throw new Problem(400, "Card payment is not available. Choose another way to pay.");
    // Someone may have paid on an earlier checkout page: never charge twice.
    await checkCard(b);
    if ((await again(b)).status === "confirmed") return fresh(b);
    const { tracker, url } = await startCardPayment(b).catch((e) => {
      console.error(`[safepay] ${b.ref}:`, e.message);
      throw new Problem(502, "The card page did not open. No money was taken. Try again in a minute.");
    });
    // The card page works for an hour, so keep the time a little longer than that.
    await update(b.ref, { payment_method: "card", payment_ref: tracker, payment_started: Date.now(), held_until: Date.now() + 75 * 60_000 });
    return { ...(await fresh(b)), redirect: url };
});

on("POST", "bookings/:token/check-payment", async (c) => {
  const b = await booking(c);
  await checkCard(b).catch((e) => console.error(`[safepay] ${b.ref}:`, e.message));
  return fresh(b);
});

on("GET", "bookings/:token/calendar.ics", async (c) => {
  const b = await booking(c);
  needs(b, "confirmed");
  return file(calendarFile(b), "text/calendar; charset=utf-8", `call-${b.ref}.ics`);
});
on("GET", "bookings/:token/signed-terms.pdf", async (c) => {
  const b = await booking(c);
  if (!b.signed_at) throw new Problem(404, "These terms are not signed yet.");
  return file(await agreementPdf(b), "application/pdf", `signed-terms-${b.ref}.pdf`);
});

/* The clinic's private link for checking a bank transfer. */
const clinicBooking = async (c: Call) => {
  const b = await byClinicKey(c.params.key!);
  if (!b) throw new Problem(404, "This link does not match a booking.");
  return b;
};
on("GET", "clinic/:key", async (c) => view(await clinicBooking(c)));
on("POST", "clinic/:key/:action", async (c) => {
  const b = await clinicBooking(c);
  if (b.status !== "waiting") throw new Problem(409, "This booking has already been dealt with.");
  if (c.params.action === "confirm") await confirmBooking(b);
  else if (c.params.action === "release") {
    await update(b.ref, { status: "released" });
    await mailReleased(b).catch((e) => console.error(`[mail] release ${b.ref}:`, e.message));
  } else throw new Problem(404, "Unknown action.");
  return fresh(b);
});

const MAX_BODY = 400_000;
async function readBody(req: Request) {
  if (req.method !== "POST" || !req.headers.get("content-type")?.includes("application/json")) return {};
  const tooLarge = () => new Problem(413, "That is too large to send.");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) throw tooLarge();
  const text = await req.text();
  if (text.length > MAX_BODY) throw tooLarge();
  try { return JSON.parse(text || "{}"); } catch { throw new Problem(400, "The request could not be read."); }
}

async function answer(req: Request): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/^\/api\//, "").replace(/\/$/, "").split("/");
  const match = (parts: string[]) => parts.length === path.length && parts.every((p, i) => p.startsWith(":") || p === path[i]);
  const route = routes.find((r) => r.method === req.method && match(r.parts));
  if (!route) throw new Problem(404, "Not found.");
  if (env.missing.length && route.parts[0] !== "health") {
    console.error(`Booking is closed until these are set: ${env.missing.join("; ")}`);
    throw new Problem(503, `Online booking is not open yet. Please call us on ${clinic.phone}.`);
  }
  const params = Object.fromEntries(route.parts.flatMap((p, i) => (p.startsWith(":") ? [[p.slice(1), decodeURIComponent(path[i]!)]] : [])));
  // The last address is the one our own proxy saw. Anything before it can be made up by the visitor.
  const ip = req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
  const out = await route.run({ params, ip, agent: req.headers.get("user-agent") ?? "", body: await readBody(req) });
  return out instanceof Response ? out : Response.json(out);
}

export async function handle(req: Request): Promise<Response> {
  let res: Response;
  try { res = await answer(req); } catch (err) {
    if (err instanceof Problem) res = Response.json({ error: err.message, field: err.field }, { status: err.status });
    else {
      console.error(err);
      res = Response.json({ error: "Something broke on our side. Try again, or call the clinic." }, { status: 500 });
    }
  }
  res.headers.set("Cache-Control", "no-store");
  return res;
}
