import type { MetadataRoute } from "next";
import { indexablePaths } from "@/lib/site-config";
import { siteConfig } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  return indexablePaths.map((path) => ({
    url: new URL(path, siteConfig.url).toString(),
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : path === "/appointment" ? 0.9 : 0.8,
  }));
}
