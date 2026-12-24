import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

/* A stand-in for Calendly, so the tests never touch a real account. */
const U = "https://api.calendly.com/users/ME", T = "https://api.calendly.com/event_types/CALL";
const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
let open = ["05:00", "05:15", "05:30", "05:45", "06:00"].map((t) => `${day}T${t}:00Z`);
let failWith = 0;
const made: any[] = [];
const fake = createServer((req, res) => {
  let raw = ""; req.on("data", (c) => (raw += c)).on("end", () => {
    const url = new URL(req.url!, "http://x"), send = (s: number, d: unknown) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(JSON.stringify(d)); };
    if (req.headers.authorization !== "Bearer test-token") return send(401, { message: "bad token" });
    if (url.pathname === "/users/me") return send(200, { resource: { uri: U } });
    if (url.pathname === "/event_types") return send(200, { collection: [
      { uri: "other", name: "Other", slug: "other", scheduling_url: "https://calendly.com/me/other", duration: 30 },
      { uri: T, name: "Call", slug: "call", scheduling_url: "https://calendly.com/me/call", duration: 15, locations: [{ kind: "outbound_call" }],
        custom_questions: [{ name: "Anything to share?", type: "text", position: 0, enabled: true, required: false }] }] });
    if (url.pathname === "/event_type_available_times") { assert.equal(url.searchParams.get("event_type"), T); return send(200, { collection: open.map((start_time) => ({ status: "available", start_time })) }); }
    if (url.pathname === "/scheduled_events") return send(200, { collection: [] });
    if (url.pathname === "/invitees") {
      if (failWith) return send(failWith, { message: "failed on purpose" });
      const b = JSON.parse(raw); made.push(b);
      open = open.filter((t) => Date.parse(t) !== Date.parse(b.start_time));
      return send(201, { resource: { event: `https://api.calendly.com/scheduled_events/E${made.length}` } });
    }
    send(404, {});
  });
});

const dir = mkdtempSync(join(tmpdir(), "dental-cal-"));
let server: Server, base = "";
before(async () => {
  await new Promise<void>((ok) => fake.listen(0, "127.0.0.1", ok));
  Object.assign(process.env, {
    SKIP_ENV_FILE: "1", DATA_DIR: dir, OUTBOX_DIR: join(dir, "outbox"), PUBLIC_URL: "http://localhost:3001", SAFEPAY_PUBLIC_KEY: "", SAFEPAY_SECRET_KEY: "", SMTP_HOST: "", BANK_IBAN: "",
    CALENDLY_TOKEN: "test-token", CALENDLY_EVENT: "https://calendly.com/me/call/", CALENDLY_API: `http://127.0.0.1:${(fake.address() as any).port}`,
  });
  const { app } = await import("./app");
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as any).port}/api/bookings`;
});
after(() => { server.close(); fake.close(); });

const call = async (path: string, body?: unknown) => {
  const r = await fetch(base + path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, data: (await r.json()) as any };
};
const image = "data:image/png;base64," + readFileSync(new URL("./test-signature.png", import.meta.url)).toString("base64");
const start = async () => (await call("", { name: "Sara Khan", phone: "0300 1234567", email: "sara@example.com", treatment: "filling", location: "city", teeth: [], notes: "Private note" })).data.token as string;
const slotsOf = async (t: string) => (await call(`/${t}/slots`)).data.flatMap((d: any) => d.slots) as { iso: string; free: boolean }[];
const toPayment = async () => {
  const { termsVersion } = await import("@clinic/shared");
  const t = await start(), slot = (await slotsOf(t)).find((s) => s.free)!.iso;
  assert.equal((await call(`/${t}/time`, { slot, callMethod: "phone" })).data.step, "terms");
  assert.equal((await call(`/${t}/sign`, { accepted: true, version: termsVersion, name: "Sara Khan", method: "typed", image })).data.step, "payment");
  return { t, slot };
};
const clinicMail = (ref: string) => readFileSync(join(dir, "outbox", `${ref}-clinic-confirmed.eml`), "utf8").replace(/=\r?\n/g, "");

test("times come from Calendly, and it hears about a booking only after payment", async () => {
  const { t, slot } = await toPayment();
  assert.equal(slot, `${day}T10:00:00+05:00`);
  assert.equal(made.length, 0);
  assert.equal((await slotsOf(await start())).find((s) => s.iso === slot)!.free, false);
  const paid = await call(`/${t}/pay`, { method: "test" });
  assert.equal(paid.data.step, "confirmed");
  assert.equal(made.length, 1);
  assert.equal(made[0].start_time, `${day}T05:00:00.000Z`);
  assert.deepEqual(made[0].location, { kind: "outbound_call", location: "+923001234567" });
  assert.equal(made[0].invitee.timezone, "Asia/Karachi");
  assert.ok(!JSON.stringify(made[0]).includes("Private note"));
  assert.match(clinicMail(paid.data.ref), /Added to your calendar/);
  const row = new DatabaseSync(join(dir, "bookings.db")).prepare("SELECT * FROM bookings WHERE token = ?").get(t) as any;
  assert.ok(row.signature.length > 100); assert.ok(row.terms_at); assert.match(row.calendly_event, /scheduled_events/);
});

test("a time booked on Calendly in the meantime is not charged", async () => {
  const { t, slot } = await toPayment();
  open = open.filter((x) => Date.parse(x) !== Date.parse(slot));
  assert.equal((await call(`/${t}/pay`, { method: "test" })).status, 409);
  assert.equal((await call(`/${t}`)).data.step, "time");
  assert.equal(made.length, 1);
});

test("if Calendly fails after payment, the booking stands and is added later", async () => {
  const { t } = await toPayment();
  failWith = 500;
  const paid = await call(`/${t}/pay`, { method: "test" });
  assert.equal(paid.data.step, "confirmed");
  assert.match(clinicMail(paid.data.ref), /Not added yet/);
  failWith = 0;
  const { byToken, update } = await import("./db"), { sweep } = await import("./confirm");
  update(paid.data.ref, { calendly_next: 1 });
  await sweep(); await sweep();
  assert.equal(made.length, 2);
  assert.ok(byToken(t)!.calendly_event);
});

test("two people cannot hold the same Calendly time", async () => {
  const [a, b] = [await start(), await start()], slot = (await slotsOf(a)).find((s) => s.free)!.iso;
  const rs = await Promise.all([a, b].map((t) => call(`/${t}/time`, { slot, callMethod: "phone" })));
  assert.deepEqual(rs.map((r) => r.status).sort(), [200, 409]);
});
