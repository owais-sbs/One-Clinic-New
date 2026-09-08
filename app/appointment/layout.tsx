import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { createPageMetadata } from "@/lib/seo";
import { publicPageJsonLd } from "@/lib/structured-data";

const pageTitle = "Book an Appointment Online | One Clinic";
const pageDescription =
  "Book your clinic appointment online with One Clinic. Choose services, pick a time, and confirm securely through our patient portal.";

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: "/appointment",
});

export default function AppointmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd
        data={publicPageJsonLd({
          path: "/appointment",
          title: pageTitle,
          description: pageDescription,
        })}
      />
      {children}
    </>
  );
}
