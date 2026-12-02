import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { marketingMeta } from "@/lib/marketing/content";
import { Cta, Faq, Features, Hero, Platform, Workflow } from "@/components/marketing/home-sections";

export const metadata: Metadata = {
  ...createPageMetadata({
    title: marketingMeta.homeTitle,
    description: marketingMeta.homeDescription,
    path: "/",
  }),
  title: { absolute: marketingMeta.homeTitle },
};

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Features />
      <Platform />
      <Workflow />
      <Faq />
      <Cta />
    </>
  );
}
