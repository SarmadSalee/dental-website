import { clinic } from "@clinic/shared";
import { cities } from "@/lib/seo";
import { shareImage } from "@/lib/share-image";
export { size, contentType } from "@/lib/share-image";
export const alt = `${clinic.name}, dental clinic in ${cities}`;
export default function Image() { return shareImage("A dental clinic that explains before it treats.", `Dentists in ${cities}`); }
