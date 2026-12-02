import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  async redirects() {
    return [
      { source: "/features", destination: "/#features", permanent: false },
      { source: "/features/:slug*", destination: "/#features", permanent: false },
      { source: "/contact", destination: "/demo", permanent: false },
    ];
  },
  turbopack: {
    resolveAlias: {
      "@": path.resolve("./"),
    },
  },
};

export default nextConfig;
