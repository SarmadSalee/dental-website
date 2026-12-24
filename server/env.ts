import { join } from "node:path";
import { clinic } from "@clinic/shared";
import { address, isLocal } from "../lib/address";

const e = process.env;
const publicUrl = address(e.PUBLIC_URL, e.MAIN_SITE_URL);
const local = isLocal(publicUrl);
const demo = e.DEMO_MODE === "on";
const safepay = e.SAFEPAY_PUBLIC_KEY && e.SAFEPAY_SECRET_KEY
  ? { env: e.SAFEPAY_ENV === "production" ? ("production" as const) : ("sandbox" as const), publicKey: e.SAFEPAY_PUBLIC_KEY, secretKey: e.SAFEPAY_SECRET_KEY }
  : null;
const smtp = e.SMTP_HOST ? { host: e.SMTP_HOST, port: Number(e.SMTP_PORT || 587), user: e.SMTP_USER || "", pass: e.SMTP_PASS || "" } : null;
const bank = e.BANK_IBAN ? { bank: e.BANK_NAME || "", title: e.BANK_TITLE || clinic.name, iban: e.BANK_IBAN } : null;
/** Turso in the cloud. Without it, bookings are kept in a file, which only works where the disk is kept. */
const turso = e.TURSO_DATABASE_URL ? { url: e.TURSO_DATABASE_URL, authToken: e.TURSO_AUTH_TOKEN } : null;

export const env = {
  publicUrl, smtp, safepay, bank, turso,
  dataDir: e.DATA_DIR || join(/*turbopackIgnore: true*/ process.cwd(), "data"),
  /** Where emails are saved while no mail server is set. Vercel cannot keep files, so there they are only logged. */
  outboxDir: e.VERCEL ? null : e.OUTBOX_DIR || join(/*turbopackIgnore: true*/ process.cwd(), "outbox"),
  mailFrom: e.MAIL_FROM || `${clinic.name} <${clinic.email}>`,
  clinicEmail: e.CLINIC_EMAIL || "clinic@example.com",
  /** The clinic's Calendly account. Without a token, the call times in shared/src/clinic.ts are used. */
  calendly: e.CALENDLY_TOKEN
    ? { token: e.CALENDLY_TOKEN.trim(), event: (e.CALENDLY_EVENT || "").trim(), api: e.CALENDLY_API || "https://api.calendly.com" }
    : null,
  /** Pretend payments, on your own computer or while DEMO_MODE is on. Real card keys always switch them off. */
  testPayments: !safepay && (local || demo),
  /** What a public site still needs before it may take bookings. */
  missing: local ? [] : [
    !turso && e.VERCEL && "a database (TURSO_DATABASE_URL)",
    !demo && !safepay && !bank && "a way to take payment (the Safepay keys or BANK_IBAN)",
    !demo && !smtp && "email (SMTP_HOST)",
  ].filter((x): x is string => Boolean(x)),
};
