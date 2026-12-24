import PDFDocument from "pdfkit";
import { createRequire } from "node:module";
import { callRules, clinic, formatSlot, pkr, treatmentName } from "@clinic/shared";
import type { Booking } from "./db";

const arabicFont = createRequire(import.meta.url).resolve(
  "@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-400-normal.woff");
const isArabic = (s: string) => /[\u0600-\u06FF]/.test(s);

/** The signed copy both sides receive. */
export function agreementPdf(b: Booking): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 56, info: { Title: `Signed terms ${b.ref}`, Author: clinic.name } });
    const parts: Buffer[] = [];
    doc.on("data", (c: Buffer) => parts.push(c));
    doc.on("end", () => resolve(Buffer.concat(parts)));
    doc.on("error", reject);
    doc.registerFont("urdu", arabicFont);
    const ink = "#0F2E35", blue = "#0F5A64";

    /* Urdu words are set one at a time, last word first, because the PDF library only writes left to right. */
    const value = (s: string) => {
      if (!isArabic(s)) { doc.font("Helvetica").text(s); return; }
      let x = doc.x;
      const y = doc.y;
      for (const word of s.split(/\s+/).reverse()) {
        doc.font(isArabic(word) ? "urdu" : "Helvetica").text(word, x, y, { lineBreak: false });
        x += doc.widthOfString(word) + 4;
      }
      doc.y = y + 18;
    };
    const row = (label: string, s: string) => {
      const y = doc.y;
      doc.font("Helvetica-Bold").fontSize(10).fillColor(ink).text(label, 56, y, { width: 120 });
      doc.x = 180; doc.y = y;
      value(s);
      doc.x = 56; doc.moveDown(0.35);
    };

    doc.font("Helvetica-Bold").fontSize(20).fillColor(ink).text(clinic.name);
    doc.font("Helvetica").fontSize(12).text("Signed terms for a dental consultation").moveDown(1);
    row("Booking", b.ref);
    row("Name", b.name);
    row("Contact", `${b.phone}, ${b.email}`);
    row("Reason", treatmentName(b.treatment));
    if (b.slot) row("Time", `${formatSlot(b.slot, callRules.timeZone)} (Pakistan time)`);
    row("Fee", pkr(b.fee));
    doc.moveDown(0.6).font("Helvetica-Bold").fontSize(13).text(`Terms, version ${b.terms_version}`).moveDown(0.5);
    for (const block of (b.terms_text ?? "").split("\n\n")) {
      const [title, ...body] = block.split("\n");
      if (doc.y > 720) doc.addPage();
      doc.font("Helvetica-Bold").fontSize(11).text(title ?? "");
      doc.font("Helvetica").fontSize(11).text(body.join("\n")).moveDown(0.5);
    }
    if (doc.y > 560) doc.addPage();
    doc.fillColor(ink).moveDown(0.6).font("Helvetica-Bold").fontSize(13).text("Signature").moveDown(0.3);
    const top = doc.y;
    if (b.signature) doc.image(Buffer.from(b.signature), 56, top, { fit: [240, 80] });
    doc.moveTo(56, top + 86).lineTo(296, top + 86).strokeColor(blue).stroke();
    doc.y = top + 94;
    row("Signed by", b.signed_name ?? "");
    row("Date and time", `${formatSlot(b.signed_at!, callRules.timeZone)} (Pakistan time)`);
    row("Method", b.signed_method === "drawn" ? "Drawn on screen" : "Typed name");
    row("Internet address", b.signed_ip ?? "");
    row("Record check", b.signed_hash ?? "");
    doc.end();
  });
}
