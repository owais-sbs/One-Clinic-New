import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { marketingMeta } from "@/lib/marketing/content";
import {
  Faq,
  FinalCta,
  Foundation,
  Hero,
  HeroShowcase,
  Integrations,
  Overview,
  Pricing,
  Solutions,
  StatsStrip,
  UseCases,
  VideoShowcase,
  Walkthrough,
} from "@/components/marketing/home-sections";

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
      <HeroShowcase />
      <Solutions />
      <StatsStrip />
      <Overview />
      <Walkthrough />
      <Foundation />
      <UseCases />
      <Integrations />
      <Pricing />
      <VideoShowcase />
      <Faq />
      <FinalCta />
    </>
  );
}
