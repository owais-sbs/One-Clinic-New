import type { Metadata } from "next";
import { AdminLayoutClient } from "@/components/admin/admin-layout-client";
import { createPrivateMetadata } from "@/lib/seo";

export const metadata: Metadata = createPrivateMetadata({
  title: "Admin Dashboard",
  description: "One Clinic admin portal for clinic staff.",
});

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
