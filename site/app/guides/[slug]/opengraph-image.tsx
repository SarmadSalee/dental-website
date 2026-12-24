import { guides } from "@clinic/shared";
import { shareImage } from "@/lib/share-image";
export { size, contentType } from "@/lib/share-image";
export const alt = "Guide title";
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, g = guides.find((x) => x.slug === slug);
  return shareImage(g?.title ?? "Dental guide", g?.summary ?? "");
}
