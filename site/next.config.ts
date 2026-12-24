import type { NextConfig } from "next";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const envFile = join(root, ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);
const api = (process.env.API_URL || "http://localhost:4000").replace("//localhost", "//127.0.0.1");

const config: NextConfig = {
  transpilePackages: ["@clinic/shared"],
  turbopack: { root },
  poweredByHeader: false,
  env: { PUBLIC_URL: process.env.PUBLIC_URL || "", MAIN_SITE_URL: process.env.MAIN_SITE_URL || "" },
  rewrites: async () => [{ source: "/api/:path*", destination: `${api}/api/:path*` }],
  headers: async () => [
    { source: "/:path*", headers: [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin" },
    ] },
  ],
};
export default config;
