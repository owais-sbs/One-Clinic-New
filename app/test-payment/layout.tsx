import type { Metadata } from "next";
import { createPrivateMetadata } from "@/lib/seo";

export const metadata: Metadata = createPrivateMetadata({
  title: "Test Payment",
});

export default function TestPaymentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
