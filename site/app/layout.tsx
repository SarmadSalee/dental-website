import type { Metadata, Viewport } from "next";
import { clinic } from "@clinic/shared";
import "../../shared/fonts/fonts.css";
import "./globals.css";
import "./landing.css";
import { ContactDock, Footer, Header } from "@/components/Chrome";

export const metadata: Metadata = {
  title: { default: `${clinic.name} | Dental clinic`, template: `%s | ${clinic.name}` },
  description: "Dental care explained before it starts. See treatments and prices, then book a consultation with a dentist.",
};
export const viewport: Viewport = { themeColor: "#0f0f0e" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><Header /><main id="main">{children}</main><Footer /><ContactDock /></body></html>;
}
