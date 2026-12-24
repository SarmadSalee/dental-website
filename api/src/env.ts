import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { clinic } from "@clinic/shared";

const here = dirname(fileURLToPath(import.meta.url));
const envFile = join(here, "../../.env");
if (!process.env.SKIP_ENV_FILE && existsSync(envFile)) process.loadEnvFile(envFile);

const e = process.env;
const publicUrl = (e.PUBLIC_URL || "http://localhost:3001").replace(/\/$/, "");
const isLocal = ["localhost", "127.0.0.1"].includes(new URL(publicUrl).hostname);
const hasSafepay = Boolean(e.SAFEPAY_PUBLIC_KEY && e.SAFEPAY_SECRET_KEY);

export const env = {
  port: Number(e.API_PORT || 4000),
  publicUrl,
  dataDir: e.DATA_DIR || join(here, "../data"),
  outboxDir: e.OUTBOX_DIR || join(here, "../outbox"),
  smtp: e.SMTP_HOST
    ? { host: e.SMTP_HOST, port: Number(e.SMTP_PORT || 587), user: e.SMTP_USER || "", pass: e.SMTP_PASS || "" }
    : null,
  mailFrom: e.MAIL_FROM || `${clinic.name} <${clinic.email}>`,
  clinicEmail: e.CLINIC_EMAIL || "clinic@example.com",
  safepay: hasSafepay
    ? {
        env: e.SAFEPAY_ENV === "production" ? ("production" as const) : ("sandbox" as const),
        publicKey: e.SAFEPAY_PUBLIC_KEY!,
        secretKey: e.SAFEPAY_SECRET_KEY!,
      }
    : null,
  /** The clinic's Calendly account. Without a token, the call times in shared/src/clinic.ts are used. */
  calendly: e.CALENDLY_TOKEN
    ? { token: e.CALENDLY_TOKEN.trim(), event: (e.CALENDLY_EVENT || "").trim(), api: e.CALENDLY_API || "https://api.calendly.com" }
    : null,
  /** Test payments exist only on your own computer, never on a public address. */
  testPayments: !hasSafepay && isLocal,
  bank: e.BANK_IBAN
    ? { bank: e.BANK_NAME || "", title: e.BANK_TITLE || clinic.name, iban: e.BANK_IBAN }
    : null,
};

if (!isLocal) {
  if (!env.safepay && !env.bank) throw new Error("No way to take payment: set the Safepay keys or BANK_IBAN in .env");
  if (!env.smtp) throw new Error("Confirmation emails cannot be sent: set SMTP_HOST in .env");
}
