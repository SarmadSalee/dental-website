import { cities } from "@/lib/seo";
import { shareImage } from "@/lib/share-image";
export { size, contentType } from "@/lib/share-image";
export const alt = "Our dentists";
export default function Image() { return shareImage("Meet our dentists", cities); }
