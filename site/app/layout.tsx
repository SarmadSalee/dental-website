import type { Metadata, Viewport } from "next";
import { clinic } from "@clinic/shared";
import "../../shared/fonts/fonts.css";
import "./globals.css";
import "./landing.css";
import "./motion.css";
import { ContactDock, Footer, Header } from "@/components/Chrome";
import { cities, siteUrl } from "@/lib/seo";
import { Motion } from "@/components/Motion";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: clinic.name,
  title: { default: `Dentist in ${cities} | ${clinic.name}`, template: `%s | ${clinic.name}` },
  description: `Dental clinic in ${cities}. See treatments and prices, then book a consultation with a dentist.`,
  formatDetection: { telephone: false },
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};
export const viewport: Viewport = { themeColor: "#0f0f0e" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><Header /><main id="main">{children}</main><Footer /><ContactDock /><Motion /></body></html>;
}
