import type { Metadata } from "next";
import { createPrivateMetadata } from "@/lib/seo";

export const metadata: Metadata = createPrivateMetadata({
  title: "Test Account",
});

export default function TestAccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
