import { callRules, pkr } from "@clinic/shared";
import { shareImage } from "@/lib/share-image";
export { size, contentType } from "@/lib/share-image";
export const alt = "Book a consultation with a dentist";
export default function Image() { return shareImage("Speak to a dentist by phone or WhatsApp", `${callRules.minutes} minutes for ${pkr(callRules.feePkr)}. Book online.`); }
