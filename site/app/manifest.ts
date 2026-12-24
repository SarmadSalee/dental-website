import type { MetadataRoute } from "next";
import { clinic } from "@clinic/shared";
import { cities } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: clinic.name, short_name: clinic.name, description: `Dental clinic in ${cities}`, start_url: "/", display: "browser",
    background_color: "#f8f4ec", theme_color: "#0f0f0e",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  };
}
