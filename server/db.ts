import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { randomBytes, randomInt } from "node:crypto";
import type { Client, InValue } from "@libsql/client";
import { callRules, treatmentName, clinic, type BookingView, type Step } from "@clinic/shared";
import { env } from "./env";

/* SQLite either way: Turso over the network, or a file on this computer. */
async function open(): Promise<Client> {
  let db: Client;
  if (env.turso) {
    const { createClient } = await import("@libsql/client/web");
    db = createClient(env.turso);
  } else {
    mkdirSync(env.dataDir, { recursive: true });
    const { createClient } = await import("@libsql/client");
    db = createClient({ url: pathToFileURL(join(/*turbopackIgnore: true*/ env.dataDir, "bookings.db")).href });
    await db.execute("PRAGMA journal_mode = WAL");
  }
  await db.batch([
    `CREATE TABLE IF NOT EXISTS bookings (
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
    mail_tries INTEGER NOT NULL DEFAULT 0,
    calendly_event TEXT,
    calendly_tries INTEGER NOT NULL DEFAULT 0,
    calendly_next INTEGER NOT NULL DEFAULT 0,
    busy_until INTEGER NOT NULL DEFAULT 0
  )`,
    "CREATE INDEX IF NOT EXISTS by_slot ON bookings(slot)",
    "CREATE TABLE IF NOT EXISTS hits (key TEXT NOT NULL, at INTEGER NOT NULL)",
    "CREATE INDEX IF NOT EXISTS by_hit ON hits(key, at)",
  ], "write");
  // Columns added after the first version, so an older bookings.db keeps working.
  const have = new Set((await db.execute("PRAGMA table_info(bookings)")).rows.map((c) => c.name));
  for (const [name, type] of [["calendly_event", "TEXT"], ["calendly_tries", "INTEGER NOT NULL DEFAULT 0"], ["calendly_next", "INTEGER NOT NULL DEFAULT 0"], ["busy_until", "INTEGER NOT NULL DEFAULT 0"]] as const) {
    if (!have.has(name)) await db.execute(`ALTER TABLE bookings ADD COLUMN ${name} ${type}`);
  }
  return db;
}
let opened: Promise<Client> | null = null;
/** Opens the database once, and tries again on the next request if that failed. */
const database = () => (opened ??= open().catch((e) => { opened = null; throw e; }));
const run = async (sql: string, ...args: InValue[]) => (await database()).execute({ sql, args });

export interface Booking {
  ref: string; token: string; clinic_key: string; created_at: string;
  name: string; email: string; phone: string;
  treatment: string; location: string; teeth: string; notes: string; fee: number;
  slot: string | null; held_until: number | null; call_method: "phone" | "whatsapp" | null;
  terms_version: string | null; terms_text: string | null; terms_at: string | null;
  signature: ArrayBuffer | Uint8Array | null; signed_name: string | null; signed_method: string | null; signed_at: string | null;
  signed_ip: string | null; signed_agent: string | null; signed_hash: string | null;
  payment_method: "test" | "card" | "transfer" | null; payment_ref: string | null; payment_started: number | null;
  status: "open" | "waiting" | "confirmed" | "released";
  paid_at: string | null; mail_customer: number; mail_clinic: number; mail_tries: number;
  /** The event's address once Calendly has it. calendly_next is when to try again, and 0 means nothing to do. */
  calendly_event: string | null; calendly_tries: number; calendly_next: number;
  /** Until when one copy of the server is finishing this booking, so another does not do the same work. */
  busy_until: number;
}

const letters = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const makeRef = () => "DC-" + Array.from({ length: 6 }, () => letters[randomInt(letters.length)]).join("");

export async function createBooking(b: Pick<Booking, "name" | "email" | "phone" | "treatment" | "location" | "notes"> & { teeth: number[] }) {
  const token = randomBytes(24).toString("base64url");
  await run(`INSERT INTO bookings (ref, token, clinic_key, created_at, name, email, phone, treatment, location, teeth, notes, fee)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    makeRef(), token, randomBytes(24).toString("base64url"), new Date().toISOString(),
    b.name, b.email, b.phone, b.treatment, b.location, JSON.stringify(b.teeth), b.notes, callRules.feePkr);
  return token;
}

export const many = async (sql: string, ...args: InValue[]) => (await run(sql, ...args)).rows as unknown as Booking[];
const one = async (sql: string, ...args: InValue[]) => (await many(sql, ...args))[0];
export const byToken = (t: string) => one("SELECT * FROM bookings WHERE token = ?", t);
export const byClinicKey = (k: string) => one("SELECT * FROM bookings WHERE clinic_key = ?", k);

export async function update(ref: string, fields: Partial<Booking>) {
  const keys = Object.keys(fields) as (keyof Booking)[];
  await run(`UPDATE bookings SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE ref = ?`, ...keys.map((k) => fields[k] as InValue), ref);
}

/** Moves a booking to confirmed exactly once, however many times payment is reported. */
export const confirmOnce = async (ref: string, calendlyNext: number) =>
  (await run("UPDATE bookings SET status = 'confirmed', paid_at = ?, calendly_next = ? WHERE ref = ? AND status IN ('open','waiting')", new Date().toISOString(), calendlyNext, ref)).rowsAffected === 1;

/** Lets one server at a time send the emails and calendar entry of a booking. The claim runs out if that server stops. */
export const claimWork = async (ref: string) =>
  (await run("UPDATE bookings SET busy_until = ? WHERE ref = ? AND busy_until < ?", Date.now() + 120_000, ref, Date.now())).rowsAffected === 1;

const isTaken = "(status IN ('confirmed','waiting') OR (status = 'open' AND held_until > ?))";
/** Times nobody else can take: paid, waiting for a transfer, or still on hold. */
export async function takenSlots(exceptRef = "") {
  const rows = await many(`SELECT slot FROM bookings WHERE slot IS NOT NULL AND ref <> ? AND ${isTaken}`, exceptRef, Date.now());
  return new Set(rows.map((r) => r.slot as string));
}
/** Holds a time in a single step, so two people can never both get it. Says whether it worked. */
export const holdSlot = async (ref: string, slot: string, how: string, until: number) =>
  (await run(`UPDATE bookings SET slot = ?, call_method = ?, held_until = ? WHERE ref = ? AND status = 'open'
    AND NOT EXISTS (SELECT 1 FROM bookings WHERE slot = ? AND ref <> ? AND ${isTaken})`, slot, how, until, ref, slot, ref, Date.now())).rowsAffected === 1;

/** Counts one try, and says whether this visitor has had too many. */
export async function tooMany(key: string, max: number, minutes: number) {
  const now = Date.now();
  await run("DELETE FROM hits WHERE at < ?", now - 3_600_000);
  if (Number((await run("SELECT COUNT(*) AS n FROM hits WHERE key = ? AND at > ?", key, now - minutes * 60_000)).rows[0]!.n) >= max) return true;
  await run("INSERT INTO hits (key, at) VALUES (?, ?)", key, now);
  return false;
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
