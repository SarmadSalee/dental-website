import { pkr, treatmentPages, treatments } from "@clinic/shared";
import { mainCity } from "@/lib/seo";
import { shareImage } from "@/lib/share-image";
export { size, contentType } from "@/lib/share-image";
export const alt = "Treatment name and starting price";
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, t = treatments.find((x) => x.id === id);
  return shareImage(treatmentPages[id]?.search ?? "Dental treatment", t ? `From ${pkr(t.from)} in ${mainCity}` : mainCity);
}
