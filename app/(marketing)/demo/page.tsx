import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { marketingMeta } from "@/lib/marketing/content";
import { DemoSection } from "@/components/marketing/demo-page";

export const metadata: Metadata = {
  ...createPageMetadata({
    title: marketingMeta.demoTitle,
    description: marketingMeta.demoDescription,
    path: "/demo",
  }),
  title: { absolute: marketingMeta.demoTitle },
};

export default function DemoPage() {
  return <DemoSection />;
}
