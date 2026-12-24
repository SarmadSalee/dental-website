import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["pdfkit", "@sfpy/node-core"],
  // Files that are read while running, so they must travel with the server code.
  outputFileTracingIncludes: {
    "/api/[...path]": ["./assets/*.woff", "./node_modules/pdfkit/js/data/**"],
    "/**/opengraph-image": ["./assets/**"],
  },
  headers: async () => [
    { source: "/:path*", headers: [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin" },
    ] },
  ],
};
export default config;
