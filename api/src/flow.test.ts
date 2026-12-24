import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Server } from "node:http";

const dir = mkdtempSync(join(tmpdir(), "dental-"));
Object.assign(process.env, {
  SKIP_ENV_FILE: "1", DATA_DIR: dir, OUTBOX_DIR: join(dir, "outbox"), PUBLIC_URL: "http://localhost:3001",
  SAFEPAY_PUBLIC_KEY: "", SAFEPAY_SECRET_KEY: "", SMTP_HOST: "", CALENDLY_TOKEN: "", BANK_NAME: "Test Bank", BANK_IBAN: "PK00TEST0000000000000000",
});

let server: Server, base = "";
before(async () => {
  const { app } = await import("./app");
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as any).port}/api`;
});
after(() => server.close());

/** `from` is the visitor's address, because each address may only start a few bookings an hour. */
const call = async (path: string, body?: unknown, from = "10.0.0.1") => {
  const r = await fetch(base + path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json", "X-Forwarded-For": from }, body: JSON.stringify(body) });
  return { status: r.status, data: (await r.json()) as any };
};
const person = { name: "Sara Khan", phone: "0300 1234567", email: "sara@example.com", treatment: "filling", location: "city", teeth: [16, 16], notes: "Hurts when cold" };
const image = "data:image/png;base64," + readFileSync(new URL("./test-signature.png", import.meta.url)).toString("base64");
const { checkEmail, checkPhone, termsVersion } = await import("@clinic/shared");

const start = async () => (await call("/bookings", person)).data.token as string;
const freeSlot = async (t: string) => (await call(`/bookings/${t}/slots`)).data.flatMap((d: any) => d.slots).find((s: any) => s.free).iso as string;
const toPayment = async () => {
  const t = await start();
  const slot = await freeSlot(t);
  assert.equal((await call(`/bookings/${t}/time`, { slot, callMethod: "phone" })).data.step, "terms");
  assert.equal((await call(`/bookings/${t}/sign`, { accepted: true, version: termsVersion, name: "Sara Khan", method: "typed", image })).data.step, "payment");
  return { t, slot };
};
const mails = () => { try { return readdirSync(join(dir, "outbox")); } catch { return []; } };

test("full booking confirms once and emails the customer and the clinic", async () => {
  const { t } = await toPayment();
  const [a, b] = await Promise.all([call(`/bookings/${t}/pay`, { method: "test" }), call(`/bookings/${t}/pay`, { method: "test" })]);
  assert.ok([a, b].some((r) => r.data.step === "confirmed"));
  const { data } = await call(`/bookings/${t}`);
  assert.equal(data.step, "confirmed");
  assert.deepEqual(data.teeth, [16]);
  assert.deepEqual(mails().filter((m) => m.startsWith(data.ref)).sort(), [`${data.ref}-clinic-confirmed.eml`, `${data.ref}-customer-confirmed.eml`]);
  const eml = readFileSync(join(dir, "outbox", `${data.ref}-customer-confirmed.eml`), "utf8");
  assert.match(eml, /To: sara@example\.com/);
  assert.match(eml, /\.ics/);
  assert.match(eml, /signed-terms-.*\.pdf/);
});

test("steps cannot be skipped", async () => {
  const t = await start();
  assert.equal((await call(`/bookings/${t}/pay`, { method: "test" })).status, 409);
  const signed = { accepted: true, version: termsVersion, name: "Sara", method: "typed", image };
  assert.equal((await call(`/bookings/${t}/sign`, signed)).status, 409);
  await call(`/bookings/${t}/time`, { slot: await freeSlot(t), callMethod: "phone" });
  for (const missing of ["accepted", "image", "name"]) assert.equal((await call(`/bookings/${t}/sign`, { ...signed, [missing]: undefined })).status, 400);
  assert.equal((await call(`/bookings/${t}/pay`, { method: "test" })).status, 409);
});

test("two people cannot hold the same time, and made-up times are refused", async () => {
  const [a, b] = [await start(), await start()];
  const slot = await freeSlot(a);
  const rs = await Promise.all([a, b].map((t) => call(`/bookings/${t}/time`, { slot, callMethod: "phone" })));
  assert.deepEqual(rs.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await call(`/bookings/${b}/time`, { slot: "2020-01-01T10:00:00+05:00", callMethod: "phone" })).status, 409);
});

test("bank transfer waits for the clinic, then confirms", async () => {
  const { t } = await toPayment();
  assert.equal((await call(`/bookings/${t}/pay`, { method: "transfer" })).status, 400);
  const w = await call(`/bookings/${t}/pay`, { method: "transfer", reference: "FT12345" });
  assert.equal(w.data.step, "waiting");
  const { byToken } = await import("./db");
  const key = byToken(t)!.clinic_key;
  assert.equal((await call(`/clinic/${key}/confirm`, {})).data.step, "confirmed");
  assert.equal((await call(`/clinic/${key}/release`, {})).status, 409);
  assert.ok(mails().includes(`${w.data.ref}-customer-confirmed.eml`));
});

test("an expired hold sends the patient back to pick a time and keeps the signature", async () => {
  const { t, slot } = await toPayment();
  const { byToken, update } = await import("./db");
  update(byToken(t)!.ref, { held_until: Date.now() - 1 });
  const other = await start();
  assert.equal((await call(`/bookings/${other}/time`, { slot, callMethod: "phone" })).status, 200);
  assert.equal((await call(`/bookings/${t}/pay`, { method: "test" })).status, 409);
  assert.equal((await call(`/bookings/${t}`)).data.step, "time");
  assert.equal((await call(`/bookings/${t}/time`, { slot: await freeSlot(t), callMethod: "phone" })).data.step, "payment");
});

test("a number and an email are required, and both must be usable", async () => {
  const { phone: _p, ...noPhone } = person, { email: _e, ...noEmail } = person;
  for (const [field, body] of [["phone", noPhone], ["email", noEmail]] as const) {
    const r = await call("/bookings", body, "10.0.0.2");
    assert.equal(r.status, 400); assert.equal(r.data.field, field);
  }
  for (const phone of ["", "0300 123456", "0300 12345678", "051 1234567", "0300 0000000", "1234567890", "+92 21 1234567", "0300abc4567"]) assert.ok(checkPhone(phone).error, phone);
  for (const phone of ["0300 1234567", "3001234567", "+92 300 1234567", "0092-300-1234567", "+92 (0)300 1234567", "\u06f0\u06f3\u06f0\u06f0\u06f1\u06f2\u06f3\u06f4\u06f5\u06f6\u06f7"]) assert.equal(checkPhone(phone).value, "+923001234567", phone);
  assert.equal(checkPhone("+44 7700 900123").value, "+447700900123");
  assert.equal(checkPhone("07700 900123", "44").value, "+447700900123");
  assert.equal(checkPhone("050 123 4567", "971").value, "+971501234567");
  assert.equal(checkPhone("(202) 555-0123", "1").value, "+12025550123");
  assert.equal(checkPhone("0300 1234567", "92").value, "+923001234567");
  assert.equal(checkPhone("0044 7700 900123", "92").value, "+447700900123");
  assert.equal(checkPhone("151 23456789", "49").value, "+4915123456789");
  for (const [n, code] of [["0300 1234567", "971"], ["12345", "49"], ["+999 1234567", "92"]] as const) assert.ok(checkPhone(n, code).error, n);
  for (const email of ["", "sara", "sara@", "@example.com", "sara@example", "a b@example.com", "a..b@example.com", "sara@gmail.con"]) assert.ok(checkEmail(email).error, email);
  assert.equal(checkEmail(" sara.khan+1@Example.com ").value, "sara.khan+1@example.com");
});

test("extra fields that a browser fills in by itself do not block a booking", async () => {
  assert.equal((await call("/bookings", { ...person, company: "Autofilled" }, "10.0.0.4")).status, 201);
});

test("bad details get a clear message for the right field", async () => {
  for (const [field, value] of [["email", "nope"], ["phone", "12"], ["name", ""], ["treatment", "x"]] as const) {
    const r = await call("/bookings", { ...person, [field]: value }, "10.0.0.3");
    assert.equal(r.status, 400); assert.equal(r.data.field, field);
  }
});
