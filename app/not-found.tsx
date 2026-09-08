import type { Metadata } from "next";
import Link from "next/link";
import { createPageMetadata, privateRobots } from "@/lib/seo";

export const metadata: Metadata = {
  ...createPageMetadata({
    title: "Page Not Found | One Clinic",
    description: "The page you are looking for could not be found on One Clinic.",
    path: "/404",
    indexable: false,
  }),
  robots: privateRobots,
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7f8] px-6 text-center">
      <div className="max-w-md space-y-6">
        <p className="text-6xl font-bold tracking-tight text-slate-900">404</p>
        <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
        <p className="text-slate-600">
          The page you requested does not exist or may have been moved.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/appointment"
            className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Book an appointment
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-6 py-2.5 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50"
          >
            Staff sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
