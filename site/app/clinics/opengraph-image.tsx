import { clinic } from "@clinic/shared";
import { cities } from "@/lib/seo";
import { shareImage } from "@/lib/share-image";
export { size, contentType } from "@/lib/share-image";
export const alt = "Clinic locations and opening hours";
export default function Image() { return shareImage(`Our clinics in ${cities}`, clinic.hoursText); }
