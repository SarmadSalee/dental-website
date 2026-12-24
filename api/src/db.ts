import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { randomBytes, randomInt } from "node:crypto";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { callRules, treatmentName, clinic, type BookingView, type Step } from "@clinic/shared";
import { env } from "./env";

mkdirSync(env.dataDir, { recursive: true });
export const db = new DatabaseSync(join(env.dataDir, "bookings.db"));
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS bookings (
    ref TEXT PRIMARY KEY,
    token TEXT UNIQUE NOT NULL,
    clinic_key TEXT UNIQUE NOT NULL,
    created_at TEXT NOT NULL,
    name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
    treatment TEXT NOT NULL, location TEXT NOT NULL, teeth TEXT NOT NULL, notes TEXT NOT NULL,
    fee INTEGER NOT NULL,
    slot TEXT, held_until INTEGER, call_method TEXT,
    terms_version TEXT, terms_text TEXT, terms_at TEXT,
    signature BLOB, signed_name TEXT, signed_method TEXT, signed_at TEXT,
    signed_ip TEXT, signed_agent TEXT, signed_hash TEXT,
    payment_method TEXT, payment_ref TEXT, payment_started INTEGER,
    status TEXT NOT NULL DEFAULT 'open',
    paid_at TEXT,
    mail_customer INTEGER NOT NULL DEFAULT 0,
    mail_clinic INTEGER NOT NULL DEFAULT 0,
    mail_tries INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS by_slot ON bookings(slot);
`);
/* Columns added after the first version, so an existing bookings.db keeps working. */
const have = new Set(db.prepare("PRAGMA table_info(bookings)").all().map((c) => c.name));
for (const [name, type] of [["calendly_event", "TEXT"], ["calendly_tries", "INTEGER NOT NULL DEFAULT 0"], ["calendly_next", "INTEGER NOT NULL DEFAULT 0"]] as const) {
  if (!have.has(name)) db.exec(`ALTER TABLE bookings ADD COLUMN ${name} ${type}`);
}

export interface Booking {
  ref: string; token: string; clinic_key: string; created_at: string;
  name: string; email: string; phone: string;
  treatment: string; location: string; teeth: string; notes: string; fee: number;
  slot: string | null; held_until: number | null; call_method: "phone" | "whatsapp" | null;
  terms_version: string | null; terms_text: string | null; terms_at: string | null;
  signature: Uint8Array | null; signed_name: string | null; signed_method: string | null; signed_at: string | null;
  signed_ip: string | null; signed_agent: string | null; signed_hash: string | null;
  payment_method: "test" | "card" | "transfer" | null; payment_ref: string | null; payment_started: number | null;
  status: "open" | "waiting" | "confirmed" | "released";
  paid_at: string | null; mail_customer: number; mail_clinic: number; mail_tries: number;
  /** The event's address once Calendly has it. calendly_next is when to try again, and 0 means nothing to do. */
  calendly_event: string | null; calendly_tries: number; calendly_next: number;
}

const letters = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const makeRef = () => "DC-" + Array.from({ length: 6 }, () => letters[randomInt(letters.length)]).join("");

export function createBooking(b: Pick<Booking, "name" | "email" | "phone" | "treatment" | "location" | "notes"> & { teeth: number[] }) {
  const token = randomBytes(24).toString("base64url");
  db.prepare(`INSERT INTO bookings (ref, token, clinic_key, created_at, name, email, phone, treatment, location, teeth, notes, fee)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    makeRef(), token, randomBytes(24).toString("base64url"), new Date().toISOString(),
    b.name, b.email, b.phone, b.treatment, b.location, JSON.stringify(b.teeth), b.notes, callRules.feePkr);
  return byToken(token)!;
}

const one = (sql: string, ...args: SQLInputValue[]) => db.prepare(sql).get(...args) as unknown as Booking | undefined;
export const many = (sql: string, ...args: SQLInputValue[]) => db.prepare(sql).all(...args) as unknown as Booking[];
export const byToken = (t: string) => one("SELECT * FROM bookings WHERE token = ?", t);
export const byClinicKey = (k: string) => one("SELECT * FROM bookings WHERE clinic_key = ?", k);

export function update(ref: string, fields: Partial<Booking>) {
  const keys = Object.keys(fields) as (keyof Booking)[];
  db.prepare(`UPDATE bookings SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE ref = ?`)
    .run(...keys.map((k) => fields[k] as SQLInputValue), ref);
}

/** Moves a booking to confirmed exactly once, however many times payment is reported. */
export function confirmOnce(ref: string) {
  return db.prepare("UPDATE bookings SET status = 'confirmed', paid_at = ? WHERE ref = ? AND status IN ('open','waiting')")
    .run(new Date().toISOString(), ref).changes === 1;
}

/** Times nobody else can take: paid, waiting for a transfer, or still on hold. */
export function takenSlots(exceptRef = "") {
  const rows = db.prepare(`SELECT slot FROM bookings WHERE slot IS NOT NULL AND ref <> ?
    AND (status IN ('confirmed','waiting') OR (status = 'open' AND held_until > ?))`).all(exceptRef, Date.now());
  return new Set(rows.map((r) => r.slot as string));
}

export function stepOf(b: Booking): Step {
  if (b.status === "confirmed" || b.status === "waiting" || b.status === "released") return b.status;
  if (!b.slot) return "time";
  if (!b.terms_at || !b.signed_at) return "terms";
  return "payment";
}

export function view(b: Booking): BookingView {
  return {
    ref: b.ref, step: stepOf(b), name: b.name, email: b.email, phone: b.phone,
    treatment: treatmentName(b.treatment),
    location: clinic.locations.find((l) => l.id === b.location)?.name ?? "",
    teeth: JSON.parse(b.teeth), notes: b.notes, slot: b.slot, callMethod: b.call_method,
    termsAccepted: Boolean(b.terms_at), signed: Boolean(b.signed_at), feePkr: b.fee,
    paymentMethod: b.payment_method,
    transferRef: b.payment_method === "transfer" ? b.payment_ref : null,
    payment: { test: env.testPayments, card: Boolean(env.safepay), transfer: env.bank },
  };
}
