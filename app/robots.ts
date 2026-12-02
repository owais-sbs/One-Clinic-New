import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/demo", "/appointment"],
        disallow: [
          "/admin/",
          "/doctor/",
          "/api/",
          "/login",
          "/forgot-password",
          "/documents",
          "/reviews",
          "/test-account",
          "/test-payment",
        ],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
