import nodemailer from "nodemailer";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { callRules, clinic, formatSlot, pkr, toothName, treatmentName } from "@clinic/shared";
import { env } from "./env";
import { agreementPdf } from "./agreement";
import type { Booking } from "./db";

const transport = env.smtp
  ? nodemailer.createTransport({
      host: env.smtp.host, port: env.smtp.port, secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    })
  : nodemailer.createTransport({ streamTransport: true, buffer: true });

type Mail = { to: string; replyTo?: string; subject: string; html: string; text: string; attachments?: any[]; tag: string };

async function send({ tag, ...m }: Mail) {
  const info: any = await transport.sendMail({ from: env.mailFrom, ...m });
  if (!env.smtp && !env.outboxDir) console.log(`[mail] ${tag}: not sent, no mail server is set`);
  else if (!env.smtp && env.outboxDir) {
    mkdirSync(env.outboxDir, { recursive: true });
    writeFileSync(join(env.outboxDir, `${tag}.eml`), info.message);
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const when = (b: Booking) => `${formatSlot(b.slot!, callRules.timeZone)} (Pakistan time)`;
const how = (b: Booking) => (b.call_method === "whatsapp" ? "WhatsApp call" : "Phone call");

type Row = [string, string];
const layout = (title: string, intro: string, rows: Row[], outro = "", button?: { label: string; url: string }) => `<!doctype html>
<html><body style="margin:0;background:#f2f7f7;font-family:Verdana,Arial,sans-serif;color:#0f2e35">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">
<tr><td style="background:#0c363f;color:#ffffff;padding:20px 28px;font-size:20px;font-family:Georgia,serif">${esc(clinic.name)}</td></tr>
<tr><td style="padding:28px">
<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:27px;line-height:1.25;margin:0 0 12px">${esc(title)}</h1>
<p style="font-size:15px;line-height:1.6;margin:0 0 20px">${esc(intro)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;line-height:1.5">
${rows.map(([k, v]) => `<tr><td valign="top" style="padding:8px 12px 8px 0;border-top:1px solid #cfdedf;width:34%;font-weight:bold">${esc(k)}</td><td style="padding:8px 0;border-top:1px solid #cfdedf">${esc(v)}</td></tr>`).join("")}
</table>
${button ? `<p style="margin:24px 0 0"><a href="${button.url}" style="display:inline-block;background:#0f5a64;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 20px">${esc(button.label)}</a></p>` : ""}
${outro ? `<p style="font-size:15px;line-height:1.6;margin:20px 0 0">${esc(outro)}</p>` : ""}
<p style="font-size:14px;line-height:1.6;margin:24px 0 0">${esc(clinic.name)}<br>${esc(clinic.phone)}<br>${esc(clinic.email)}</p>
</td></tr></table></td></tr></table></body></html>`;

const plain = (title: string, intro: string, rows: Row[], outro = "", button?: { label: string; url: string }) =>
  [title, "", intro, "", ...rows.map(([k, v]) => `${k}: ${v}`), "", ...(button ? [`${button.label}: ${button.url}`, ""] : []), outro, "", clinic.name, clinic.phone, clinic.email].join("\n");

const message = (...a: Parameters<typeof layout>) => ({ html: layout(...a), text: plain(...a) });

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
/** Calendar lines may be at most 75 bytes, so longer ones are folded. */
const fold = (line: string) => {
  let out = "", size = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (size + n > 73) { out += "\r\n "; size = 1; }
    out += ch; size += n;
  }
  return out;
};

export function calendarFile(b: Booking, forClinic = false) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const start = new Date(b.slot!);
  const end = new Date(start.getTime() + callRules.minutes * 60_000);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${icsText(clinic.name)}//Calls//EN`, "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${b.ref}@dental-call`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${icsText(forClinic ? `Consultation: ${b.name} (${treatmentName(b.treatment)})` : `Dental consultation, ${clinic.name}`)}`,
    `DESCRIPTION:${icsText(`${how(b)} to ${b.phone}. Booking ${b.ref}.`)}`,
    "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Dental consultation in 15 minutes", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}

const paidBy = (b: Booking) =>
  b.payment_method === "test" ? `${pkr(b.fee)} (test payment, no money taken)`
  : `${pkr(b.fee)}, ${b.payment_method === "card" ? "card" : "bank transfer"}`;

