import type { Metadata } from "next";
import { clinic, dentists } from "@clinic/shared";

/** The public address of the site. Search engines and share previews need it, so set MAIN_SITE_URL in .env. */
export const siteUrl = (process.env.MAIN_SITE_URL || process.env.PUBLIC_URL || "http://localhost:3001").replace(/\/+$/, "");
export const mainCity = clinic.locations[0].city;
export const cities = [...new Set(clinic.locations.map((l) => l.city))].join(" and ");
/** The dentists page stays out of search results until the placeholder names are replaced. */
export const dentistsReady = dentists.every((d) => d.name !== "Dentist name");

/** Title, description, canonical address and share text for one page. Its image comes from opengraph-image.tsx. */
export function seo({ title, description, path, article }: { title: string; description: string; path: string; article?: boolean }): Metadata {
  const full = `${title} | ${clinic.name}`;
  return {
    title: { absolute: full }, description,
    alternates: { canonical: path },
    openGraph: { title: full, description, url: path, siteName: clinic.name, locale: "en_GB", type: article ? "article" : "website" },
    twitter: { card: "summary_large_image", title: full, description },
  };
}

/* Facts for search engines. Example details that were never replaced are left out, not published. */
const phone = /0{6}/.test(clinic.phone) ? undefined : clinic.phone.replace(/\s/g, "");
const email = clinic.email.endsWith("@example.com") ? undefined : clinic.email;
const orgId = `${siteUrl}/#clinic`;

export const clinicLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${siteUrl}/#website`, name: clinic.name, url: siteUrl, publisher: { "@id": orgId } },
    { "@type": "Organization", "@id": orgId, name: clinic.name, url: siteUrl, logo: `${siteUrl}/icon-512.png`, telephone: phone, email },
    ...clinic.locations.map((l) => ({
      "@type": "Dentist", "@id": `${siteUrl}/clinics#${l.id}`, name: `${clinic.name}, ${l.name}`, url: `${siteUrl}/clinics`, image: `${siteUrl}/icon-512.png`,
      parentOrganization: { "@id": orgId }, telephone: phone, email, currenciesAccepted: "PKR",
      address: { "@type": "PostalAddress", streetAddress: l.address.startsWith("Street address") ? undefined : l.address, addressLocality: l.city, addressCountry: "PK" },
      openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: clinic.hours.days, opens: clinic.hours.opens, closes: clinic.hours.closes },
    })),
  ],
};
export const crumbsLd = (...items: [string, string][]) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: [["Home", "/"] as [string, string], ...items].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${siteUrl}${path === "/" ? "" : path}` })),
});
export const publisherLd = { "@type": "Organization", "@id": orgId, name: clinic.name, url: siteUrl };
