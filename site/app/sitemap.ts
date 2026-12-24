import type { MetadataRoute } from "next";
import { guides, treatments } from "@clinic/shared";
import { dentistsReady, siteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/treatments", ...treatments.map((t) => `/treatments/${t.id}`), ...(dentistsReady ? ["/dentists"] : []),
    "/clinics", "/guides", ...guides.map((g) => `/guides/${g.slug}`), "/book", "/book/terms"];
  return paths.map((p) => ({ url: `${siteUrl}${p}` }));
}
