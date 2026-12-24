import { shareImage } from "@/lib/share-image";
export { size, contentType } from "@/lib/share-image";
export const alt = "Dental guides in plain words";
export default function Image() { return shareImage("Dental guides in plain words", "Short answers to what patients ask most"); }
