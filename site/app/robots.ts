import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

/** Private booking pages carry their own "noindex", which search engines can only see if they may open them. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${siteUrl}/sitemap.xml` };
}
