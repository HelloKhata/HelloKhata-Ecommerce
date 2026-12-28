import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `cacheComponents` stays off: every page depends on the shop's domain and the visitor's
  // cookies, and pages must be able to answer with a real 404 status.
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  poweredByHeader: false,
  images: {
    localPatterns: [{ pathname: "/media/**" }, { pathname: "/product-image/**" }],
  },
  experimental: {
    // Uploads of 2 MB plus form overhead
    serverActions: { bodySizeLimit: "2.5mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
