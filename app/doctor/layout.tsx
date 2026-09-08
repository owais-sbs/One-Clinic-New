import type { Metadata } from "next";
import { DoctorLayoutClient } from "@/components/doctor/doctor-layout-client";
import { createPrivateMetadata } from "@/lib/seo";

export const metadata: Metadata = createPrivateMetadata({
  title: "Doctor Portal",
  description: "One Clinic doctor portal for managing appointments and patients.",
});

export default function DoctorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DoctorLayoutClient>{children}</DoctorLayoutClient>;
}
