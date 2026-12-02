export const siteConfig = {
  name: "One Clinic",
  shortName: "OneClinic",
  company: "OnePath Solutions",
  title: "One Clinic — Online Appointment Booking & Healthcare Services",
  description:
    "Book clinic appointments online with One Clinic. Secure patient portal for consultations, services, and healthcare visits by OnePath Solutions.",
  url:
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "https://appointments.oneclinic.org"),
  email: "info@oneclinic.org",
};

/** Routes that should be indexed by search engines. */
export const indexablePaths = [
  "/",
  "/demo",
  "/appointment",
] as const;

/** Path prefixes that must never be indexed. */
export const noIndexPathPrefixes = [
  "/admin",
  "/doctor",
  "/api",
  "/login",
  "/forgot-password",
  "/documents",
  "/reviews",
  "/test-account",
  "/test-payment",
] as const;