const files = async (b: Booking, forClinic: boolean) => [
  { filename: `call-${b.ref}.ics`, content: calendarFile(b, forClinic), contentType: "text/calendar; charset=utf-8; method=PUBLISH" },
  { filename: `signed-terms-${b.ref}.pdf`, content: await agreementPdf(b), contentType: "application/pdf" },
];

export async function mailCustomerConfirmed(b: Booking) {
  await send({
    tag: `${b.ref}-customer-confirmed`, to: b.email, replyTo: clinic.email,
    subject: `Your consultation is booked: ${formatSlot(b.slot!, callRules.timeZone)}`,
    ...message("Your consultation is booked", `Hello ${b.name}, a dentist will call you at the time below. Your calendar file and signed terms are attached.`,
      [["When", when(b)], ["How", `${how(b)} to ${b.phone}`], ["About", treatmentName(b.treatment)], ["Paid", paidBy(b)], ["Booking", b.ref]],
      `Need to move it? Reply to this email or call ${clinic.phone} at least 24 hours before. If you have swelling that affects your breathing or swallowing, do not wait: call ${clinic.emergencyNumber} or go to the nearest hospital.`),
    attachments: await files(b, false),
  });
}

const patientRows = (b: Booking): Row[] => {
  const teeth = (JSON.parse(b.teeth) as number[]).map((t) => `${t} ${toothName(t).toLowerCase()}`).join(", ");
  return [
    ["Patient", b.name], ["Phone", b.phone], ["Email", b.email],
    ["When", when(b)], ["How", how(b)], ["About", treatmentName(b.treatment)],
    ["Clinic", clinic.locations.find((l) => l.id === b.location)?.name ?? b.location],
    ["Teeth marked", teeth || "None"], ["Notes", b.notes || "None"],
  ];
};

const calendarRow = (b: Booking): Row[] => !env.calendly ? [] : [["Calendly",
  b.calendly_event ? "Added to your calendar"
  : b.calendly_next ? "Not added yet. We keep trying, so check your calendar later today."
  : "NOT added. Please add this time to your calendar by hand, using the attached file."]];

export async function mailClinicConfirmed(b: Booking) {
  await send({
    tag: `${b.ref}-clinic-confirmed`, to: env.clinicEmail, replyTo: b.email,
    subject: `New consultation: ${b.name}, ${formatSlot(b.slot!, callRules.timeZone)}`,
    ...message("New consultation booked", "The patient has signed the terms and the fee is paid. The calendar file and signed terms are attached.",
      [...patientRows(b), ["Paid", paidBy(b)], ...calendarRow(b), ["Booking", b.ref]]),
    attachments: await files(b, true),
  });
}

export async function mailTransferStarted(b: Booking) {
  await Promise.all([
    send({
      tag: `${b.ref}-customer-transfer`, to: b.email, replyTo: clinic.email, subject: `We are checking your transfer (${b.ref})`,
      ...message("We are checking your transfer", `Hello ${b.name}, your time is held. We will email your confirmation as soon as the transfer arrives.`,
        [["When", when(b)], ["Amount", pkr(b.fee)], ["Your transfer reference", b.payment_ref ?? ""], ["Booking", b.ref]]),
    }),
    send({
      tag: `${b.ref}-clinic-transfer`, to: env.clinicEmail, replyTo: b.email, subject: `Check transfer: ${b.name}, ${pkr(b.fee)}`,
      ...message("Check this transfer", "The consultation is not confirmed yet. Look for this transfer in your bank account, then confirm or release the time.",
        [["Amount", pkr(b.fee)], ["Transfer reference", b.payment_ref ?? ""], ...patientRows(b), ["Booking", b.ref]], "",
        { label: "Check this booking", url: `${env.publicUrl}/book/clinic/transfer?key=${b.clinic_key}` }),
    }),
  ]);
}

export async function mailReleased(b: Booking) {
  await send({
    tag: `${b.ref}-customer-released`, to: b.email, replyTo: clinic.email, subject: `Your consultation is not booked (${b.ref})`,
    ...message("Your consultation is not booked", `Hello ${b.name}, we could not find your transfer, so the time has been released. If you did send it, reply to this email with your bank receipt and we will book you a new time.`,
      [["Transfer reference", b.payment_ref ?? ""], ["Booking", b.ref]], "", { label: "Book a new consultation", url: `${env.publicUrl}/book` }),
  });
}
